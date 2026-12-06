
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");

const {
    uploadDocument,
    getDocuments,
    getDocumentVersions,
    restoreDocumentVersion,
    downloadDocument,
    deleteDocument
} = require("../controllers/documentController");

router.use(protect);

// Upload document or a new version
router.post("/project/:projectId", upload.single("file"), uploadDocument);

// Get all project documents
router.get("/project/:projectId", getDocuments);

// Get version history
router.get("/:fileId/versions", getDocumentVersions);

// Restore an earlier version
router.post("/:fileId/restore", restoreDocumentVersion);

// Download a document version
router.get("/:fileId/download", downloadDocument);

// Delete a document version
router.delete("/:fileId", deleteDocument);

module.exports = router;
