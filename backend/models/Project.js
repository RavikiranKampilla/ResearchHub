const mongoose = require("mongoose");

const milestoneSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 150
        },
        description: {
            type: String,
            trim: true,
            default: "",
            maxlength: 2000
        },
        dueDate: {
            type: Date,
            default: null
        },
        status: {
            type: String,
            enum: ["planned", "inProgress", "completed", "blocked"],
            default: "planned"
        },
        order: {
            type: Number,
            default: 0
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        updatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        completedAt: {
            type: Date,
            default: null
        }
    },
    { timestamps: true }
);

const projectSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 150
        },
        description: {
            type: String,
            required: true,
            maxlength: 3000
        },
        researchDomain: {
            type: String,
            required: true,
            trim: true
        },
        problemStatement: {
            type: String,
            default: ""
        },
        objectives: [{
            type: String,
            trim: true
        }],
        topics: [{
            type: String,
            trim: true
        }],
        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        members: [{
            user: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User"
            },
            role: {
                type: String,
                enum: ["teamLeader", "researcher", "professor"],
                default: "researcher"
            },
            joinedAt: {
                type: Date,
                default: Date.now
            }
        }],
        status: {
            type: String,
            enum: ["planning", "active", "completed", "onHold"],
            default: "planning"
        },
        visibility: {
            type: String,
            enum: ["private", "public"],
            default: "private"
        },
        startDate: Date,
        deadline: Date,

        // Milestones are embedded so they are saved with the project.
        milestones: {
            type: [milestoneSchema],
            default: []
        }
    },
    {
        timestamps: true
    }
);

projectSchema.index({ owner: 1, createdAt: -1 });
projectSchema.index({ "members.user": 1 });

module.exports = mongoose.model("Project", projectSchema);
