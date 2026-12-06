
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
    getNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification
} = require("../controllers/notificationController");

router.use(protect);

// Get all notifications
router.get("/", getNotifications);

// Mark all notifications as read
router.put("/read-all", markAllAsRead);

// Mark one notification as read
router.put("/:notificationId/read", markAsRead);

// Delete one notification
router.delete("/:notificationId", deleteNotification);

module.exports = router;
