const User = require("../models/User");
const bcrypt = require("bcryptjs");
const generateToken = require("../utils/generateToken");
const Session = require("../models/Session");
const {
    createAccessToken,
    getCookieOptions,
    clearRefreshCookie,
    REFRESH_COOKIE_NAME,
    REFRESH_TOKEN_DAYS
} = require("../utils/sessionManager");
const mongoose = require("mongoose");
const crypto = require("crypto");
const { Readable } = require("stream");
const { pipeline } = require("stream/promises");
const { getGridFS } = require("../config/gridfs");
const { getAuth } = require("firebase-admin/auth");
require("../config/firebaseAdmin");
const Project = require("../models/Project");
const Task = require("../models/Task");
const Discussion = require("../models/Discussion");
const Message = require("../models/Message");
const Notification = require("../models/Notification");
const Invitation = require("../models/Invitation");
const ActivityLog = require("../models/ActivityLog");

// Email OTP helpers
const OTP_EXPIRY_MS = 5 * 60 * 1000;
const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const emailSettingsAvailable = () => false;

const hashOtp = (otp) => {
    if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is required to secure verification codes.");
    return crypto.createHmac("sha256", process.env.JWT_SECRET).update(otp).digest("hex");
};

const matchesOtp = (otp, storedHash) => {
    if (!storedHash) return false;
    const expected = Buffer.from(storedHash, "hex");
    const actual = Buffer.from(hashOtp(otp), "hex");
    return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
};

const clearOtp = (user, purpose) => {
    user[`${purpose}OtpHash`] = undefined;
    user[`${purpose}OtpExpiresAt`] = undefined;
    user[`${purpose}OtpAttempts`] = 0;
    user[`${purpose}OtpLastSentAt`] = undefined;
};

const escapeHtml = (value) => String(value || "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
})[character]);

const sendOtpEmail = async (user, otp, purpose) => {
    throw new Error("Legacy email-code authentication has been removed.");
};

const issueOtp = async (user, purpose) => {
    const otp = crypto.randomInt(100000, 1000000).toString();
    user[`${purpose}OtpHash`] = hashOtp(otp);
    user[`${purpose}OtpExpiresAt`] = new Date(Date.now() + OTP_EXPIRY_MS);
    user[`${purpose}OtpAttempts`] = 0;
    user[`${purpose}OtpLastSentAt`] = new Date();
    await user.save();
    try {
        await sendOtpEmail(user, otp, purpose);
    } catch (error) {
        clearOtp(user, purpose);
        await user.save();
        throw error;
    }
};

const serializeAuthUser = (user) => ({
    id: user._id,
    name: user.name,
    email: user.email,
    institution: user.institution || "",
    role: user.role
});

const registerUser = async (req, res) => {
    try {
        const { name, email, password, institution, role } = req.body;

        if (![name, email, password, institution].every(value => typeof value === "string" && value.trim())) {
            return res.status(400).json({ message: "Please fill in all required fields." });
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            return res.status(400).json({ message: "Enter a valid email address." });
        }
        if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
            return res.status(400).json({ message: "Password must be between 8 and 72 bytes." });
        }
        if (!emailSettingsAvailable()) {
            return res.status(503).json({ message: "Email-code authentication is no longer available." });
        }
        if (name.trim().length > 100 || institution.trim().length > 200) {
            return res.status(400).json({ message: "Name or institution is too long." });
        }

        const roleMap = { researcher: "researcher", "team leader": "teamLeader", teamleader: "teamLeader", professor: "professor" };
        const normalizedRole = roleMap[String(role || "").trim().toLowerCase()];
        if (!normalizedRole) return res.status(400).json({ message: "Please select a valid registration role." });

        const normalizedEmail = String(email).toLowerCase().trim();
        const existingUser = await User.findOne({ email: normalizedEmail }).select("+registrationOtpLastSentAt");
        if (existingUser?.isEmailVerified) return res.status(409).json({ message: "Email is already registered." });
        if (existingUser?.registrationOtpLastSentAt && Date.now() - existingUser.registrationOtpLastSentAt.getTime() < OTP_RESEND_COOLDOWN_MS) {
            return res.status(429).json({ message: "Please wait before requesting another verification code." });
        }

        const user = existingUser || new User({
            name: name.trim(),
            email: normalizedEmail,
            password: await bcrypt.hash(password, 12),
            institution: institution.trim(),
            role: normalizedRole,
            isEmailVerified: false
        });
        try {
            await issueOtp(user, "registration");
        } catch (error) {
            if (!existingUser) await User.deleteOne({ _id: user._id });
            throw error;
        }
        return res.status(202).json({ requiresOtp: true, email: normalizedEmail, message: "A verification code has been sent to your email address." });
    } catch (error) {
        if (error.code === 11000) return res.status(409).json({ message: "Email is already registered." });
        console.error("Registration failed:", error.code || error.name);
        return res.status(error.code === "EMAIL_NOT_CONFIGURED" ? 503 : 500).json({
            message: error.code === "EMAIL_NOT_CONFIGURED"
                ? "Email-code authentication is no longer available."
                : "Unable to start registration. Please try again."
        });
    }
};

const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ message: "Email and password are required" });
        }

        const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select("+password +loginOtpLastSentAt");
        if (!user || !user.password) {
            return res.status(401).json({ message: "Invalid email or password" });
        }
        if (!user.isActive) {
            return res.status(403).json({ message: "Your account is inactive" });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ message: "Invalid email or password" });
        }

        if (user.loginOtpLastSentAt && Date.now() - user.loginOtpLastSentAt.getTime() < OTP_RESEND_COOLDOWN_MS) {
            return res.status(429).json({ message: "Please wait before requesting another verification code." });
        }
        await issueOtp(user, "login");
        return res.json({
            requiresOtp: true,
            email: user.email,
            message: "A verification code has been sent to your email address."
        });
    } catch (error) {
        console.error("Login OTP failed:", error.code || error.name);
        return res.status(error.code === "EMAIL_NOT_CONFIGURED" ? 503 : 500).json({
            message: error.code === "EMAIL_NOT_CONFIGURED"
                ? "Email-code authentication is no longer available."
                : "Unable to send the login verification code."
        });
    }
};

// Verify the email OTP and only then issue the normal JWT.
const verifyLoginOtp = async (req, res) => {
    try {
        const email = String(req.body.email || "").toLowerCase().trim();
        const otp = String(req.body.otp || "").trim();
        if (!email || !/^\d{6}$/.test(otp)) {
            return res.status(400).json({ message: "A valid email and 6-digit code are required." });
        }

        const user = await User.findOne({ email }).select("+loginOtpHash +loginOtpExpiresAt +loginOtpAttempts +tokenVersion");
        if (!user || !user.isActive || !user.loginOtpHash) {
            return res.status(400).json({ message: "Your verification code is invalid or has expired. Please sign in again." });
        }
        if (!user.loginOtpExpiresAt || user.loginOtpExpiresAt.getTime() < Date.now()) {
            user.loginOtpHash = undefined;
            user.loginOtpExpiresAt = undefined;
            user.loginOtpAttempts = 0;
            await user.save();
            return res.status(400).json({ message: "Your verification code has expired. Please sign in again." });
        }
        if ((user.loginOtpAttempts || 0) >= OTP_MAX_ATTEMPTS) {
            return res.status(429).json({ message: "Too many incorrect attempts. Request a new verification code." });
        }

        if (!matchesOtp(otp, user.loginOtpHash)) {
            user.loginOtpAttempts = (user.loginOtpAttempts || 0) + 1;
            await user.save();
            return res.status(400).json({ message: "Incorrect verification code." });
        }

        clearOtp(user, "login");
        user.isEmailVerified = true;
        await user.save();

        return res.json({
            message: "Login successful",
            token: generateToken(user._id, user.tokenVersion),
            user: serializeAuthUser(user)
        });
    } catch (error) {
        console.error("Verify login OTP failed:", error.code || error.name);
        return res.status(500).json({ message: "Unable to verify login code." });
    }
};

// Resend a login OTP with a server-enforced cooldown.
const resendLoginOtp = async (req, res) => {
    try {
        const email = String(req.body.email || "").toLowerCase().trim();
        if (!email) return res.status(400).json({ message: "Email is required." });

        const user = await User.findOne({ email }).select("+loginOtpHash +loginOtpExpiresAt +loginOtpLastSentAt");
        if (!user || !user.isActive) {
            return res.status(404).json({ message: "Login verification could not be continued. Please sign in again." });
        }
        if (!user.loginOtpHash || !user.loginOtpExpiresAt || user.loginOtpExpiresAt.getTime() < Date.now()) {
            return res.status(404).json({ message: "Login verification could not be continued. Please sign in again." });
        }

        if (user.loginOtpLastSentAt && Date.now() - user.loginOtpLastSentAt.getTime() < OTP_RESEND_COOLDOWN_MS) {
            return res.status(429).json({ message: "Please wait before requesting another code." });
        }

        await issueOtp(user, "login");
        return res.json({ message: "A new verification code has been sent." });
    } catch (error) {
        console.error("Resend login OTP failed:", error.code || error.name);
        return res.status(error.code === "EMAIL_NOT_CONFIGURED" ? 503 : 500).json({
            message: error.code === "EMAIL_NOT_CONFIGURED"
                ? "Email-code authentication is no longer available."
                : "Unable to resend the verification code."
        });
    }
};

const verifyRegistrationOtp = async (req, res) => {
    try {
        const email = String(req.body.email || "").toLowerCase().trim();
        const otp = String(req.body.otp || "").trim();
        if (!email || !/^\d{6}$/.test(otp)) {
            return res.status(400).json({ message: "A valid email and 6-digit code are required." });
        }

        const user = await User.findOne({ email }).select(
            "+registrationOtpHash +registrationOtpExpiresAt +registrationOtpAttempts +tokenVersion"
        );
        if (!user || user.isEmailVerified || !user.registrationOtpHash) {
            return res.status(400).json({ message: "Your verification code is invalid or has expired." });
        }
        if (!user.registrationOtpExpiresAt || user.registrationOtpExpiresAt.getTime() < Date.now()) {
            clearOtp(user, "registration");
            await user.save();
            return res.status(400).json({ message: "Your verification code has expired. Request a new one." });
        }
        if ((user.registrationOtpAttempts || 0) >= OTP_MAX_ATTEMPTS) {
            return res.status(429).json({ message: "Too many incorrect attempts. Request a new verification code." });
        }
        if (!matchesOtp(otp, user.registrationOtpHash)) {
            user.registrationOtpAttempts = (user.registrationOtpAttempts || 0) + 1;
            await user.save();
            return res.status(400).json({ message: "Incorrect verification code." });
        }

        clearOtp(user, "registration");
        user.isEmailVerified = true;
        await user.save();
        return res.json({
            message: "Email verified. Your account is ready.",
            token: generateToken(user._id, user.tokenVersion),
            user: serializeAuthUser(user)
        });
    } catch (error) {
        console.error("Verify registration code failed:", error.code || error.name);
        return res.status(500).json({ message: "Unable to verify your email address." });
    }
};

const resendRegistrationOtp = async (req, res) => {
    try {
        const email = String(req.body.email || "").toLowerCase().trim();
        if (!email) return res.status(400).json({ message: "Email is required." });
        const user = await User.findOne({ email, isEmailVerified: false }).select("+registrationOtpLastSentAt");
        if (!user) return res.status(404).json({ message: "Registration verification could not be continued. Please register again." });
        if (user.registrationOtpLastSentAt && Date.now() - user.registrationOtpLastSentAt.getTime() < OTP_RESEND_COOLDOWN_MS) {
            return res.status(429).json({ message: "Please wait before requesting another verification code." });
        }
        await issueOtp(user, "registration");
        return res.json({ message: "A new verification code has been sent." });
    } catch (error) {
        console.error("Resend registration code failed:", error.code || error.name);
        return res.status(error.code === "EMAIL_NOT_CONFIGURED" ? 503 : 500).json({
            message: error.code === "EMAIL_NOT_CONFIGURED"
                ? "Email-code authentication is no longer available."
                : "Unable to resend the verification code."
        });
    }
};

const forgotPassword = async (req, res) => {
    try {
        const email = String(req.body.email || "").toLowerCase().trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).json({ message: "Enter a valid email address." });
        }
        if (!emailSettingsAvailable()) {
            return res.status(503).json({ message: "Email-code authentication is no longer available." });
        }

        const response = { message: "If an active account uses that email, a password reset code will be sent." };
        const user = await User.findOne({ email, isActive: true }).select("+resetOtpLastSentAt");
        if (!user) return res.status(202).json(response);
        if (user.resetOtpLastSentAt && Date.now() - user.resetOtpLastSentAt.getTime() < OTP_RESEND_COOLDOWN_MS) {
            return res.status(202).json(response);
        }
        try {
            await issueOtp(user, "reset");
        } catch (error) {
            console.error("Password reset email failed:", error.code || error.name);
        }
        return res.status(202).json(response);
    } catch (error) {
        console.error("Password reset request failed:", error.code || error.name);
        return res.status(500).json({ message: "Unable to process the password reset request." });
    }
};

const resetPassword = async (req, res) => {
    try {
        const email = String(req.body.email || "").toLowerCase().trim();
        const otp = String(req.body.otp || "").trim();
        const password = req.body.password;
        if (!email || !/^\d{6}$/.test(otp) || typeof password !== "string") {
            return res.status(400).json({ message: "Email, 6-digit code, and new password are required." });
        }
        if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
            return res.status(400).json({ message: "Password must be between 8 and 72 bytes." });
        }

        const user = await User.findOne({ email, isActive: true }).select(
            "+resetOtpHash +resetOtpExpiresAt +resetOtpAttempts +password +tokenVersion"
        );
        if (!user || !user.resetOtpHash || !user.resetOtpExpiresAt) {
            return res.status(400).json({ message: "The reset code is invalid or has expired." });
        }
        if (user.resetOtpExpiresAt.getTime() < Date.now()) {
            clearOtp(user, "reset");
            await user.save();
            return res.status(400).json({ message: "The reset code has expired. Request a new one." });
        }
        if ((user.resetOtpAttempts || 0) >= OTP_MAX_ATTEMPTS) {
            return res.status(429).json({ message: "Too many incorrect attempts. Request a new reset code." });
        }
        if (!matchesOtp(otp, user.resetOtpHash)) {
            user.resetOtpAttempts = (user.resetOtpAttempts || 0) + 1;
            await user.save();
            return res.status(400).json({ message: "The reset code is incorrect." });
        }

        user.password = await bcrypt.hash(password, 12);
        user.tokenVersion = (user.tokenVersion || 0) + 1;
        clearOtp(user, "reset");
        clearOtp(user, "login");
        await user.save();
        return res.json({ message: "Password reset successfully. Please sign in with your new password." });
    } catch (error) {
        console.error("Password reset failed:", error.code || error.name);
        return res.status(500).json({ message: "Unable to reset the password." });
    }
};


// Verify GitHub OAuth access token against GitHub itself. The returned GitHub
// account ID must match the identity embedded in the verified Firebase token.
const verifyGitHubIdentity = async (accessToken, decodedToken) => {
    if (!accessToken || typeof accessToken !== "string") {
        throw new Error("GitHub access token is required.");
    }

    const headers = {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "ResearchHub"
    };

    const userResponse = await fetch("https://api.github.com/user", { headers });
    if (!userResponse.ok) {
        throw new Error("Unable to verify the GitHub account.");
    }
    const githubUser = await userResponse.json();

    const emailResponse = await fetch("https://api.github.com/user/emails", { headers });
    if (!emailResponse.ok) {
        throw new Error("Unable to verify the GitHub email address.");
    }
    const githubEmails = await emailResponse.json();
    const verifiedPrimaryEmail = Array.isArray(githubEmails)
        ? githubEmails.find(item => item.primary === true && item.verified === true)
        : null;

    const firebaseGithubIds = decodedToken.firebase?.identities?.["github.com"] || [];
    const githubIdMatches = firebaseGithubIds.some(id => String(id) === String(githubUser.id));

    if (!githubIdMatches || !verifiedPrimaryEmail?.email) {
        throw new Error("The GitHub account or its primary email could not be verified.");
    }

    return {
        id: String(githubUser.id),
        email: String(verifiedPrimaryEmail.email).toLowerCase().trim(),
        name: String(githubUser.name || githubUser.login || "Researcher").trim()
    };
};

const firebaseLogin = async (req, res) => {
    try {
        const { idToken, githubAccessToken, role } = req.body;
        if (!idToken || typeof idToken !== "string") {
            return res.status(400).json({ message: "Firebase ID token is required." });
        }

        const decoded = await getAuth().verifyIdToken(idToken, true);
        const provider = decoded.firebase?.sign_in_provider;
        let email;
        let displayName = String(decoded.name || "Researcher").trim().slice(0, 100);
        let providerId;
        let providerField;

        if (provider === "google.com") {
            email = String(decoded.email || "").toLowerCase().trim();
            if (!email || decoded.email_verified !== true) {
                return res.status(401).json({ message: "Please use a Google account with a verified email address." });
            }
            providerId = decoded.firebase?.identities?.["google.com"]?.[0];
            providerField = "googleId";
            if (!providerId) return res.status(401).json({ message: "Google identity could not be verified." });
        } else if (provider === "github.com") {
            const githubIdentity = await verifyGitHubIdentity(githubAccessToken, decoded);
            email = githubIdentity.email;
            displayName = githubIdentity.name.slice(0, 100);
            providerId = githubIdentity.id;
            providerField = "githubId";
            const firebaseEmail = String(decoded.email || "").toLowerCase().trim();
            if (firebaseEmail && firebaseEmail !== email) {
                return res.status(401).json({ message: "The verified GitHub email does not match the Firebase account." });
            }
        } else {
            return res.status(401).json({ message: "Please sign in using Google or GitHub." });
        }

        const providerMatch = await User.findOne({ [providerField]: String(providerId) }).select("+tokenVersion");
        let user = providerMatch || await User.findOne({ email }).select("+tokenVersion");
        if (user && !user.isActive) {
            return res.status(403).json({ message: "Your account is inactive." });
        }

        if (!user) {
            const roleMap = {
                researcher: "researcher",
                "team leader": "teamLeader",
                teamleader: "teamLeader",
                professor: "professor"
            };
            const normalizedRole = roleMap[String(role || "").trim().toLowerCase()];
            if (!normalizedRole && !role) {
                return res.status(200).json({
                    requiresRoleSelection: true,
                    email,
                    provider: provider === "google.com" ? "google" : "github"
                });
            }
            if (!normalizedRole) {
                return res.status(400).json({ message: "Please select a valid registration role." });
            }
            user = await User.create({
                name: displayName || email.split("@")[0],
                email,
                role: normalizedRole,
                isEmailVerified: true,
                [providerField]: String(providerId)
            });
        } else {
            if (user[providerField] && String(user[providerField]) !== String(providerId)) {
                return res.status(409).json({ message: "This email is already linked to a different social account." });
            }
            if (!user[providerField]) {
                const linkedAccount = await User.findOne({ [providerField]: String(providerId) });
                if (linkedAccount && String(linkedAccount._id) !== String(user._id)) {
                    return res.status(409).json({ message: "This social account is already linked to another user." });
                }
                user[providerField] = String(providerId);
                user.isEmailVerified = true;
                await user.save();
            }
        }

        return res.status(200).json({
            message: "Social sign-in successful.",
            token: generateToken(user._id, user.tokenVersion || 0),
            user: serializeAuthUser(user)
        });
    } catch (error) {
        console.error("Firebase sign-in failed:", error.code || error.name);
        const credentialUnavailable = ["app/invalid-credential", "auth/invalid-credential", "app/no-app"]
            .includes(error.code);
        return res.status(credentialUnavailable ? 503 : 401).json({
            message: credentialUnavailable
                ? "Firebase Admin credentials are not configured on the backend."
                : "Google/GitHub sign-in failed. Please try again."
        });
    }
};

// Return profile fields in the shape expected by the frontend.
const getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ message: "User not found" });

        const profileImage = user.profileImage
            ? `${req.protocol}://${req.get("host")}/api/auth/profile/avatar/${user.profileImage}`
            : "";

        return res.json({
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                academicRole: user.academicRole || user.role,
                institution: user.institution || "",
                department: user.department || "",
                location: user.location || "",
                bio: user.bio || "",
                education: (user.qualifications || []).map(q =>
                    [q.degree, q.institution, q.year].filter(Boolean).join(" · ")
                ).join("\n"),
                qualifications: user.qualifications || [],
                researchInterests: user.researchInterests || [],
                expertise: user.expertise || [],
                profileImage,
                avatarUrl: profileImage,
                publications: (user.publications || []).map(p => ({
                    id: p._id,
                    title: p.title || "",
                    journal: p.journal || "",
                    year: p.year || 0,
                    type: p.type || "Journal Article",
                    doi: p.doi || "",
                    citations: p.citations || 0,
                    link: p.link || ""
                })),
                createdAt: user.createdAt,
                updatedAt: user.updatedAt
            }
        });
    } catch (error) {
        console.error("Get profile error:", error.message);
        return res.status(500).json({ message: "Unable to fetch profile" });
    }
};

// Update editable profile fields. Email and account role are intentionally not editable here.
const updateProfile = async (req, res) => {
    try {
        const allowed = ["name", "institution", "department", "academicRole", "bio", "location", "researchInterests", "expertise"];
        const updates = {};

        for (const field of allowed) {
            if (req.body[field] !== undefined) updates[field] = req.body[field];
        }

        // The profile form exposes education as one text field, while the User
        // schema stores qualifications as structured subdocuments.
        if (req.body.education !== undefined) {
            const degree = String(req.body.education || "").trim();
            updates.qualifications = degree
                ? [{ degree, institution: String(req.body.institution || "").trim() }]
                : [];
        }

        if (updates.name !== undefined && (!String(updates.name).trim() || String(updates.name).length > 100)) {
            return res.status(400).json({ message: "Name is required and must be 100 characters or fewer." });
        }

        for (const field of ["researchInterests", "expertise"]) {
            if (updates[field] !== undefined && (!Array.isArray(updates[field]) || !updates[field].every(v => typeof v === "string"))) {
                return res.status(400).json({ message: `${field} must be an array of strings.` });
            }
        }

        const user = await User.findByIdAndUpdate(
            req.user.id,
            { $set: updates },
            { new: true, runValidators: true }
        );

        if (!user) return res.status(404).json({ message: "User not found" });
        return res.json({ message: "Profile updated successfully", user });
    } catch (error) {
        console.error("Update profile error:", error.message);
        return res.status(500).json({ message: "Unable to update profile" });
    }
};

// Upload profile image into the existing GridFS bucket.
const uploadProfileAvatar = async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ message: "Please select an image." });

        const bucket = getGridFS();
        const uploadStream = bucket.openUploadStream(
            `profile-${req.user.id}-${Date.now()}-${req.file.originalname}`,
            {
                contentType: req.file.mimetype,
                metadata: { fileType: "profileAvatar", userId: new mongoose.Types.ObjectId(req.user.id) }
            }
        );

        await pipeline(Readable.from(req.file.buffer), uploadStream);

        const oldUser = await User.findById(req.user.id);
        if (!oldUser) {
            await bucket.delete(uploadStream.id).catch(() => {});
            return res.status(404).json({ message: "User not found" });
        }

        const oldImageId = oldUser.profileImage;
        oldUser.profileImage = uploadStream.id.toString();
        await oldUser.save();

        if (oldImageId && mongoose.Types.ObjectId.isValid(oldImageId)) {
            await bucket.delete(new mongoose.Types.ObjectId(oldImageId)).catch(() => {});
        }

        const avatarUrl = `${req.protocol}://${req.get("host")}/api/auth/profile/avatar/${uploadStream.id}`;
        return res.status(201).json({
            message: "Profile picture updated successfully",
            user: { id: oldUser._id, name: oldUser.name, email: oldUser.email, role: oldUser.role, profileImage: oldUser.profileImage, avatarUrl }
        });
    } catch (error) {
        console.error("Profile avatar upload error:", error.message);
        return res.status(500).json({ message: "Unable to upload profile picture" });
    }
};

// Public image URL contains an unguessable GridFS ObjectId; profile API itself remains protected.
const getProfileAvatar = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.fileId)) {
            return res.status(400).json({ message: "Invalid image ID." });
        }
        const bucket = getGridFS();
        const id = new mongoose.Types.ObjectId(req.params.fileId);
        const file = (await bucket.find({ _id: id }).toArray())[0];

        if (!file || file.metadata?.fileType !== "profileAvatar") {
            return res.status(404).json({ message: "Profile image not found." });
        }

        res.set("Content-Type", file.contentType || "application/octet-stream");
        res.set("Cache-Control", "public, max-age=3600");
        return bucket.openDownloadStream(id).on("error", () => {
            if (!res.headersSent) res.status(404).end();
        }).pipe(res);
    } catch (error) {
        console.error("Get profile avatar error:", error.message);
        return res.status(500).json({ message: "Unable to load profile picture." });
    }
};

// Add a publication. Mongoose creates a stable subdocument _id.
const addPublication = async (req, res) => {
    try {
        const {
            title,
            journal = "",
            year,
            link = "",
            type = "Journal Article",
            doi = "",
            citations = 0
        } = req.body;
        if (!title || !String(title).trim()) {
            return res.status(400).json({ message: "Publication title is required." });
        }

        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ message: "User not found" });

        user.publications.push({
            title: String(title).trim(),
            journal: String(journal),
            year: year ? Number(year) : undefined,
            link: String(link),
            type: String(type),
            doi: String(doi),
            citations: Math.max(0, Number(citations) || 0)
        });
        await user.save();

        return res.status(201).json({
            message: "Publication added successfully",
            user,
            publication: user.publications[user.publications.length - 1]
        });
    } catch (error) {
        console.error("Add publication error:", error.message);
        return res.status(500).json({ message: "Unable to add publication" });
    }
};

// Delete only a publication owned by the authenticated user.
const deletePublication = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ message: "User not found" });

        const publication = user.publications.id(req.params.publicationId);
        if (!publication) return res.status(404).json({ message: "Publication not found" });

        publication.deleteOne();
        await user.save();

        return res.json({ message: "Publication deleted successfully", user });
    } catch (error) {
        console.error("Delete publication error:", error.message);
        return res.status(500).json({ message: "Unable to delete publication" });
    }
};

// Remove the authenticated user's profile image from GridFS and clear the user field.
const removeProfileAvatar = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ message: "User not found" });

        const oldImageId = user.profileImage;
        user.profileImage = "";
        await user.save();

        if (oldImageId && mongoose.Types.ObjectId.isValid(oldImageId)) {
            const bucket = getGridFS();
            await bucket.delete(new mongoose.Types.ObjectId(oldImageId)).catch(error => {
                // The user record is already cleared; a missing GridFS file is harmless.
                console.warn("Unable to delete old profile image from GridFS:", error.message);
            });
        }

        return res.json({
            message: "Profile picture removed successfully",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                institution: user.institution || "",
                department: user.department || "",
                location: user.location || "",
                bio: user.bio || "",
                qualifications: user.qualifications || [],
                researchInterests: user.researchInterests || [],
                expertise: user.expertise || [],
                profileImage: "",
                avatarUrl: "",
                publications: (user.publications || []).map(p => ({
                    id: p._id,
                    title: p.title || "",
                    journal: p.journal || "",
                    year: p.year || 0,
                    link: p.link || "",
                    citations: 0
                }))
            }
        });
    } catch (error) {
        console.error("Remove profile avatar error:", error.message);
        return res.status(500).json({ message: "Unable to remove profile picture" });
    }
};

const deleteAccount = async (req, res) => {
    try {
        const { idToken, password } = req.body;
        if (typeof idToken !== "string" || !idToken) {
            return res.status(400).json({ message: "Recent account re-authentication is required." });
        }

        const user = await User.findById(req.user.id).select("+password +firebaseUid");
        if (!user) return res.status(404).json({ message: "User not found." });

        let decoded;
        try {
            decoded = await getAuth().verifyIdToken(idToken, true);
        } catch {
            return res.status(401).json({ message: "Please re-authenticate before deleting your account." });
        }

        const authTime = Number(decoded.auth_time) * 1000;
        if (!Number.isFinite(authTime) || Date.now() - authTime > 5 * 60 * 1000) {
            return res.status(401).json({ message: "Please re-authenticate again before deleting your account." });
        }
        if (!user.firebaseUid || decoded.uid !== user.firebaseUid) {
            return res.status(401).json({ message: "The authenticated account does not match this user." });
        }

        if (decoded.firebase?.sign_in_provider === "password") {
            if (!password || !user.password || !(await bcrypt.compare(password, user.password))) {
                return res.status(401).json({ message: "Your current password is incorrect." });
            }
        }

        const ownedSharedProjects = await Project.find({
            owner: user._id,
            "members.0": { $exists: true }
        }).select("_id");
        if (ownedSharedProjects.length > 0) {
            return res.status(409).json({
                message: "Transfer ownership of your shared projects or remove other members before deleting your account."
            });
        }

        const ownedProjects = await Project.find({ owner: user._id }).select("_id");
        const ownedProjectIds = ownedProjects.map((project) => project._id);

        await Project.updateMany(
            { "members.user": user._id },
            { $pull: { members: { user: user._id } } }
        );
        await Project.deleteMany({ owner: user._id });

        await Task.deleteMany({
            $or: [
                { project: { $in: ownedProjectIds } },
                { createdBy: user._id }
            ]
        });
        await Task.updateMany(
            { $or: [{ assignedTo: user._id }, { "comments.author": user._id }] },
            {
                $pull: {
                    assignedTo: user._id,
                    comments: { author: user._id }
                }
            }
        );
        await Discussion.deleteMany({
            $or: [
                { project: { $in: ownedProjectIds } },
                { author: user._id }
            ]
        });
        await Message.deleteMany({ $or: [{ sender: user._id }, { receiver: user._id }] });
        await Notification.deleteMany({ $or: [{ recipient: user._id }, { sender: user._id }] });
        await Invitation.deleteMany({ $or: [{ invitedBy: user._id }, { email: user.email }] });
        await ActivityLog.deleteMany({ actor: user._id });

        const bucket = getGridFS();
        if (ownedProjectIds.length > 0) {
            const ownedFiles = await bucket.find({ "metadata.projectId": { $in: ownedProjectIds } }).toArray();
            for (const file of ownedFiles) {
                await bucket.delete(file._id).catch(() => {});
            }
        }
        const profileFiles = await bucket.find({
            "metadata.fileType": "profileAvatar",
            "metadata.userId": user._id
        }).toArray();
        for (const file of profileFiles) {
            await bucket.delete(file._id).catch(() => {});
        }

        await Session.updateMany(
            { user: user._id, revokedAt: null },
            { $set: { revokedAt: new Date(), revokedReason: "account_deleted" } }
        );
        await getAuth().deleteUser(user.firebaseUid);
        await User.deleteOne({ _id: user._id });

        return res.json({ message: "Account deleted successfully." });
    } catch (error) {
        console.error("Account deletion failed:", error.message);
        return res.status(error.statusCode || 500).json({
            message: error.statusCode ? error.message : "Unable to delete your account."
        });
    }
};

// Change password for the authenticated user.
const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                message: "Current password and new password are required."
            });
        }

        if (typeof newPassword !== "string" || newPassword.length < 8) {
            return res.status(400).json({
                message: "New password must contain at least 8 characters."
            });
        }

        if (currentPassword === newPassword) {
            return res.status(400).json({
                message: "New password must be different from your current password."
            });
        }

        const user = await User.findById(req.user.id).select("+password +tokenVersion");
        if (!user) {
            return res.status(404).json({ message: "User not found." });
        }

        if (!user.password) {
            return res.status(400).json({
                message: "This account does not have a password set. Use your sign-in provider."
            });
        }

        const isCurrentPasswordValid = await bcrypt.compare(
            currentPassword,
            user.password
        );

        if (!isCurrentPasswordValid) {
            return res.status(401).json({
                message: "Current password is incorrect."
            });
        }

        user.password = await bcrypt.hash(newPassword, 12);
        user.tokenVersion = (user.tokenVersion || 0) + 1;
        await user.save();

        await Session.updateMany(
            { user: user._id, revokedAt: null },
            { $set: { revokedAt: new Date(), revokedReason: "password_changed" } }
        );
        clearRefreshCookie(res);

        return res.json({ message: "Password changed successfully." });
    } catch (error) {
        console.error("Change password error:", error.message);
        return res.status(500).json({
            message: "Unable to change password."
        });
    }
};

// Read a cookie without requiring an additional cookie-parser dependency.
const readCookie = (req, name) => {
    const cookieHeader = req.headers.cookie || "";
    const item = cookieHeader.split(";").map(value => value.trim())
        .find(value => value.startsWith(`${name}=`));
    if (!item) return "";
    try {
        return decodeURIComponent(item.slice(name.length + 1));
    } catch {
        return "";
    }
};

// Cookie-authenticated endpoints accept requests only from configured frontend origins.
const hasTrustedOrigin = (req) => {
    const origin = req.get("origin");
    if (!origin) return false;

    const allowedOrigins = [process.env.CLIENT_URL]
        .filter(Boolean)
        .flatMap(value => value.split(","))
        .map(value => value.trim().replace(/\/$/, ""));

    if (process.env.NODE_ENV !== "production") {
        allowedOrigins.push("http://localhost:5173", "http://127.0.0.1:5173");
    }

    return allowedOrigins.includes(origin.replace(/\/$/, ""));
};

// Rotate a refresh token and issue a new short-lived access token.
const refreshSession = async (req, res) => {
    try {
        if (!hasTrustedOrigin(req)) {
            clearRefreshCookie(res);
            return res.status(403).json({ message: "Request origin is not allowed." });
        }

        const refreshToken = readCookie(req, REFRESH_COOKIE_NAME);
        if (!refreshToken) {
            clearRefreshCookie(res);
            return res.status(401).json({ message: "Refresh token is missing. Please sign in again." });
        }

        const tokenHash = crypto.createHash("sha256").update(refreshToken).digest("hex");
        const now = new Date();
        const session = await Session.findOne({
            refreshTokenHash: tokenHash,
            revokedAt: null,
            expiresAt: { $gt: now }
        }).select("+refreshTokenHash +previousTokenHashes");

        if (!session) {
            const reusedSession = await Session.findOne({
                previousTokenHashes: tokenHash,
                revokedAt: null
            }).select("+previousTokenHashes");

            if (reusedSession) {
                reusedSession.revokedAt = now;
                reusedSession.revokedReason = "refresh_token_reuse_detected";
                await reusedSession.save();
            }

            clearRefreshCookie(res);
            return res.status(401).json({ message: "Refresh token is invalid or expired. Please sign in again." });
        }

        const user = await User.findById(session.user).select("+tokenVersion");
        if (!user || !user.isActive || !user.isEmailVerified) {
            session.revokedAt = now;
            session.revokedReason = "account_unavailable";
            await session.save();
            clearRefreshCookie(res);
            return res.status(401).json({ message: "Account is unavailable. Please sign in again." });
        }

        // Reject sessions created with an outdated account security version.
        if ((session.tokenVersion ?? 0) !== (user.tokenVersion ?? 0)) {
            session.revokedAt = now;
            session.revokedReason = "token_version_changed";
            await session.save();
            clearRefreshCookie(res);
            return res.status(401).json({
                message: "Your session is no longer valid. Please sign in again."
            });
        }

        const newRefreshToken = crypto.randomBytes(64).toString("hex");
        const newRefreshHash = crypto.createHash("sha256").update(newRefreshToken).digest("hex");
        const newExpiry = new Date(now.getTime() + REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000);

        // Compare-and-swap ensures only one request can rotate the current token.
        const rotated = await Session.findOneAndUpdate(
            {
                _id: session._id,
                refreshTokenHash: tokenHash,
                revokedAt: null,
                expiresAt: { $gt: now }
            },
            {
                $set: {
                    refreshTokenHash: newRefreshHash,
                    expiresAt: newExpiry,
                    lastUsedAt: now
                },
                $push: {
                    previousTokenHashes: { $each: [tokenHash], $slice: -5 }
                }
            },
            { new: true }
        );

        if (!rotated) {
            clearRefreshCookie(res);
            return res.status(401).json({ message: "Session changed. Please sign in again." });
        }

        res.cookie(REFRESH_COOKIE_NAME, newRefreshToken, {
            ...getCookieOptions(),
            maxAge: REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000
        });

        return res.json({
            token: createAccessToken(user, rotated._id, rotated.twoFactorComplete === true),
            user: serializeAuthUser(user)
        });
    } catch (error) {
        console.error("Session refresh failed:", error.message);
        clearRefreshCookie(res);
        return res.status(500).json({ message: "Unable to refresh your session." });
    }
};

// Revoke the refresh session associated with this browser and clear its cookie.
const logout = async (req, res) => {
    try {
        if (!hasTrustedOrigin(req)) {
            clearRefreshCookie(res);
            return res.status(403).json({ message: "Request origin is not allowed." });
        }

        const refreshToken = readCookie(req, REFRESH_COOKIE_NAME);
        if (refreshToken) {
            const tokenHash = crypto.createHash("sha256").update(refreshToken).digest("hex");
            await Session.updateOne(
                { refreshTokenHash: tokenHash, revokedAt: null },
                { $set: { revokedAt: new Date(), revokedReason: "logout" } }
            );
        }

        clearRefreshCookie(res);
        return res.json({ message: "Logged out successfully." });
    } catch (error) {
        console.error("Logout failed:", error.message);
        clearRefreshCookie(res);
        return res.status(500).json({ message: "Unable to log out securely." });
    }
};

// Return active devices without exposing refresh-token hashes.
const getSessions = async (req, res) => {
    try {
        const sessions = await Session.find({
            user: req.user.id,
            revokedAt: null,
            expiresAt: { $gt: new Date() }
        })
            .select("_id deviceName userAgent ipAddress createdAt lastUsedAt expiresAt")
            .sort({ lastUsedAt: -1, createdAt: -1 })
            .lean();

        return res.json({
            sessions: sessions.map(session => ({
                id: session._id,
                deviceName: session.deviceName || "Unknown device",
                userAgent: session.userAgent || "",
                ipAddress: session.ipAddress || "",
                createdAt: session.createdAt,
                lastUsedAt: session.lastUsedAt || session.createdAt,
                expiresAt: session.expiresAt,
                current: String(session._id) === String(req.session?._id)
            }))
        });
    } catch (error) {
        console.error("Get sessions failed:", error.message);
        return res.status(500).json({ message: "Unable to retrieve active sessions." });
    }
};

// Revoke one session belonging to the authenticated user.
const revokeSession = async (req, res) => {
    try {
        const { sessionId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(sessionId)) {
            return res.status(400).json({ message: "Invalid session ID." });
        }

        const session = await Session.findOneAndUpdate(
            { _id: sessionId, user: req.user.id, revokedAt: null },
            { $set: { revokedAt: new Date(), revokedReason: "user_revoked" } },
            { new: true }
        );

        if (!session) {
            return res.status(404).json({ message: "Session not found or already revoked." });
        }

        if (String(session._id) === String(req.session?._id)) {
            clearRefreshCookie(res);
        }

        return res.json({ message: "Session revoked successfully." });
    } catch (error) {
        console.error("Revoke session failed:", error.message);
        return res.status(500).json({ message: "Unable to revoke this session." });
    }
};

// Revoke all active sessions except the device making this request.
const revokeOtherSessions = async (req, res) => {
    try {
        if (!req.session?._id) {
            return res.status(401).json({ message: "Current session could not be identified." });
        }

        const result = await Session.updateMany(
            {
                user: req.user.id,
                _id: { $ne: req.session._id },
                revokedAt: null
            },
            { $set: { revokedAt: new Date(), revokedReason: "other_sessions_revoked" } }
        );

        return res.json({
            message: "Other sessions revoked successfully.",
            revokedCount: result.modifiedCount || 0
        });
    } catch (error) {
        console.error("Revoke other sessions failed:", error.message);
        return res.status(500).json({ message: "Unable to revoke other sessions." });
    }
};

module.exports = {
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
};