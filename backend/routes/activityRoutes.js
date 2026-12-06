const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const { getRecentActivity } = require("../controllers/activityController");

router.use(protect);
router.get("/", getRecentActivity);

module.exports = router;
