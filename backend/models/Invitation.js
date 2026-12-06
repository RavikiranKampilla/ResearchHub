const mongoose = require("mongoose");

const invitationSchema = new mongoose.Schema(
    {
        project: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Project",
            required: true
        },

        email: {
            type: String,
            required: true,
            lowercase: true,
            trim: true
        },

        invitedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        role: {
            type: String,
            enum: ["researcher", "teamLeader", "professor"],
            default: "researcher"
        },

        tokenHash: {
            type: String,
            required: true,
            select: false
        },

        status: {
            type: String,
            enum: ["pending", "accepted", "rejected", "expired", "cancelled"],
            default: "pending"
        },

        expiresAt: {
            type: Date,
            required: true
        }
    },
    {
        timestamps: true
    }
);

invitationSchema.index({ project: 1, email: 1, status: 1 });
invitationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("Invitation", invitationSchema);