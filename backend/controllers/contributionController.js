const mongoose = require("mongoose");
const Project = require("../models/Project");
const User = require("../models/User");
const Task = require("../models/Task");
const Reference = require("../models/Reference");
const { getGridFS } = require("../config/gridfs");

const getProjectAccess = async (projectId, user) => {
    if (!mongoose.Types.ObjectId.isValid(projectId)) {
        return { error: { status: 400, message: "Invalid project ID." } };
    }

    const project = await Project.findById(projectId).select("title owner members milestones").lean();
    if (!project) return { error: { status: 404, message: "Project not found." } };

    const userId = String(user._id);
    const isOwner = String(project.owner) === userId;
    const isMember = (project.members || []).some(member => String(member.user) === userId);

    if (user.role !== "admin" && !isOwner && !isMember) {
        return { error: { status: 403, message: "You do not have access to this project." } };
    }

    return { project };
};

const emptyMemberStats = (user) => ({
    userId: String(user._id),
    name: user.name,
    email: user.email,
    role: user.projectRole || user.role || "researcher",
    tasksCreated: 0,
    tasksAssigned: 0,
    assignedTasksCompleted: 0,
    assignedTasksPending: 0,
    taskComments: 0,
    documentsUploaded: 0,
    documentVersionsUploaded: 0,
    datasetsUploaded: 0,
    referencesAdded: 0,
    milestonesCreated: 0,
    contributionScore: 0
});

const getProjectContributions = async (req, res, next) => {
    try {
        const access = await getProjectAccess(req.params.projectId, req.user);
        if (access.error) {
            return res.status(access.error.status).json({ success: false, message: access.error.message });
        }

        const project = access.project;
        const projectId = project._id;
        const memberIds = [String(project.owner), ...(project.members || []).map(member => String(member.user))];
        const uniqueMemberIds = [...new Set(memberIds)];
        const memberObjectIds = uniqueMemberIds.map(id => new mongoose.Types.ObjectId(id));

        const [users, tasks, references, documentFiles, datasetFiles] = await Promise.all([
            User.find({ _id: { $in: memberObjectIds } }).select("name email role").lean(),
            Task.find({ project: projectId })
                .select("title status assignedTo createdBy comments createdAt completedAt")
                .lean(),
            Reference.find({ project: projectId })
                .select("title addedBy createdAt")
                .lean(),
            getGridFS().find({ "metadata.projectId": projectId, "metadata.fileType": "document" })
                .sort({ uploadDate: -1 }).toArray(),
            getGridFS().find({ "metadata.projectId": projectId, "metadata.fileType": "dataset" })
                .sort({ uploadDate: -1 }).toArray()
        ]);

        const projectRoleByUser = new Map();
        (project.members || []).forEach(member => {
            if (member.user) projectRoleByUser.set(String(member.user), member.role || "researcher");
        });

        const statsByUser = new Map();
        users.forEach(user => {
            const item = emptyMemberStats({ ...user, projectRole: projectRoleByUser.get(String(user._id)) || (String(project.owner) === String(user._id) ? "projectOwner" : user.role) });
            statsByUser.set(String(user._id), item);
        });

        const increment = (userId, field, amount = 1) => {
            const item = statsByUser.get(String(userId));
            if (item) item[field] += amount;
        };

        tasks.forEach(task => {
            if (task.createdBy) increment(task.createdBy, "tasksCreated");
            (task.assignedTo || []).forEach(assigneeId => {
                increment(assigneeId, "tasksAssigned");
                if (task.status === "completed") increment(assigneeId, "assignedTasksCompleted");
                else increment(assigneeId, "assignedTasksPending");
            });
            (task.comments || []).forEach(comment => {
                if (comment.author) increment(comment.author, "taskComments");
            });
        });

        // Count one logical document per logicalDocumentId, credited to its latest version uploader.
        const logicalDocuments = new Map();
        documentFiles.forEach(file => {
            const logicalId = String(file.metadata?.logicalDocumentId || file._id);
            if (!logicalDocuments.has(logicalId)) logicalDocuments.set(logicalId, file);
            if (file.metadata?.uploadedBy) increment(file.metadata.uploadedBy, "documentVersionsUploaded");
        });
        logicalDocuments.forEach(file => {
            if (file.metadata?.uploadedBy) increment(file.metadata.uploadedBy, "documentsUploaded");
        });

        datasetFiles.forEach(file => {
            if (file.metadata?.uploadedBy) increment(file.metadata.uploadedBy, "datasetsUploaded");
        });

        references.forEach(reference => {
            if (reference.addedBy) increment(reference.addedBy, "referencesAdded");
        });

        (project.milestones || []).forEach(milestone => {
            if (milestone.createdBy) increment(milestone.createdBy, "milestonesCreated");
        });

        const members = [...statsByUser.values()].map(member => {
            // A transparent activity count, not a quality or productivity judgement.
            member.contributionScore =
                member.assignedTasksCompleted + member.tasksCreated + member.taskComments +
                member.documentsUploaded + member.datasetsUploaded + member.referencesAdded +
                member.milestonesCreated;
            member.taskCompletionRate = member.tasksAssigned
                ? Math.round((member.assignedTasksCompleted / member.tasksAssigned) * 100)
                : 0;
            return member;
        }).sort((a, b) => b.contributionScore - a.contributionScore || a.name.localeCompare(b.name));

        const totals = members.reduce((result, member) => {
            ["tasksCreated", "tasksAssigned", "assignedTasksCompleted", "assignedTasksPending", "taskComments", "documentsUploaded", "documentVersionsUploaded", "datasetsUploaded", "referencesAdded", "milestonesCreated"].forEach(key => {
                result[key] += member[key];
            });
            return result;
        }, {
            tasksCreated: 0, tasksAssigned: 0, assignedTasksCompleted: 0, assignedTasksPending: 0,
            taskComments: 0, documentsUploaded: 0, documentVersionsUploaded: 0,
            datasetsUploaded: 0, referencesAdded: 0, milestonesCreated: 0
        });

        return res.json({
            success: true,
            project: { id: String(project._id), title: project.title },
            totals,
            members,
            definitions: {
                assignedTasksCompleted: "Completed tasks credited to each assigned member. The current Task model does not store who changed the status.",
                documentsUploaded: "Logical documents credited to the uploader of the latest stored version.",
                documentVersionsUploaded: "All document file versions uploaded by the member.",
                contributionScore: "Simple count of recorded contribution items; it is not a performance rating."
            }
        });
    } catch (error) {
        return next(error);
    }
};

module.exports = { getProjectContributions };
