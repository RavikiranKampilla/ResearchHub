const mongoose = require("mongoose");
const User = require("../models/User");
const Session = require("../models/Session");
const Project = require("../models/Project");
const Invitation = require("../models/Invitation");
const Task = require("../models/Task");
const ActivityLog = require("../models/ActivityLog");
const { getGridFS } = require("../config/gridfs");

const validRoles = ["researcher", "teamLeader", "professor", "admin"];
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const writeActivity = async ({ actor, action, targetType, targetId, details = {} }) => {
    try {
        await ActivityLog.create({
            actor,
            action,
            targetType,
            targetId: targetId ? String(targetId) : "",
            details
        });
    } catch (error) {
        console.error("Admin activity log error:", error.message);
    }
};

const getDashboard = async (req, res, next) => {
    try {
        const [
            totalUsers,
            activeUsers,
            inactiveUsers,
            usersByRole,
            totalProjects,
            projectsByStatus,
            totalTasks,
            totalInvitations,
            pendingInvitations,
            recentActivities
        ] = await Promise.all([
            User.countDocuments(),
            User.countDocuments({ isActive: true }),
            User.countDocuments({ isActive: false }),
            User.aggregate([
                { $group: { _id: "$role", count: { $sum: 1 } } },
                { $sort: { _id: 1 } }
            ]),
            Project.countDocuments(),
            Project.aggregate([
                { $group: { _id: "$status", count: { $sum: 1 } } },
                { $sort: { _id: 1 } }
            ]),
            Task.countDocuments(),
            Invitation.countDocuments(),
            Invitation.countDocuments({
                status: "pending",
                expiresAt: { $gt: new Date() }
            }),
            ActivityLog.find()
                .sort({ createdAt: -1 })
                .limit(10)
                .populate("actor", "name email role")
                .lean()
        ]);

        const [teamProjects, documentFiles] = await Promise.all([
            Project.countDocuments({ "members.0": { $exists: true } }),
            getGridFS().find({ "metadata.fileType": "document" }).toArray()
        ]);

        const logicalDocuments = new Set(
            documentFiles.map(file =>
                String(file.metadata?.logicalDocumentId || file._id)
            )
        );

        res.json({
            success: true,
            overview: {
                totalUsers,
                activeUsers,
                inactiveUsers,
                totalProjects,
                totalTeams: teamProjects,
                totalDocuments: logicalDocuments.size,
                totalDocumentVersions: documentFiles.length,
                totalTasks,
                totalInvitations,
                pendingInvitations
            },
            usersByRole: usersByRole.map(x => ({
                role: x._id,
                count: x.count
            })),
            projectsByStatus: projectsByStatus.map(x => ({
                status: x._id,
                count: x.count
            })),
            recentActivities
        });
    } catch (error) {
        next(error);
    }
};

const getUsers = async (req, res, next) => {
    try {
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));

        const filter = {};

        if (req.query.role && validRoles.includes(req.query.role)) {
            filter.role = req.query.role;
        }

        if (req.query.status === "active") {
            filter.isActive = true;
        }

        if (req.query.status === "inactive") {
            filter.isActive = false;
        }

        if (req.query.search) {
            const search = new RegExp(
                escapeRegex(String(req.query.search).trim()),
                "i"
            );

            filter.$or = [
                { name: search },
                { email: search },
                { institution: search }
            ];
        }

        const [users, total] = await Promise.all([
            User.find(filter)
                .select("name email role institution department isActive isEmailVerified createdAt updatedAt")
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),
            User.countDocuments(filter)
        ]);

        res.json({
            success: true,
            users,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        next(error);
    }
};

const updateUserRole = async (req, res, next) => {
    try {
        const { role } = req.body;

        if (!validRoles.includes(role)) {
            return res.status(400).json({
                message: "Select a valid role."
            });
        }

        if (!mongoose.Types.ObjectId.isValid(req.params.userId)) {
            return res.status(400).json({
                message: "Invalid user ID."
            });
        }

        if (
            String(req.user._id) === req.params.userId &&
            role !== "admin"
        ) {
            return res.status(400).json({
                message: "You cannot remove your own admin role."
            });
        }

        const user = await User.findById(req.params.userId);

        if (!user) {
            return res.status(404).json({
                message: "User not found."
            });
        }

        const previousRole = user.role;

        user.role = role;
        await user.save();

        await writeActivity({
            actor: req.user._id,
            action: "user.role_updated",
            targetType: "user",
            targetId: user._id,
            details: {
                email: user.email,
                previousRole,
                newRole: role
            }
        });

        res.json({
            success: true,
            message: "User role updated.",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                isActive: user.isActive
            }
        });
    } catch (error) {
        next(error);
    }
};

const updateUserStatus = async (req, res, next) => {
    try {
        const { isActive } = req.body;

        if (typeof isActive !== "boolean") {
            return res.status(400).json({
                message: "isActive must be true or false."
            });
        }

        if (!mongoose.Types.ObjectId.isValid(req.params.userId)) {
            return res.status(400).json({
                message: "Invalid user ID."
            });
        }

        if (
            String(req.user._id) === req.params.userId &&
            !isActive
        ) {
            return res.status(400).json({
                message: "You cannot deactivate your own account."
            });
        }

        const user = await User.findById(req.params.userId)
            .select("+tokenVersion");

        if (!user) {
            return res.status(404).json({
                message: "User not found."
            });
        }

        user.isActive = isActive;

        // Invalidate all existing sessions when an account is deactivated.
        if (!isActive) {
            user.tokenVersion = (user.tokenVersion || 0) + 1;

            await Session.updateMany(
                {
                    user: user._id,
                    revokedAt: null
                },
                {
                    $set: {
                        revokedAt: new Date(),
                        revokedReason: "admin_deactivated"
                    }
                }
            );
        }

        await user.save();

        await writeActivity({
            actor: req.user._id,
            action: isActive ? "user.activated" : "user.deactivated",
            targetType: "user",
            targetId: user._id,
            details: {
                email: user.email
            }
        });

        res.json({
            success: true,
            message: `User ${isActive ? "activated" : "deactivated"}.`,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                isActive: user.isActive
            }
        });
    } catch (error) {
        next(error);
    }
};

const getProjects = async (req, res, next) => {
    try {
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));

        const filter = {};

        if (req.query.status) {
            filter.status = req.query.status;
        }

        if (req.query.search) {
            filter.title = new RegExp(
                escapeRegex(String(req.query.search).trim()),
                "i"
            );
        }

        const [projects, total] = await Promise.all([
            Project.find(filter)
                .populate("owner", "name email role")
                .populate("members.user", "name email role")
                .sort({ updatedAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),
            Project.countDocuments(filter)
        ]);

        res.json({
            success: true,
            projects,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        next(error);
    }
};

const deleteProject = async (req, res, next) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.projectId)) {
            return res.status(400).json({
                message: "Invalid project ID."
            });
        }

        const project = await Project.findById(req.params.projectId);

        if (!project) {
            return res.status(404).json({
                message: "Project not found."
            });
        }

        await project.deleteOne();

        await writeActivity({
            actor: req.user._id,
            action: "project.deleted_by_admin",
            targetType: "project",
            targetId: project._id,
            details: {
                title: project.title
            }
        });

        res.json({
            success: true,
            message: "Project deleted."
        });
    } catch (error) {
        next(error);
    }
};

const getTeams = async (req, res, next) => {
    try {
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));

        const filter = {
            "members.0": { $exists: true }
        };

        if (req.query.search) {
            filter.title = new RegExp(
                escapeRegex(String(req.query.search).trim()),
                "i"
            );
        }

        const [teams, total] = await Promise.all([
            Project.find(filter)
                .populate("owner", "name email role")
                .populate("members.user", "name email role institution")
                .sort({ updatedAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),
            Project.countDocuments(filter)
        ]);

        res.json({
            success: true,
            teams: teams.map(project => ({
                projectId: project._id,
                projectTitle: project.title,
                owner: project.owner,
                members: project.members,
                totalMembers: (project.members || []).length + 1,
                status: project.status,
                updatedAt: project.updatedAt
            })),
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        next(error);
    }
};

const getInvitations = async (req, res, next) => {
    try {
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));

        const filter = {};

        if (req.query.status) {
            filter.status = req.query.status;
        }

        const [invitations, total] = await Promise.all([
            Invitation.find(filter)
                .populate("project", "title")
                .populate("invitedBy", "name email")
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),
            Invitation.countDocuments(filter)
        ]);

        res.json({
            success: true,
            invitations,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        next(error);
    }
};

const getDocuments = async (req, res, next) => {
    try {
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));

        const filter = {
            "metadata.fileType": "document"
        };

        if (
            req.query.projectId &&
            mongoose.Types.ObjectId.isValid(req.query.projectId)
        ) {
            filter["metadata.projectId"] =
                new mongoose.Types.ObjectId(req.query.projectId);
        }

        if (req.query.search) {
            filter.filename = new RegExp(
                escapeRegex(String(req.query.search).trim()),
                "i"
            );
        }

        const bucket = getGridFS();

        const [files, total] = await Promise.all([
            bucket.find(filter)
                .sort({ uploadDate: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .toArray(),
            bucket.find(filter).count()
        ]);

        const projectIds = [
            ...new Set(
                files.map(file =>
                    String(file.metadata?.projectId || "")
                ).filter(Boolean)
            )
        ];

        const uploaderIds = [
            ...new Set(
                files.map(file =>
                    String(file.metadata?.uploadedBy || "")
                ).filter(Boolean)
            )
        ];

        const [projects, uploaders] = await Promise.all([
            Project.find({
                _id: { $in: projectIds }
            }).select("title").lean(),

            User.find({
                _id: { $in: uploaderIds }
            }).select("name email").lean()
        ]);

        const projectMap = new Map(
            projects.map(item => [
                String(item._id),
                item.title
            ])
        );

        const uploaderMap = new Map(
            uploaders.map(item => [
                String(item._id),
                {
                    id: item._id,
                    name: item.name,
                    email: item.email
                }
            ])
        );

        res.json({
            success: true,
            documents: files.map(file => ({
                id: file._id,
                logicalDocumentId: file.metadata?.logicalDocumentId || file._id,
                name: file.filename,
                size: file.length,
                contentType: file.contentType,
                projectId: file.metadata?.projectId,
                projectTitle:
                    projectMap.get(String(file.metadata?.projectId)) ||
                    "Deleted project",
                uploadedBy:
                    uploaderMap.get(String(file.metadata?.uploadedBy)) || null,
                description: file.metadata?.description || "",
                version: file.metadata?.version || 1,
                uploadedAt: file.uploadDate
            })),
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        next(error);
    }
};

const deleteDocument = async (req, res, next) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.fileId)) {
            return res.status(400).json({
                message: "Invalid document ID."
            });
        }

        const bucket = getGridFS();
        const id = new mongoose.Types.ObjectId(req.params.fileId);

        const file = (
            await bucket.find({
                _id: id,
                "metadata.fileType": "document"
            }).toArray()
        )[0];

        if (!file) {
            return res.status(404).json({
                message: "Document version not found."
            });
        }

        await bucket.delete(id);

        await writeActivity({
            actor: req.user._id,
            action: "document.deleted_by_admin",
            targetType: "document",
            targetId: id,
            details: {
                filename: file.filename,
                projectId: String(file.metadata?.projectId || "")
            }
        });

        res.json({
            success: true,
            message: "Document version deleted."
        });
    } catch (error) {
        next(error);
    }
};

const getActivities = async (req, res, next) => {
    try {
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 30));

        const filter = {};

        if (req.query.action) {
            filter.action = req.query.action;
        }

        const [activities, total] = await Promise.all([
            ActivityLog.find(filter)
                .populate("actor", "name email role")
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),
            ActivityLog.countDocuments(filter)
        ]);

        res.json({
            success: true,
            activities,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getDashboard,
    getUsers,
    updateUserRole,
    updateUserStatus,
    getProjects,
    deleteProject,
    getTeams,
    getInvitations,
    getDocuments,
    deleteDocument,
    getActivities
};