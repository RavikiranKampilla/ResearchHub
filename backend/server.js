const express = require("express");
const cors = require("cors");
require("dotenv").config();

const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const projectRoutes = require("./routes/projectRoutes");
const teamRoutes = require("./routes/teamRoutes");
const taskRoutes = require("./routes/taskRoutes");
const documentRoutes = require("./routes/documentRoutes");
const datasetRoutes = require("./routes/datasetRoutes");
const aiRoutes = require("./routes/aiRoutes");
const discussionRoutes = require("./routes/discussionRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const referenceRoutes = require("./routes/referenceRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");
const messageRoutes = require("./routes/messageRoutes");
const adminRoutes = require("./routes/adminRoutes");
const contributionRoutes = require("./routes/contributionRoutes");
const activityRoutes = require("./routes/activityRoutes");

const app = express();

if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
}

// Configure allowed frontend origins.
const configuredOrigins = (process.env.CLIENT_URL || "")
    .split(",")
    .map(origin => origin.trim().replace(/\/$/, ""))
    .filter(Boolean);

const allowedOrigins = new Set(configuredOrigins);

if (process.env.NODE_ENV !== "production") {
    allowedOrigins.add("http://localhost:5173");
    allowedOrigins.add("http://127.0.0.1:5173");
}

app.use(cors({
    origin(origin, callback) {
        // Allow requests without an Origin header, such as server-to-server calls.
        if (!origin) {
            return callback(null, true);
        }

        if (allowedOrigins.has(origin.replace(/\/$/, ""))) {
            return callback(null, true);
        }

        return callback(null, false);
    },
    credentials: true
}));

app.use(express.json({ limit: "1mb" }));

// Parse cookies without an additional dependency.
app.use((req, res, next) => {
    req.cookies = {};

    const cookieHeader = req.headers.cookie;

    if (cookieHeader) {
        cookieHeader.split(";").forEach(cookie => {
            const separatorIndex = cookie.indexOf("=");

            if (separatorIndex === -1) return;

            const name = cookie.slice(0, separatorIndex).trim();
            const value = cookie.slice(separatorIndex + 1).trim();

            try {
                req.cookies[name] = decodeURIComponent(value);
            } catch {
                req.cookies[name] = value;
            }
        });
    }

    next();
});

// API health route.
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Research Collaboration Tool API is running"
    });
});

// Application routes.
app.use("/api/auth", authRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/references", referenceRoutes);
app.use("/api/teams", teamRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/documents", documentRoutes);
app.use("/api/datasets", datasetRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/discussions", discussionRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/contributions", contributionRoutes);
app.use("/api/activity", activityRoutes);

// Handle unknown routes.
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "API route not found"
    });
});

// Global error handler.
app.use((err, req, res, next) => {
    console.error("Server error:", err.message);

    res.status(err.status || 500).json({
        success: false,
        message: err.message || "Internal server error"
    });
});

// Start server after database connection.
const startServer = async () => {
    try {
        await connectDB();

        const PORT = process.env.PORT || 5000;

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();