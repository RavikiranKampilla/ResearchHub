
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
  chatWithAI,
  analyzePaper,
} = require("../controllers/aiController");

router.post("/chat", protect, chatWithAI);

router.post("/analyze/:fileId", protect, analyzePaper);

module.exports = router;
