const mongoose = require("mongoose");
const Project = require("../models/Project");
const Task = require("../models/Task");
const Reference = require("../models/Reference");
const { getGridFS } = require("../config/gridfs");

const toChartItems = (counts) =>
    Object.entries(counts)
        .map(([label, value]) => ({ label, value }))
        .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label));

const countBy = (items, getLabel, fallback = "Unspecified") => {
    const counts = {};
    items.forEach((item) => {
        const raw = getLabel(item);
        const label = raw === undefined || raw === null || String(raw).trim() === ""
            ? fallback
            : String(raw);
        counts[label] = (counts[label] || 0) + 1;
    });
    return toChartItems(counts);
};

const getExtension = (filename) => {
    const match = String(filename || "").toLowerCase().match(/\.([a-z0-9]{1,10})$/);
    return match ? match[1].toUpperCase() : "Unknown";
};

const getAnalytics = async (req, res, next) => {
    try {
        const userId = req.user._id;
        const projectQuery = req.user.role === "admin"
            ? {}
            : {
                $or: [
                    { owner: userId },
                    { "members.user": userId }
                ]
            };

        const projectsList = await Project.find(projectQuery).select(
            "title researchDomain status owner members createdAt"
        ).lean();

        const projectIds = projectsList.map((project) => project._id);

        const [tasksList, referencesList] = await Promise.all([
            projectIds.length
                ? Task.find({ project: { $in: projectIds } }).select(
                    "project status priority deadline completedAt createdAt"
                ).lean()
                : [],
            projectIds.length
                ? Reference.find({ project: { $in: projectIds } }).select(
                    "referenceType publicationYear createdAt"
                ).lean()
                : []
        ]);

        const bucket = getGridFS();
        const [documentFiles, datasetFiles] = projectIds.length
            ? await Promise.all([
                bucket.find({
                    "metadata.projectId": { $in: projectIds },
                    "metadata.fileType": "document"
                }).toArray(),
                bucket.find({
                    "metadata.projectId": { $in: projectIds },
                    "metadata.fileType": "dataset"
                }).toArray()
            ])
            : [[], []];

        const now = new Date();
        const completedTasks = tasksList.filter((task) => task.status === "completed");
        const pendingTasks = tasksList.length - completedTasks.length;
        const overdueTasks = tasksList.filter((task) =>
            task.status !== "completed" &&
            task.deadline &&
            new Date(task.deadline) < now
        ).length;

        const progressValues = projectsList.map((project) => {
            const projectTasks = tasksList.filter(
                (task) => String(task.project) === String(project._id)
            );
            if (!projectTasks.length) return 0;
            const done = projectTasks.filter((task) => task.status === "completed").length;
            return (done / projectTasks.length) * 100;
        });
        const averageProgress = progressValues.length
            ? Math.round(progressValues.reduce((sum, value) => sum + value, 0) / progressValues.length)
            : 0;

        const memberIds = new Set();
        let totalMembers = 0;
        const roleCounts = {};
        projectsList.forEach((project) => {
            (project.members || []).forEach((member) => {
                if (!member.user) return;
                const id = String(member.user);
                memberIds.add(id);
                totalMembers += 1;
                const role = member.role || "researcher";
                roleCounts[role] = (roleCounts[role] || 0) + 1;
            });
        });

        // A document can have multiple GridFS versions. Count one logical document
        // per logicalDocumentId and separately expose the number of stored versions.
        const documentGroups = new Map();
        documentFiles.forEach((file) => {
            const logicalId = String(file.metadata?.logicalDocumentId || file._id);
            const current = documentGroups.get(logicalId);
            const version = Number(file.metadata?.version || 1);
            if (!current || version > current.version) {
                documentGroups.set(logicalId, {
                    version,
                    filename: file.filename
                });
            }
        });
        const currentDocuments = Array.from(documentGroups.values());

        const completionCounts = {};
        completedTasks.forEach((task) => {
            if (!task.completedAt) return;
            const date = new Date(task.completedAt);
            if (Number.isNaN(date.getTime())) return;
            const label = date.toISOString().slice(0, 10);
            completionCounts[label] = (completionCounts[label] || 0) + 1;
        });
        const completionTrend = Object.entries(completionCounts)
            .sort(([a], [b]) => a.localeCompare(b))
            .slice(-30)
            .map(([label, value]) => ({ label, value }));

        const response = {
            success: true,
            overview: {
                totalProjects: projectsList.length,
                totalTasks: tasksList.length,
                completedTasks: completedTasks.length,
                pendingTasks,
                overdueTasks,
                totalTeams: projectsList.filter((project) => (project.members || []).length > 0).length,
                totalCollaborators: memberIds.size,
                totalDocuments: currentDocuments.length,
                totalDocumentVersions: documentFiles.length,
                totalDatasets: datasetFiles.length,
                totalReferences: referencesList.length
            },
            projects: {
                averageProgress,
                statusDistribution: countBy(projectsList, (project) => project.status),
                categoryDistribution: countBy(projectsList, (project) => project.researchDomain)
            },
            tasks: {
                statusDistribution: countBy(tasksList, (task) => task.status),
                priorityDistribution: countBy(tasksList, (task) => task.priority),
                completionTrend
            },
            teams: {
                totalMembers,
                roleDistribution: toChartItems(roleCounts),
                categoryDistribution: countBy(projectsList, (project) => project.researchDomain),
                statusDistribution: countBy(projectsList.filter((project) => (project.members || []).length > 0), (project) => project.status)
            },
            documents: {
                totalDocuments: currentDocuments.length,
                totalVersions: documentFiles.length,
                fileTypeDistribution: countBy(currentDocuments, (file) => getExtension(file.filename))
            },
            datasets: {
                totalDatasets: datasetFiles.length,
                fileTypeDistribution: countBy(datasetFiles, (file) => getExtension(file.filename))
            },
            references: {
                totalReferences: referencesList.length,
                typeDistribution: countBy(referencesList, (reference) => reference.referenceType),
                publicationYearDistribution: countBy(
                    referencesList.filter((reference) => reference.publicationYear),
                    (reference) => reference.publicationYear
                )
            }
        };

        res.status(200).json(response);
    } catch (error) {
        next(error);
    }
};

module.exports = { getAnalytics };
