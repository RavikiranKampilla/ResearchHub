const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
    {
        recipient: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        sender: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        project: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Project",
            default: null
        },
        // Reference to the related team invitation
        invitation: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Invitation",
            default: null
        },
        type: {
            type: String,
            enum: [
                "team_invitation",
                "task_assigned",
                "discussion",
                "reply",
                "deadline",
                "message",
                "general"
            ],
            default: "general"
        },
        title: {
            type: String,
            required: true
        },
        message: {
            type: String,
            required: true
        },
        link: {
            type: String,
            default: ""
        },
        isRead: {
            type: Boolean,
            default: false
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Notification", notificationSchema);
