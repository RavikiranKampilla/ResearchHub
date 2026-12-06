const mongoose = require("mongoose");
const Project = require("../models/Project");
const Task = require("../models/Task");

const getProjectAccess = async (projectId, user) => {
    if (!mongoose.Types.ObjectId.isValid(projectId)) {
        return { error: { status: 400, message: "Invalid project ID." } };
    }

    const project = await Project.findById(projectId);
    if (!project) {
        return { error: { status: 404, message: "Project not found." } };
    }

    const userId = String(user._id);
    const isAdmin = user.role === "admin";
    const isOwner = String(project.owner) === userId;
    const membership = project.members.find(
        (member) => member.user && String(member.user) === userId
    );
    const isMember = Boolean(membership);
    const isTeamLeader = membership?.role === "teamLeader";

    if (!isAdmin && !isOwner && !isMember) {
        return { error: { status: 403, message: "You do not have access to this project." } };
    }

    return {
        project,
        canManage: isAdmin || isOwner || isTeamLeader
    };
};

const getMilestones = async (req, res) => {
    try {
        const access = await getProjectAccess(req.params.projectId, req.user);
        if (access.error) {
            return res.status(access.error.status).json({ success: false, message: access.error.message });
        }

        const project = access.project;
        const milestones = [...project.milestones].sort((a, b) => {
            const orderDifference = (a.order || 0) - (b.order || 0);
            return orderDifference || new Date(a.createdAt) - new Date(b.createdAt);
        });

        const [totalTasks, completedTasks] = await Promise.all([
            Task.countDocuments({ project: project._id }),
            Task.countDocuments({ project: project._id, status: "completed" })
        ]);

        const totalMilestones = milestones.length;
        const completedMilestones = milestones.filter(item => item.status === "completed").length;
        const progress = totalMilestones
            ? Math.round((completedMilestones / totalMilestones) * 100)
            : 0;

        return res.json({
            success: true,
            milestones,
            summary: {
                totalMilestones,
                completedMilestones,
                progress,
                totalTasks,
                completedTasks,
                taskProgress: totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0
            },
            permissions: { canManage: access.canManage }
        });
    } catch (error) {
        console.error("Get milestones error:", error.message);
        return res.status(500).json({ success: false, message: "Unable to fetch milestones." });
    }
};

const createMilestone = async (req, res) => {
    try {
        const access = await getProjectAccess(req.params.projectId, req.user);
        if (access.error) {
            return res.status(access.error.status).json({ success: false, message: access.error.message });
        }
        if (!access.canManage) {
            return res.status(403).json({ success: false, message: "Only the project owner, Team Leader or Admin can manage milestones." });
        }

        const { title, description = "", dueDate = null, status = "planned" } = req.body;
        if (!title || !String(title).trim()) {
            return res.status(400).json({ success: false, message: "Milestone title is required." });
        }
        if (!["planned", "inProgress", "completed", "blocked"].includes(status)) {
            return res.status(400).json({ success: false, message: "Invalid milestone status." });
        }
        if (dueDate && Number.isNaN(new Date(dueDate).getTime())) {
            return res.status(400).json({ success: false, message: "Invalid milestone due date." });
        }

        const project = access.project;
        const milestone = project.milestones.create({
            title: String(title).trim(),
            description,
            dueDate: dueDate || null,
            status,
            order: project.milestones.length,
            createdBy: req.user._id,
            updatedBy: req.user._id,
            completedAt: status === "completed" ? new Date() : null
        });
        project.milestones.push(milestone);
        await project.save();

        return res.status(201).json({
            success: true,
            message: "Milestone created successfully.",
            milestone: project.milestones.id(milestone._id)
        });
    } catch (error) {
        console.error("Create milestone error:", error.message);
        return res.status(500).json({ success: false, message: "Unable to create milestone." });
    }
};

const updateMilestone = async (req, res) => {
    try {
        const access = await getProjectAccess(req.params.projectId, req.user);
        if (access.error) {
            return res.status(access.error.status).json({ success: false, message: access.error.message });
        }
        if (!access.canManage) {
            return res.status(403).json({ success: false, message: "Only the project owner, Team Leader or Admin can manage milestones." });
        }

        const project = access.project;
        const milestone = project.milestones.id(req.params.milestoneId);
        if (!milestone) {
            return res.status(404).json({ success: false, message: "Milestone not found." });
        }

        const { title, description, dueDate, status } = req.body;
        if (title !== undefined) {
            if (!String(title).trim()) {
                return res.status(400).json({ success: false, message: "Milestone title cannot be empty." });
            }
            milestone.title = String(title).trim();
        }
        if (description !== undefined) milestone.description = description;
        if (dueDate !== undefined) {
            if (dueDate && Number.isNaN(new Date(dueDate).getTime())) {
                return res.status(400).json({ success: false, message: "Invalid milestone due date." });
            }
            milestone.dueDate = dueDate || null;
        }
        if (status !== undefined) {
            if (!["planned", "inProgress", "completed", "blocked"].includes(status)) {
                return res.status(400).json({ success: false, message: "Invalid milestone status." });
            }
            milestone.status = status;
            milestone.completedAt = status === "completed"
                ? (milestone.completedAt || new Date())
                : null;
        }

        milestone.updatedBy = req.user._id;
        await project.save();

        return res.json({
            success: true,
            message: "Milestone updated successfully.",
            milestone
        });
    } catch (error) {
        console.error("Update milestone error:", error.message);
        return res.status(500).json({ success: false, message: "Unable to update milestone." });
    }
};

const deleteMilestone = async (req, res) => {
    try {
        const access = await getProjectAccess(req.params.projectId, req.user);
        if (access.error) {
            return res.status(access.error.status).json({ success: false, message: access.error.message });
        }
        if (!access.canManage) {
            return res.status(403).json({ success: false, message: "Only the project owner, Team Leader or Admin can manage milestones." });
        }

        const project = access.project;
        const milestone = project.milestones.id(req.params.milestoneId);
        if (!milestone) {
            return res.status(404).json({ success: false, message: "Milestone not found." });
        }

        milestone.deleteOne();
        project.milestones.forEach((item, index) => { item.order = index; });
        await project.save();

        return res.json({ success: true, message: "Milestone deleted successfully." });
    } catch (error) {
        console.error("Delete milestone error:", error.message);
        return res.status(500).json({ success: false, message: "Unable to delete milestone." });
    }
};

module.exports = {
    getMilestones,
    createMilestone,
    updateMilestone,
    deleteMilestone
};
