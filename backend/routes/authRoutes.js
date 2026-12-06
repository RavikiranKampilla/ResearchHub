
const express = require("express");
const router = express.Router();

const {
    registerUser,
    verifyRegistrationOtp,
    resendRegistrationOtp,
    loginUser,
    verifyLoginOtp,
    resendLoginOtp,
    firebaseLogin,
    forgotPassword,
    resetPassword,
    getMe,
    updateProfile,
    uploadProfileAvatar,
    getProfileAvatar,
    removeProfileAvatar,
    addPublication,
    deletePublication,
    changePassword
} = require("../controllers/authController");

const { protect } = require("../middleware/authMiddleware");
const profileImageUpload = require("../middleware/profileImageUpload");
const createAuthRateLimit = require("../middleware/authRateLimit");
const registrationLimiter = createAuthRateLimit({ limit: 5 });
const loginLimiter = createAuthRateLimit({ limit: 10 });
const otpLimiter = createAuthRateLimit({ limit: 10 });
const resetLimiter = createAuthRateLimit({ limit: 5 });

// Registration and email/password login
router.post("/register", registrationLimiter, registerUser);
router.post("/login", loginLimiter, loginUser);

// Email OTP verification
router.post("/register/verify-otp", otpLimiter, verifyRegistrationOtp);
router.post("/register/resend-otp", otpLimiter, resendRegistrationOtp);
router.post("/login/verify-otp", otpLimiter, verifyLoginOtp);
router.post("/login/resend-otp", otpLimiter, resendLoginOtp);
router.post("/forgot-password", resetLimiter, forgotPassword);
router.post("/reset-password", otpLimiter, resetPassword);

// Google and GitHub authentication through Firebase
router.post("/firebase", loginLimiter, firebaseLogin);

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

// Publication management
router.post("/profile/publications", protect, addPublication);
router.delete(
    "/profile/publications/:publicationId",
    protect,
    deletePublication
);

module.exports = router;
