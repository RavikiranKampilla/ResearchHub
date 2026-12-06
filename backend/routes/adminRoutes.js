const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");
const admin = require("../controllers/adminController");

router.use(protect, allowRoles("admin"));
router.get("/dashboard", admin.getDashboard);
router.get("/users", admin.getUsers);
router.put("/users/:userId/role", admin.updateUserRole);
router.patch("/users/:userId/status", admin.updateUserStatus);
router.get("/projects", admin.getProjects);
router.delete("/projects/:projectId", admin.deleteProject);
router.get("/teams", admin.getTeams);
router.get("/invitations", admin.getInvitations);
router.get("/documents", admin.getDocuments);
router.delete("/documents/:fileId", admin.deleteDocument);
router.get("/activities", admin.getActivities);
module.exports = router;
