const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const {
  getContacts,
  getConversation,
  sendMessage,
  getUnreadMessages,
  markAsRead,
} = require("../controllers/messageController");

router.use(protect);

router.get("/contacts", getContacts);
router.get("/unread", getUnreadMessages);
router.get("/conversations/:userId", getConversation);
router.post("/", sendMessage);
router.patch("/:messageId/read", markAsRead);

module.exports = router;
