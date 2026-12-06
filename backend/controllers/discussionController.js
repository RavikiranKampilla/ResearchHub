
const Discussion = require("../models/Discussion");
const Project = require("../models/Project");

// Get all discussions for a project, including replies
const getDiscussions = async (req, res) => {
  try {
    const { projectId } = req.params;

    const discussions = await Discussion.find({
      project: projectId,
      parentDiscussion: null,
    })
      .populate("author", "name email")
      .sort({ createdAt: -1 })
      .lean();

    // Fetch replies for each discussion
    for (const discussion of discussions) {
      discussion.replies = await Discussion.find({
        parentDiscussion: discussion._id,
      })
        .populate("author", "name email")
        .sort({ createdAt: 1 })
        .lean();
    }

    res.status(200).json({ discussions });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Create a discussion or reply
const createDiscussion = async (req, res) => {
  try {
    const { projectId } = req.params;
    const { message, parentDiscussion } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({
        message: "Please enter a message",
      });
    }

    const project = await Project.findById(projectId);

    if (!project) {
      return res.status(404).json({
        message: "Project not found",
      });
    }

    if (parentDiscussion) {
      const parent = await Discussion.findOne({
        _id: parentDiscussion,
        project: projectId,
      });

      if (!parent) {
        return res.status(404).json({
          message: "Discussion not found",
        });
      }
    }

    const discussion = await Discussion.create({
      project: projectId,
      author: req.user._id,
      message: message.trim(),
      parentDiscussion: parentDiscussion || null,
    });

    const populatedDiscussion = await Discussion.findById(discussion._id)
      .populate("author", "name email");

    res.status(201).json({
      message: "Discussion posted successfully",
      discussion: populatedDiscussion,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Delete your own discussion
const deleteDiscussion = async (req, res) => {
  try {
    const discussion = await Discussion.findById(req.params.discussionId);

    if (!discussion) {
      return res.status(404).json({
        message: "Discussion not found",
      });
    }

    if (discussion.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "You can only delete your own discussion",
      });
    }

    await Discussion.deleteMany({
      $or: [
        { _id: discussion._id },
        { parentDiscussion: discussion._id },
      ],
    });

    res.status(200).json({
      message: "Discussion deleted successfully",
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Like or unlike a discussion
const toggleLike = async (req, res) => {
  try {
    const discussion = await Discussion.findById(
      req.params.discussionId
    );

    if (!discussion) {
      return res.status(404).json({
        message: "Discussion not found",
      });
    }

    const userId = req.user._id;
    const alreadyLiked = discussion.likes.some(
      (id) => id.toString() === userId.toString()
    );

    if (alreadyLiked) {
      discussion.likes.pull(userId);
    } else {
      discussion.likes.push(userId);
    }

    await discussion.save();

    res.status(200).json({
      message: alreadyLiked ? "Like removed" : "Discussion liked",
      likes: discussion.likes.length,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getDiscussions,
  createDiscussion,
  deleteDiscussion,
  toggleLike,
};
