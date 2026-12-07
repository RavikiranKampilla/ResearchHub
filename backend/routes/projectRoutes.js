const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
    createProject,
    getProjects,
    getProjectSummary,
    getProjectById,
    updateProject,
    deleteProject
} = require("../controllers/projectController");

const milestoneController = require("../controllers/milestoneController");

router.use(protect);

router.route("/")
    .post(createProject)
    .get(getProjects);
router.get("/summary", getProjectSummary);

// Milestone routes are nested under the existing /api/projects mount.
router.get("/:projectId/milestones", milestoneController.getMilestones);
router.post("/:projectId/milestones", milestoneController.createMilestone);
router.put("/:projectId/milestones/:milestoneId", milestoneController.updateMilestone);
router.delete("/:projectId/milestones/:milestoneId", milestoneController.deleteMilestone);

router.route("/:id")
    .get(getProjectById)
    .put(updateProject)
    .delete(deleteProject);

module.exports = router;
