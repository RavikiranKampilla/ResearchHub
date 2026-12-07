
const mongoose = require("mongoose");
const Project = require("../models/Project");
const Task = require("../models/Task");
const Notification = require("../models/Notification");

// Create notifications for newly assigned members
const notifyAssignees = async (userIds, task, project, senderId) => {
    try {
        if (!userIds.length) return;

        const notifications = userIds.map(userId => ({
            recipient: userId,
            sender: senderId,
            project: project._id,
            type: "task_assigned",
            title: "New Task Assigned",
            message: `You have been assigned "${task.title}" in ${project.title}.`,
            link: "/tasks"
        }));

        await Notification.insertMany(notifications);
    } catch (error) {
        console.error("Task notification error:", error.message);
    }
};

// Check project membership
const isProjectMember = (project, userId) => {
    return (
        project.owner.toString() === userId.toString() ||
        project.members.some(
            member => member.user.toString() === userId.toString()
        )
    );
};

// Check whether user can manage project tasks
const canManageTasks = (project, user) => {
    const isOwner =
        project.owner.toString() === user._id.toString();

    const isLeader = project.members.some(
        member =>
            member.user.toString() === user._id.toString() &&
            member.role === "teamLeader"
    );

    return isOwner || isLeader || user.role === "admin";
};

// Validate project ID
const validProjectId = id => mongoose.Types.ObjectId.isValid(id);

const getTasksForProjects = async (projectIds) => {
    const tasks = await Task.aggregate([
        { $match: { project: { $in: projectIds } } },
        { $sort: { createdAt: -1 } },
        {
            $project: {
                project: 1,
                title: 1,
                description: 1,
                assignedTo: 1,
                createdBy: 1,
                priority: 1,
                status: 1,
                deadline: 1,
                completedAt: 1,
                createdAt: 1,
                updatedAt: 1,
                comments: { $size: { $ifNull: ["$comments", []] } }
            }
        }
    ]);
    return Task.populate(tasks, [
        { path: "assignedTo", select: "name email profileImage" },
        { path: "createdBy", select: "name email" }
    ]);
};

// Create task
const createTask = async (req, res) => {
    try {
        const { title, description, assignedTo, priority, deadline, status } = req.body;

        if (!title || !title.trim()) {
            return res.status(400).json({
                message: "Task title is required"
            });
        }

        if (!["low", "medium", "high", "urgent"].includes(priority || "medium")) {
            return res.status(400).json({
                message: "Invalid task priority"
            });
        }

        if (!["todo", "inProgress", "review", "completed"].includes(status || "todo")) {
            return res.status(400).json({
                message: "Invalid task status"
            });
        }

        if (deadline && Number.isNaN(Date.parse(deadline))) {
            return res.status(400).json({
                message: "Invalid deadline"
            });
        }

        if (!validProjectId(req.params.projectId)) {
            return res.status(400).json({
                message: "Invalid project ID"
            });
        }

        const project = await Project.findById(req.params.projectId);

        if (!project) {
            return res.status(404).json({
                message: "Project not found"
            });
        }

        if (!canManageTasks(project, req.user)) {
            return res.status(403).json({
                message: "You cannot create tasks for this project"
            });
        }

        const assignedUsers = assignedTo || [];

        if (!Array.isArray(assignedUsers)) {
            return res.status(400).json({
                message: "assignedTo must be an array of user IDs"
            });
        }

        const allowedMembers = [
            project.owner.toString(),
            ...project.members.map(member => member.user.toString())
        ];

        const uniqueAssignees = [...new Set(assignedUsers.map(String))];

        if (uniqueAssignees.some(id => !validProjectId(id))) {
            return res.status(400).json({
                message: "One or more assigned user IDs are invalid"
            });
        }

        if (uniqueAssignees.some(id => !allowedMembers.includes(id))) {
            return res.status(400).json({
                message: "Tasks can only be assigned to project members"
            });
        }

        const task = await Task.create({
            project: project._id,
            title: title.trim(),
            description,
            assignedTo: uniqueAssignees,
            createdBy: req.user._id,
            priority: priority || "medium",
            status: status || "todo",
            deadline: deadline || null
        });

        // Notify assigned members
        await notifyAssignees(
            uniqueAssignees,
            task,
            project,
            req.user._id
        );

        await task.populate("assignedTo", "name email");
        await task.populate("createdBy", "name email");

        res.status(201).json({
            message: "Task created successfully",
            task
        });

    } catch (error) {
        console.error("Create task error:", error.message);
        res.status(500).json({
            message: "Unable to create task"
        });
    }
};

// Get all tasks in a project
const getProjectTasks = async (req, res) => {
    try {
        if (!validProjectId(req.params.projectId)) {
            return res.status(400).json({
                message: "Invalid project ID"
            });
        }

        const project = await Project.findById(req.params.projectId);

        if (!project) {
            return res.status(404).json({
                message: "Project not found"
            });
        }

        if (
            !isProjectMember(project, req.user._id) &&
            req.user.role !== "admin"
        ) {
            return res.status(403).json({
                message: "Access denied"
            });
        }

        const tasks = await getTasksForProjects([project._id]);

        res.json({
            totalTasks: tasks.length,
            tasks
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to fetch tasks"
        });
    }
};

const getAccessibleTasks = async (req, res) => {
    try {
        const projectFilter = req.user.role === "admin"
            ? {}
            : { $or: [{ owner: req.user._id }, { "members.user": req.user._id }] };
        const projects = await Project.find(projectFilter).select("_id").lean();
        const projectIds = projects.map(project => project._id);
        if (!projectIds.length) return res.json({ totalTasks: 0, tasks: [] });

        const tasks = await getTasksForProjects(projectIds);

        return res.json({ totalTasks: tasks.length, tasks });
    } catch (error) {
        console.error("Accessible task list error:", error.message);
        return res.status(500).json({ message: "Unable to fetch tasks." });
    }
};

// Get one task
const getTaskById = async (req, res) => {
    try {
        if (!validProjectId(req.params.taskId)) {
            return res.status(400).json({
                message: "Invalid task ID"
            });
        }

        const task = await Task.findById(req.params.taskId)
            .populate("assignedTo", "name email profileImage")
            .populate("createdBy", "name email")
            .populate("comments.author", "name profileImage");

        if (!task) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        const project = await Project.findById(task.project);

        if (
            !project ||
            (!isProjectMember(project, req.user._id) &&
                req.user.role !== "admin")
        ) {
            return res.status(403).json({
                message: "Access denied"
            });
        }

        res.json({ task });

    } catch (error) {
        res.status(500).json({
            message: "Unable to fetch task"
        });
    }
};

// Update task details or status
const updateTask = async (req, res) => {
    try {
        if (!validProjectId(req.params.taskId)) {
            return res.status(400).json({
                message: "Invalid task ID"
            });
        }

        const task = await Task.findById(req.params.taskId);

        if (!task) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        const project = await Project.findById(task.project);

        if (!project) {
            return res.status(404).json({
                message: "Project not found"
            });
        }

        const manager = canManageTasks(project, req.user);

        const assigned = task.assignedTo.some(
            id => id.toString() === req.user._id.toString()
        );

        if (!manager && !assigned) {
            return res.status(403).json({
                message: "You cannot update this task"
            });
        }

        // Keep the existing assignees for comparison
        const previousAssignees = task.assignedTo.map(
            id => id.toString()
        );

        const {
            title,
            description,
            assignedTo,
            priority,
            status,
            deadline
        } = req.body;

        if (manager) {
            if (title !== undefined) {
                if (!title.trim()) {
                    return res.status(400).json({
                        message: "Task title cannot be empty"
                    });
                }

                task.title = title.trim();
            }

            if (description !== undefined) {
                task.description = description;
            }

            if (priority !== undefined) {
                if (!["low", "medium", "high", "urgent"].includes(priority)) {
                    return res.status(400).json({
                        message: "Invalid task priority"
                    });
                }

                task.priority = priority;
            }

            if (deadline !== undefined) {
                if (deadline && Number.isNaN(Date.parse(deadline))) {
                    return res.status(400).json({
                        message: "Invalid deadline"
                    });
                }

                task.deadline = deadline || null;
            }

            if (assignedTo !== undefined) {
                if (!Array.isArray(assignedTo)) {
                    return res.status(400).json({
                        message: "assignedTo must be an array"
                    });
                }

                const allowedMembers = [
                    project.owner.toString(),
                    ...project.members.map(member => member.user.toString())
                ];

                const uniqueAssignees = [...new Set(assignedTo.map(String))];

                if (
                    uniqueAssignees.some(id => !validProjectId(id)) ||
                    uniqueAssignees.some(id => !allowedMembers.includes(id))
                ) {
                    return res.status(400).json({
                        message: "All assignees must be project members"
                    });
                }

                task.assignedTo = uniqueAssignees;
            }
        } else {
            // Assigned members can only update task status
            const allowedFields = ["status"];

            const extraFields = Object.keys(req.body).filter(
                key => !allowedFields.includes(key)
            );

            if (extraFields.length > 0) {
                return res.status(403).json({
                    message: "Assigned members can only update task status"
                });
            }
        }

        if (status !== undefined) {
            if (!["todo", "inProgress", "review", "completed"].includes(status)) {
                return res.status(400).json({
                    message: "Invalid task status"
                });
            }

            task.status = status;
            task.completedAt =
                status === "completed" ? new Date() : null;
        }

        await task.save();

        // Find members who were newly assigned
        const newAssignees = task.assignedTo
            .map(id => id.toString())
            .filter(id => !previousAssignees.includes(id));

        // Notify only newly assigned members
        await notifyAssignees(
            newAssignees,
            task,
            project,
            req.user._id
        );

        await task.populate("assignedTo", "name email");
        await task.populate("createdBy", "name email");

        res.json({
            message: "Task updated successfully",
            task
        });

    } catch (error) {
        console.error("Update task error:", error.message);
        res.status(500).json({
            message: "Unable to update task"
        });
    }
};

// Delete task
const deleteTask = async (req, res) => {
    try {
        if (!validProjectId(req.params.taskId)) {
            return res.status(400).json({
                message: "Invalid task ID"
            });
        }

        const task = await Task.findById(req.params.taskId);

        if (!task) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        const project = await Project.findById(task.project);

        if (!project || !canManageTasks(project, req.user)) {
            return res.status(403).json({
                message: "You cannot delete this task"
            });
        }

        await task.deleteOne();

        res.json({
            message: "Task deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to delete task"
        });
    }
};

// Add task comment
const addTaskComment = async (req, res) => {
    try {
        const { message } = req.body;

        if (!message || !message.trim()) {
            return res.status(400).json({
                message: "Comment cannot be empty"
            });
        }

        if (!validProjectId(req.params.taskId)) {
            return res.status(400).json({
                message: "Invalid task ID"
            });
        }

        const task = await Task.findById(req.params.taskId);

        if (!task) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        const project = await Project.findById(task.project);

        if (
            !project ||
            (!isProjectMember(project, req.user._id) &&
                req.user.role !== "admin")
        ) {
            return res.status(403).json({
                message: "Only project members can comment"
            });
        }

        task.comments.push({
            author: req.user._id,
            message: message.trim()
        });

        await task.save();
        await task.populate("comments.author", "name profileImage");

        res.status(201).json({
            message: "Comment added successfully",
            comments: task.comments
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to add comment"
        });
    }
};

module.exports = {
    createTask,
    getProjectTasks,
    getAccessibleTasks,
    getTaskById,
    updateTask,
    deleteTask,
    addTaskComment
};
