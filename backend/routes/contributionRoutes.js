const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const { getProjectContributions } = require("../controllers/contributionController");

router.use(protect);
router.get("/project/:projectId", getProjectContributions);

module.exports = router;
