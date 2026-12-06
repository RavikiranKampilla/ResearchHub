const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
  getDiscussions,
  createDiscussion,
  deleteDiscussion,
  toggleLike,
} = require("../controllers/discussionController");

router.use(protect);

// Get discussions for a project
router.get("/project/:projectId", getDiscussions);

// Create a discussion or reply
router.post("/project/:projectId", createDiscussion);

// Delete a discussion
router.delete("/:discussionId", deleteDiscussion);

// Like or unlike a discussion
router.post("/:discussionId/like", toggleLike);

module.exports = router;