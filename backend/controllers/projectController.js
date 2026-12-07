
const Project = require("../models/Project");
const Task = require("../models/Task");

// Create project
const createProject = async (req, res) => {
    try {
        const {
            title,
            description,
            researchDomain,
            problemStatement,
            objectives,
            topics,
            startDate,
            deadline
        } = req.body;

        if (!title || !description || !researchDomain) {
            return res.status(400).json({
                message: "Title, description and research domain are required"
            });
        }

        if (startDate && deadline &&
            new Date(deadline) < new Date(startDate)) {
            return res.status(400).json({
                message: "Deadline cannot be before the start date"
            });
        }

        const project = await Project.create({
            title,
            description,
            researchDomain,
            problemStatement,
            objectives: objectives || [],
            topics: topics || [],
            startDate,
            deadline,
            owner: req.user._id
        });

        const savedProject = await Project.findById(project._id)
            .populate("owner", "name email");

        res.status(201).json({
            message: "Research project created successfully",
            project: savedProject
        });

    } catch (error) {
        console.error("Create project error:", error.message);
        res.status(500).json({
            message: "Unable to create project"
        });
    }
};

// Get all projects accessible to current user
const getProjects = async (req, res) => {
    try {
        const accessFilter = req.user.role === "admin"
            ? {}
            : { $or: [{ owner: req.user._id }, { "members.user": req.user._id }] };

        const projects = await Project.find(accessFilter)
        .populate("owner", "name email")
        .populate("members.user", "name email")
        .sort({ updatedAt: -1 })
        .lean();

        res.json({
            count: projects.length,
            projects
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to fetch projects"
        });
    }
};

const getProjectSummary = async (req, res) => {
    try {
        const projectFilter = req.user.role === "admin"
            ? {}
            : { $or: [{ owner: req.user._id }, { "members.user": req.user._id }] };
        const [summary = {}] = await Project.aggregate([
            { $match: projectFilter },
            {
                $lookup: {
                    from: Task.collection.name,
                    let: { projectId: "$_id" },
                    pipeline: [
                        { $match: { $expr: { $eq: ["$project", "$$projectId"] } } },
                        {
                            $group: {
                                _id: null,
                                total: { $sum: 1 },
                                pending: { $sum: { $cond: [{ $ne: ["$status", "completed"] }, 1, 0] } }
                            }
                        }
                    ],
                    as: "taskCounts"
                }
            },
            {
                $group: {
                    _id: null,
                    totalProjects: { $sum: 1 },
                    activeProjects: {
                        $sum: { $cond: [{ $not: [{ $in: ["$status", ["completed", "onHold"]] }] }, 1, 0] }
                    },
                    totalTeams: { $sum: { $cond: [{ $gt: [{ $size: { $ifNull: ["$members", []] } }, 0] }, 1, 0] } },
                    totalTasks: { $sum: { $ifNull: [{ $arrayElemAt: ["$taskCounts.total", 0] }, 0] } },
                    pendingTasks: { $sum: { $ifNull: [{ $arrayElemAt: ["$taskCounts.pending", 0] }, 0] } }
                }
            },
            { $project: { _id: 0 } }
        ]);
        return res.json({
            totalProjects: summary.totalProjects || 0,
            activeProjects: summary.activeProjects || 0,
            totalTeams: summary.totalTeams || 0,
            totalTasks: summary.totalTasks || 0,
            pendingTasks: summary.pendingTasks || 0
        });
    } catch (error) {
        console.error("Project summary error:", error.message);
        return res.status(500).json({ message: "Unable to load project summary." });
    }
};

// Get single project
const getProjectById = async (req, res) => {
    try {
        const project = await Project.findById(req.params.id)
            .populate("owner", "name email")
            .populate("members.user", "name email")
            .lean();

        if (!project) {
            return res.status(404).json({
                message: "Project not found"
            });
        }

        const isOwner =
            project.owner._id.toString() === req.user._id.toString();

        const isMember = project.members.some(
            member => member.user._id.toString() === req.user._id.toString()
        );

        if (!isOwner && !isMember && req.user.role !== "admin") {
            return res.status(403).json({
                message: "You do not have access to this project"
            });
        }

        res.json({ project });

    } catch (error) {
        res.status(500).json({
            message: "Unable to fetch project"
        });
    }
};

// Update project
const updateProject = async (req, res) => {
    try {
        const project = await Project.findById(req.params.id);

        if (!project) {
            return res.status(404).json({
                message: "Project not found"
            });
        }

        const isOwner =
            project.owner.toString() === req.user._id.toString();

        if (!isOwner && req.user.role !== "admin") {
            return res.status(403).json({
                message: "Only the project owner can update this project"
            });
        }

        const allowedFields = [
            "title",
            "description",
            "researchDomain",
            "problemStatement",
            "objectives",
            "topics",
            "status",
            "visibility",
            "startDate",
            "deadline"
        ];

        allowedFields.forEach(field => {
            if (req.body[field] !== undefined) {
                project[field] = req.body[field];
            }
        });

        if (project.startDate && project.deadline &&
            project.deadline < project.startDate) {
            return res.status(400).json({
                message: "Deadline cannot be before start date"
            });
        }

        await project.save();

        res.json({
            message: "Project updated successfully",
            project
        });

    } catch (error) {
        console.error("Update project error:", error.message);
        res.status(500).json({
            message: "Unable to update project"
        });
    }
};

// Delete project
const deleteProject = async (req, res) => {
    try {
        const project = await Project.findById(req.params.id);

        if (!project) {
            return res.status(404).json({
                message: "Project not found"
            });
        }

        const isOwner =
            project.owner.toString() === req.user._id.toString();

        if (!isOwner && req.user.role !== "admin") {
            return res.status(403).json({
                message: "Only the project owner can delete this project"
            });
        }

        await project.deleteOne();

        res.json({
            message: "Project deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to delete project"
        });
    }
};

module.exports = {
    createProject,
    getProjects,
    getProjectSummary,
    getProjectById,
    updateProject,
    deleteProject
};
