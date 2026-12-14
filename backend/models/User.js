
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true, maxlength: 100 },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        password: { type: String, select: false },

        // OAuth provider IDs
        googleId: { type: String, sparse: true },
        githubId: { type: String, sparse: true },
        firebaseUid: { type: String, sparse: true },

        role: {
            type: String,
            enum: ["researcher", "teamLeader", "professor", "admin"],
            default: "researcher"
        },
        academicRole: { type: String, default: "" },
        profileImage: { type: String, default: "" },
        institution: { type: String, default: "" },
        department: { type: String, default: "" },
        location: { type: String, default: "" },
        bio: { type: String, default: "", maxlength: 2000 },
        researchInterests: [{ type: String, trim: true }],
        expertise: [{ type: String, trim: true }],

        qualifications: [
            { degree: String, institution: String, year: Number }
        ],

        publications: [{
            title: String,
            journal: String,
            year: Number,
            link: String,
            type: { type: String, default: "Journal Article" },
            doi: { type: String, default: "" },
            citations: { type: Number, default: 0, min: 0 }
        }],

        // Login OTP data
        loginOtpHash: { type: String, select: false },
        loginOtpExpiresAt: { type: Date, select: false },
        loginOtpAttempts: { type: Number, default: 0, select: false },
        loginOtpLastSentAt: { type: Date, select: false },
        loginOtpChallengeId: { type: String, select: false },
        twoFactorEnabled: { type: Boolean, default: false },
        twoFactorSetupOtpHash: { type: String, select: false },
        twoFactorSetupOtpExpiresAt: { type: Date, select: false },
        twoFactorSetupOtpAttempts: { type: Number, default: 0, select: false },
        twoFactorSetupOtpLastSentAt: { type: Date, select: false },
        twoFactorSetupChallengeId: { type: String, select: false },
        registrationOtpHash: { type: String, select: false },
        registrationOtpExpiresAt: { type: Date, select: false },
        registrationOtpAttempts: { type: Number, default: 0, select: false },
        registrationOtpLastSentAt: { type: Date, select: false },
        resetOtpHash: { type: String, select: false },
        resetOtpExpiresAt: { type: Date, select: false },
        resetOtpAttempts: { type: Number, default: 0, select: false },
        resetOtpLastSentAt: { type: Date, select: false },
        tokenVersion: { type: Number, default: 0, select: false },

        isEmailVerified: { type: Boolean, default: false },
        legalConsent: {
            termsAccepted: { type: Boolean, default: false },
            privacyAccepted: { type: Boolean, default: false },
            policyVersion: { type: String, default: "" },
            acceptedAt: { type: Date }
        },
        isActive: { type: Boolean, default: true }
    },
    { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
