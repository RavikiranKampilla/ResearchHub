const mongoose = require("mongoose");
const Project = require("../models/Project");
const Task = require("../models/Task");
const Reference = require("../models/Reference");
const ActivityLog = require("../models/ActivityLog");
const { getGridFS } = require("../config/gridfs");

const toId = (value) => value ? String(value._id || value) : "";

const getRecentActivity = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 30));
    const userId = toId(req.user?._id);
    const isAdmin = req.user?.role === "admin";

    const projectFilter = isAdmin
      ? {}
      : { $or: [{ owner: req.user._id }, { "members.user": req.user._id }] };

    const projects = await Project.find(projectFilter)
      .select("title owner members milestones createdAt updatedAt")
      .populate("owner", "name email role")
      .populate("members.user", "name email role")
      .lean();

    const projectIds = projects.map((project) => project._id);
    const projectIdSet = new Set(projectIds.map(String));
    const projectNames = new Map(projects.map((project) => [String(project._id), project.title]));
    const activities = [];

    const push = (item) => {
      if (!item.createdAt || Number.isNaN(new Date(item.createdAt).getTime())) return;
      activities.push({ ...item, createdAt: new Date(item.createdAt).toISOString() });
    };

    if (projectIds.length) {
      const [tasks, references, files, logs] = await Promise.all([
        Task.find({ project: { $in: projectIds } })
          .populate("createdBy", "name email role")
          .populate("comments.author", "name email role")
          .select("title project createdBy createdAt updatedAt comments status")
          .lean(),
        Reference.find({ project: { $in: projectIds } })
          .populate("addedBy", "name email role")
          .select("title project addedBy createdAt")
          .lean(),
        getGridFS().find({
          "metadata.projectId": { $in: projectIds.map((id) => new mongoose.Types.ObjectId(id)) },
          "metadata.fileType": { $in: ["document", "dataset"] }
        }).sort({ uploadDate: -1 }).limit(500).toArray(),
        ActivityLog.find({
          $or: [
            { targetId: { $in: projectIds.map(String) } },
            { "details.projectId": { $in: projectIds.map(String) } }
          ]
        }).populate("actor", "name email role").sort({ createdAt: -1 }).limit(100).lean()
      ]);

      for (const task of tasks) {
        const projectId = toId(task.project);
        const actor = task.createdBy;
        push({
          id: `task-created-${task._id}`,
          type: "task_created",
          action: "created a task",
          actor: actor ? { id: toId(actor), name: actor.name, email: actor.email, role: actor.role } : null,
          target: task.title,
          targetType: "task",
          targetId: String(task._id),
          projectId,
          projectTitle: projectNames.get(projectId) || "Project",
          createdAt: task.createdAt
        });

        for (const comment of task.comments || []) {
          const author = comment.author;
          push({
            id: `task-comment-${comment._id || `${task._id}-${new Date(comment.createdAt).getTime()}`}`,
            type: "task_comment",
            action: "commented on a task",
            actor: author ? { id: toId(author), name: author.name, email: author.email, role: author.role } : null,
            target: task.title,
            targetType: "task",
            targetId: String(task._id),
            projectId,
            projectTitle: projectNames.get(projectId) || "Project",
            createdAt: comment.createdAt
          });
        }
      }

      for (const reference of references) {
        const actor = reference.addedBy;
        const projectId = toId(reference.project);
        push({
          id: `reference-${reference._id}`,
          type: "reference_added",
          action: "added a reference",
          actor: actor ? { id: toId(actor), name: actor.name, email: actor.email, role: actor.role } : null,
          target: reference.title,
          targetType: "reference",
          targetId: String(reference._id),
          projectId,
          projectTitle: projectNames.get(projectId) || "Project",
          createdAt: reference.createdAt
        });
      }

      for (const file of files) {
        const projectId = toId(file.metadata?.projectId);
        const isDataset = file.metadata?.fileType === "dataset";
        const uploaderId = toId(file.metadata?.uploadedBy);
        const project = projects.find((item) => String(item._id) === projectId);
        const member = [
          project?.owner,
          ...(project?.members || []).map((entry) => entry.user)
        ].find((person) => toId(person) === uploaderId);
        push({
          id: `${isDataset ? "dataset" : "document"}-${file._id}`,
          type: isDataset ? "dataset_uploaded" : "document_uploaded",
          action: isDataset ? "uploaded a dataset" : "uploaded a document",
          actor: member ? { id: uploaderId, name: member.name, email: member.email, role: member.role } : null,
          target: file.filename,
          targetType: isDataset ? "dataset" : "document",
          targetId: String(file._id),
          projectId,
          projectTitle: projectNames.get(projectId) || "Project",
          createdAt: file.uploadDate
        });
      }

      for (const project of projects) {
        for (const milestone of project.milestones || []) {
          const createdBy = (project.members || []).map((entry) => entry.user).concat(project.owner)
            .find((person) => toId(person) === toId(milestone.createdBy));
          push({
            id: `milestone-${milestone._id}`,
            type: "milestone_created",
            action: "created a milestone",
            actor: createdBy ? { id: toId(createdBy), name: createdBy.name, email: createdBy.email, role: createdBy.role } : null,
            target: milestone.title,
            targetType: "milestone",
            targetId: String(milestone._id),
            projectId: String(project._id),
            projectTitle: project.title,
            createdAt: milestone.createdAt
          });
        }
      }

      for (const log of logs) {
        const details = log.details || {};
        const projectId = projectIdSet.has(String(details.projectId || "")) ? String(details.projectId) :
          (projectIdSet.has(String(log.targetId || "")) ? String(log.targetId) : "");
        push({
          id: `log-${log._id}`,
          type: log.action,
          action: String(log.action || "updated activity").replace(/[._]/g, " "),
          actor: log.actor ? { id: toId(log.actor), name: log.actor.name, email: log.actor.email, role: log.actor.role } : null,
          target: details.title || details.filename || details.email || log.targetType,
          targetType: log.targetType,
          targetId: log.targetId,
          projectId,
          projectTitle: projectNames.get(projectId) || "Workspace",
          createdAt: log.createdAt
        });
      }
    }

    if (isAdmin) {
      const globalLogs = await ActivityLog.find({ targetType: { $in: ["user", "project"] } })
        .populate("actor", "name email role").sort({ createdAt: -1 }).limit(100).lean();
      const seen = new Set(activities.map((item) => item.id));
      for (const log of globalLogs) {
        const id = `log-${log._id}`;
        if (seen.has(id)) continue;
        push({
          id,
          type: log.action,
          action: String(log.action || "updated activity").replace(/[._]/g, " "),
          actor: log.actor ? { id: toId(log.actor), name: log.actor.name, email: log.actor.email, role: log.actor.role } : null,
          target: log.details?.title || log.details?.email || log.targetType,
          targetType: log.targetType,
          targetId: log.targetId,
          projectId: "",
          projectTitle: "Workspace",
          createdAt: log.createdAt
        });
      }
    }

    activities.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    const total = activities.length;
    const start = (page - 1) * limit;
    res.json({
      success: true,
      activities: activities.slice(start, start + limit),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getRecentActivity };
