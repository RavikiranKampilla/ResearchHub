
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
    createTask,
    getProjectTasks,
    getAccessibleTasks,
    getTaskById,
    updateTask,
    deleteTask,
    addTaskComment
} = require("../controllers/taskController");

router.use(protect);

router.get("/", getAccessibleTasks);

// Project tasks
router.post("/project/:projectId", createTask);
router.get("/project/:projectId", getProjectTasks);

// Individual tasks
router.get("/:taskId", getTaskById);
router.put("/:taskId", updateTask);
router.delete("/:taskId", deleteTask);

// Task comments
router.post("/:taskId/comments", addTaskComment);

module.exports = router;
