
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");
const upload = require("../middleware/datasetUploadMiddleware");

const {
    uploadDataset,
    getDatasets,
    downloadDataset,
    deleteDataset
} = require("../controllers/datasetController");

router.use(protect);

router.post("/project/:projectId", upload.single("file"), uploadDataset);
router.get("/project/:projectId", getDatasets);
router.get("/:datasetId/download", downloadDataset);
router.delete("/:datasetId", deleteDataset);

module.exports = router;
