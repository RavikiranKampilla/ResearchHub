
const express = require("express");
const router = express.Router();

const {
    getMe,
    updateProfile,
    uploadProfileAvatar,
    getProfileAvatar,
    removeProfileAvatar,
    addPublication,
    deletePublication,
    changePassword,
    deleteAccount,
    refreshSession,
    logout,
    getSessions,
    revokeSession,
    revokeOtherSessions
} = require("../controllers/authController");

const {
    registerUser,
    migrateLegacyPasswordLogin,
    firebaseLogin,
    verifyLoginOtp,
    resendLoginOtp,
    getTwoFactorStatus,
    beginTwoFactorSetup,
    confirmTwoFactorSetup,
    disableTwoFactor
} = require("../controllers/authFlowController");

const { protect } = require("../middleware/authMiddleware");
const profileImageUpload = require("../middleware/profileImageUpload");
const createAuthRateLimit = require("../middleware/authRateLimit");

const loginLimiter = createAuthRateLimit({ limit: 10 });
const otpLimiter = createAuthRateLimit({ limit: 10 });
const refreshLimiter = createAuthRateLimit({ limit: 30 });

// Registration and authentication
router.post("/register", createAuthRateLimit({ limit: 5 }), registerUser);
router.post("/migrate-legacy-login", loginLimiter, migrateLegacyPasswordLogin);
router.post("/login/verify-otp", otpLimiter, verifyLoginOtp);
router.post("/login/resend-otp", otpLimiter, resendLoginOtp);
router.post("/firebase", loginLimiter, firebaseLogin);

// Session lifecycle
router.post("/refresh", refreshLimiter, refreshSession);
router.post("/logout", logout);
router.get("/sessions", protect, getSessions);
router.delete("/sessions/:sessionId", protect, revokeSession);
router.post("/sessions/revoke-others", protect, revokeOtherSessions);

// Two-factor authentication
router.get("/security/2fa", protect, getTwoFactorStatus);
router.post("/security/2fa/setup", protect, otpLimiter, beginTwoFactorSetup);
router.post("/security/2fa/setup/verify", protect, otpLimiter, confirmTwoFactorSetup);
router.post("/security/2fa/disable", protect, otpLimiter, disableTwoFactor);

// Profile image routes
router.get("/profile/avatar/:fileId", getProfileAvatar);
router.post(
    "/profile/avatar",
    protect,
    profileImageUpload.single("avatar"),
    uploadProfileAvatar
);
router.delete("/profile/avatar", protect, removeProfileAvatar);

// Protected user routes
router.get("/me", protect, getMe);
router.put("/change-password", protect, changePassword);
router.put("/profile", protect, updateProfile);
router.delete("/account", protect, deleteAccount);

// Publication management
router.post("/profile/publications", protect, addPublication);
router.delete(
    "/profile/publications/:publicationId",
    protect,
    deletePublication
);

module.exports = router;
