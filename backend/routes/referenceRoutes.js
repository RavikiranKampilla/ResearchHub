const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
  createReference,
  getReferences,
  updateReference,
  deleteReference,
} = require("../controllers/referenceController");

router.post("/project/:projectId", protect, createReference);

router.get("/project/:projectId", protect, getReferences);

router.put("/:referenceId", protect, updateReference);

router.delete("/:referenceId", protect, deleteReference);

module.exports = router;