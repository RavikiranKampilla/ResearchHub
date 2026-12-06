
const Reference = require("../models/Reference");
const Project = require("../models/Project");

// Check whether the user belongs to the project
const checkProjectAccess = async (projectId, userId) => {
  return Project.findOne({
    _id: projectId,
    $or: [
      { owner: userId },
      { "members.user": userId },
    ],
  });
};

// Add a reference
const createReference = async (req, res) => {
  try {
    const { projectId } = req.params;

    const project = await checkProjectAccess(projectId, req.user.id);

    if (!project) {
      return res.status(403).json({
        message: "You do not have access to this project",
      });
    }

    const reference = await Reference.create({
      ...req.body,
      project: projectId,
      addedBy: req.user.id,
    });

    res.status(201).json({
      message: "Reference added successfully",
      reference,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get all references for a project
const getReferences = async (req, res) => {
  try {
    const { projectId } = req.params;

    const project = await checkProjectAccess(projectId, req.user.id);

    if (!project) {
      return res.status(403).json({
        message: "You do not have access to this project",
      });
    }

    const references = await Reference.find({ project: projectId })
      .populate("addedBy", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: references.length,
      references,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update a reference
const updateReference = async (req, res) => {
  try {
    const reference = await Reference.findById(req.params.referenceId);

    if (!reference) {
      return res.status(404).json({
        message: "Reference not found",
      });
    }

    const project = await checkProjectAccess(
      reference.project,
      req.user.id
    );

    if (!project) {
      return res.status(403).json({
        message: "You do not have access to this project",
      });
    }

    if (
      reference.addedBy.toString() !== req.user.id &&
      project.owner.toString() !== req.user.id
    ) {
      return res.status(403).json({
        message: "You cannot edit this reference",
      });
    }

    const allowedFields = [
      "title",
      "authors",
      "publication",
      "publicationYear",
      "doi",
      "url",
      "referenceType",
      "notes",
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        reference[field] = req.body[field];
      }
    });

    await reference.save();

    res.status(200).json({
      message: "Reference updated successfully",
      reference,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Delete a reference
const deleteReference = async (req, res) => {
  try {
    const reference = await Reference.findById(req.params.referenceId);

    if (!reference) {
      return res.status(404).json({
        message: "Reference not found",
      });
    }

    const project = await checkProjectAccess(
      reference.project,
      req.user.id
    );

    if (!project) {
      return res.status(403).json({
        message: "You do not have access to this project",
      });
    }

    if (
      reference.addedBy.toString() !== req.user.id &&
      project.owner.toString() !== req.user.id
    ) {
      return res.status(403).json({
        message: "You cannot delete this reference",
      });
    }

    await reference.deleteOne();

    res.status(200).json({
      message: "Reference deleted successfully",
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createReference,
  getReferences,
  updateReference,
  deleteReference,
};
