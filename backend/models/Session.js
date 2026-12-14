
const mongoose = require("mongoose");

const sessionSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        // Security version captured when this session is created.
        tokenVersion: {
            type: Number,
            required: true,
            default: 0
        },

        // Hash of the currently valid refresh token.
        refreshTokenHash: {
            type: String,
            required: true,
            select: false
        },

        // Previously used hashes help detect refresh-token reuse.
        previousTokenHashes: {
            type: [String],
            default: [],
            select: false
        },

        // Refresh-token expiration.
        expiresAt: {
            type: Date,
            required: true
        },

        // Preserve the completed 2FA state during token refresh.
        twoFactorComplete: {
            type: Boolean,
            default: false
        },

        // Session revocation details.
        revokedAt: {
            type: Date,
            default: null
        },
        revokedReason: {
            type: String,
            default: ""
        },

        // Device and activity information.
        userAgent: {
            type: String,
            default: ""
        },
        ipAddress: {
            type: String,
            default: ""
        },
        deviceName: {
            type: String,
            default: "Unknown device"
        },
        lastUsedAt: {
            type: Date,
            default: Date.now
        }
    },
    {
        timestamps: true
    }
);

// Helps retrieve a user's active sessions efficiently.
sessionSchema.index({ user: 1, revokedAt: 1 });

// Helps identify the session holding a refresh-token hash.
sessionSchema.index({ refreshTokenHash: 1 }, { unique: true });

module.exports = mongoose.model("Session", sessionSchema);
