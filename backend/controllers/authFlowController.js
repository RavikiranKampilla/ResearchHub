
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { createSession } = require("../utils/sessionManager");
const { getAuth } = require("firebase-admin/auth");
const { sendLoginOtp, sendTwoFactorSetupOtp } = require("../services/emailService");
require("../config/firebaseAdmin");

const OTP_EXPIRY_MS = 5 * 60 * 1000;
const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;

const hashOtp = (otp, challengeId) => {
    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET is required to secure verification codes.");
    }

    return crypto
        .createHmac("sha256", process.env.JWT_SECRET)
        .update(`${challengeId}:${otp}`)
        .digest("hex");
};

const matchesOtp = (otp, challengeId, storedHash) => {
    if (!storedHash) return false;

    const expected = Buffer.from(storedHash, "hex");
    const actual = Buffer.from(hashOtp(otp, challengeId), "hex");

    return expected.length === actual.length &&
        crypto.timingSafeEqual(expected, actual);
};

const roleMap = {
    researcher: "researcher",
    "team leader": "teamLeader",
    teamleader: "teamLeader",
    professor: "professor"
};

const serializeAuthUser = (user) => ({
    id: user._id,
    name: user.name,
    email: user.email,
    institution: user.institution || "",
    role: user.role
});

const clearLoginOtp = (user) => {
    user.loginOtpHash = undefined;
    user.loginOtpExpiresAt = undefined;
    user.loginOtpAttempts = 0;
    user.loginOtpLastSentAt = undefined;
    user.loginOtpChallengeId = undefined;
};

const clearSetupOtp = (user) => {
    user.twoFactorSetupOtpHash = undefined;
    user.twoFactorSetupOtpExpiresAt = undefined;
    user.twoFactorSetupOtpAttempts = 0;
    user.twoFactorSetupOtpLastSentAt = undefined;
};

const createChallenge = async (user) => {
    const now = Date.now();

    if (
        user.loginOtpLastSentAt &&
        now - user.loginOtpLastSentAt.getTime() < OTP_RESEND_COOLDOWN_MS
    ) {
        const error = new Error(
            "Please wait before requesting another verification code."
        );
        error.statusCode = 429;
        throw error;
    }

    const challengeId = crypto.randomBytes(32).toString("hex");
    const otp = crypto.randomInt(100000, 1000000).toString();

    user.loginOtpChallengeId = challengeId;
    user.loginOtpHash = hashOtp(otp, challengeId);
    user.loginOtpExpiresAt = new Date(now + OTP_EXPIRY_MS);
    user.loginOtpAttempts = 0;
    user.loginOtpLastSentAt = new Date(now);

    await user.save();

    try {
        await sendLoginOtp(user, otp);
    } catch (error) {
        clearLoginOtp(user);
        await user.save();
        throw error;
    }

    return jwt.sign(
        {
            id: String(user._id),
            type: "2fa",
            jti: challengeId
        },
        process.env.JWT_SECRET,
        { expiresIn: "5m" }
    );
};

const readChallenge = async (challengeToken) => {
    if (typeof challengeToken !== "string" || !challengeToken) {
        return null;
    }

    try {
        const decoded = jwt.verify(
            challengeToken,
            process.env.JWT_SECRET
        );

        if (decoded.type !== "2fa" || typeof decoded.jti !== "string") {
            return null;
        }

        const user = await User.findById(decoded.id).select(
            "+loginOtpHash +loginOtpExpiresAt +loginOtpAttempts +loginOtpLastSentAt +loginOtpChallengeId +tokenVersion"
        );

        if (!user || user.loginOtpChallengeId !== decoded.jti) {
            return null;
        }

        return {
            user,
            challengeId: decoded.jti
        };
    } catch {
        return null;
    }
};

const verifyRecentFirebaseToken = async (idToken, user) => {
    if (typeof idToken !== "string" || !idToken) {
        const error = new Error(
            "Please re-authenticate before changing this setting."
        );
        error.statusCode = 401;
        throw error;
    }

    const decoded = await getAuth().verifyIdToken(idToken, true);
    const authTime = Number(decoded.auth_time) * 1000;

    const isRecent =
        Number.isFinite(authTime) &&
        Date.now() >= authTime &&
        Date.now() - authTime <= 5 * 60 * 1000;

    const sameAccount =
        Boolean(user.firebaseUid) &&
        decoded.uid === user.firebaseUid;

    if (!isRecent || !sameAccount || !user.isEmailVerified) {
        const error = new Error(
            "Please re-authenticate with your verified account and try again."
        );
        error.statusCode = 401;
        throw error;
    }

    return decoded;
};

const registerUser = async (req, res) => {
    try {
        const {
            idToken,
            name,
            email,
            institution,
            role,
            termsAccepted,
            privacyAccepted,
            policyVersion
        } = req.body;

        if (
            ![idToken, name, email, institution].every(
                value => typeof value === "string" && value.trim()
            )
        ) {
            return res.status(400).json({
                message: "Please fill in all required fields."
            });
        }

        if (termsAccepted !== true || privacyAccepted !== true) {
            return res.status(400).json({
                message: "Accept the Terms and Conditions and Privacy Policy to create an account."
            });
        }

        if (policyVersion !== "2026-12-14") {
            return res.status(400).json({
                message: "Please review the latest Terms and Privacy Policy before registering."
            });
        }

        if (
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
            name.trim().length > 100 ||
            institution.trim().length > 200
        ) {
            return res.status(400).json({
                message: "Enter valid account details."
            });
        }

        const normalizedRole = roleMap[
            String(role || "").trim().toLowerCase()
        ];

        if (!normalizedRole) {
            return res.status(400).json({
                message: "Please select a valid registration role."
            });
        }

        const decoded = await getAuth().verifyIdToken(idToken, true);
        const normalizedEmail = String(decoded.email || "")
            .toLowerCase()
            .trim();

        if (
            decoded.firebase?.sign_in_provider !== "password" ||
            normalizedEmail !== email.toLowerCase().trim()
        ) {
            return res.status(401).json({
                message: "Please register using a valid email and password account."
            });
        }

        let user = await User.findOne({
            email: normalizedEmail
        }).select("+tokenVersion");

        if (user) {
            if (user.firebaseUid && user.firebaseUid !== decoded.uid) {
                return res.status(409).json({
                    message: "Email is already registered."
                });
            }

            if (decoded.email_verified !== true && user.isEmailVerified) {
                return res.status(409).json({
                    message: "Verify your email address before linking this account."
                });
            }

            user.firebaseUid = decoded.uid;

            if (!user.isEmailVerified) {
                user.name = name.trim();
                user.institution = institution.trim();
                user.role = normalizedRole;
            }
        } else {
            user = new User({
                name: name.trim(),
                email: normalizedEmail,
                firebaseUid: decoded.uid,
                institution: institution.trim(),
                role: normalizedRole,
                isEmailVerified: decoded.email_verified === true
            });
        }

        if (decoded.email_verified === true) {
            user.isEmailVerified = true;
        }

        user.legalConsent = {
            termsAccepted: true,
            privacyAccepted: true,
            policyVersion,
            acceptedAt: new Date()
        };

        await user.save();

        return res.status(202).json({
            message: decoded.email_verified
                ? "Account created."
                : "Verify your email address to continue.",
            emailVerified: Boolean(decoded.email_verified)
        });
    } catch (error) {
        console.error(
            "Firebase registration failed:",
            error.code || error.name
        );

        return res.status(
            error.statusCode || (error.code === 11000 ? 409 : 401)
        ).json({
            message: error.code === 11000
                ? "Email is already registered."
                : "Unable to complete registration. Please try again."
        });
    }
};

const migrateLegacyPasswordLogin = async (req, res) => {
    try {
        const email = String(req.body.email || "")
            .toLowerCase()
            .trim();

        const password = req.body.password;

        if (
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                message: "Email and password are required."
            });
        }

        const user = await User.findOne({ email })
            .select("+password +firebaseUid");

        if (
            !user ||
            !user.password ||
            !user.isActive ||
            !(await bcrypt.compare(password, user.password))
        ) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const uid = String(user._id);

        if (user.firebaseUid) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const auth = getAuth();
        let firebaseUser;

        try {
            firebaseUser = await auth.getUser(uid);

            if (firebaseUser.email !== email) {
                return res.status(401).json({
                    message: "Unable to migrate this account. Contact support."
                });
            }

            await auth.updateUser(uid, {
                password,
                displayName: user.name,
                emailVerified: Boolean(user.isEmailVerified)
            });
        } catch (error) {
            if (error.code !== "auth/user-not-found") {
                throw error;
            }

            firebaseUser = await auth.createUser({
                uid,
                email,
                password,
                displayName: user.name,
                emailVerified: Boolean(user.isEmailVerified)
            });
        }

        user.firebaseUid = firebaseUser.uid;
        await user.save();

        const customToken = await auth.createCustomToken(
            firebaseUser.uid,
            { legacyPasswordMigration: true }
        );

        return res.json({ customToken });
    } catch (error) {
        console.error(
            "Legacy Firebase account migration failed:",
            error.code || error.name
        );

        return res.status(401).json({
            message: "Invalid email or password."
        });
    }
};

const firebaseLogin = async (req, res) => {
    try {
        const {
            idToken,
            githubAccessToken,
            role,
            termsAccepted,
            privacyAccepted,
            policyVersion
        } = req.body;

        if (typeof idToken !== "string" || !idToken) {
            return res.status(400).json({
                message: "Firebase ID token is required."
            });
        }

        const decoded = await getAuth().verifyIdToken(idToken, true);
        const provider = decoded.firebase?.sign_in_provider;

        let email = String(decoded.email || "").toLowerCase().trim();
        let displayName = String(decoded.name || "Researcher")
            .trim()
            .slice(0, 100);

        let providerId;
        let providerField;

        if (
            provider === "password" ||
            (provider === "custom" && decoded.legacyPasswordMigration === true)
        ) {
            if (!email || decoded.email_verified !== true) {
                return res.status(200).json({
                    requiresEmailVerification: true,
                    email
                });
            }
        } else if (provider === "google.com") {
            if (!email || decoded.email_verified !== true) {
                return res.status(401).json({
                    message: "Please use a Google account with a verified email address."
                });
            }

            providerId = decoded.firebase?.identities?.["google.com"]?.[0];
            providerField = "googleId";

            if (!providerId) {
                return res.status(401).json({
                    message: "Google identity could not be verified."
                });
            }
        } else if (provider === "github.com") {
            const githubIdentity = await verifyGitHubIdentity(
                githubAccessToken,
                decoded
            );

            email = githubIdentity.email;
            displayName = githubIdentity.name.slice(0, 100);
            providerId = githubIdentity.id;
            providerField = "githubId";
        } else {
            return res.status(401).json({
                message: "Please sign in using email, Google, or GitHub."
            });
        }

        const providerMatch = providerField
            ? await User.findOne({
                [providerField]: String(providerId)
            }).select("+tokenVersion")
            : null;

        let user = providerMatch ||
            await User.findOne({ email }).select("+tokenVersion");

        if (user && !user.isActive) {
            return res.status(403).json({
                message: "Your account is inactive."
            });
        }

        if (!user && providerField) {
            const normalizedRole = roleMap[
                String(role || "").trim().toLowerCase()
            ];

            if (!normalizedRole && !role) {
                return res.status(200).json({
                    requiresRoleSelection: true,
                    email,
                    provider: provider === "google.com" ? "google" : "github"
                });
            }

            if (!normalizedRole) {
                return res.status(400).json({
                    message: "Please select a valid registration role."
                });
            }

            if (termsAccepted !== true || privacyAccepted !== true) {
                return res.status(400).json({
                    message: "Accept the Terms and Conditions and Privacy Policy to create an account."
                });
            }

            if (policyVersion !== "2026-12-14") {
                return res.status(400).json({
                    message: "Please review the latest Terms and Privacy Policy before registering."
                });
            }

            user = await User.create({
                name: displayName || email.split("@")[0],
                email,
                role: normalizedRole,
                isEmailVerified: true,
                firebaseUid: decoded.uid,
                legalConsent: {
                    termsAccepted: true,
                    privacyAccepted: true,
                    policyVersion,
                    acceptedAt: new Date()
                },
                [providerField]: String(providerId)
            });
        }

        if (!user) {
            return res.status(404).json({
                message: "Complete account registration before signing in."
            });
        }

        if (user.firebaseUid && user.firebaseUid !== decoded.uid) {
            return res.status(409).json({
                message: "This account is linked to a different Firebase identity."
            });
        }

        if (
            providerField &&
            user[providerField] &&
            String(user[providerField]) !== String(providerId)
        ) {
            return res.status(409).json({
                message: "This email is already linked to a different social account."
            });
        }

        user.firebaseUid = decoded.uid;
        user.isEmailVerified = true;

        if (providerField && !user[providerField]) {
            user[providerField] = String(providerId);
        }

        await user.save();

        if (user.twoFactorEnabled) {
            const challengeToken = await createChallenge(user);

            return res.status(200).json({
                requiresOtp: true,
                challengeToken,
                email,
                message: "A verification code has been sent to your registered email address."
            });
        }

        const session = await createSession(user, req, res, false);

        return res.status(200).json({
            message: "Sign-in successful.",
            token: session.token,
            user: serializeAuthUser(user)
        });
    } catch (error) {
        console.error(
            "Firebase sign-in failed:",
            error.code || error.name
        );

        const configured = [
            "app/invalid-credential",
            "auth/invalid-credential",
            "app/no-app"
        ].includes(error.code);

        return res.status(
            error.statusCode ||
            (configured || error.code === "EMAIL_NOT_CONFIGURED" ? 503 : 401)
        ).json({
            message: configured
                ? "Firebase Admin credentials are not configured on the backend."
                : error.code === "EMAIL_NOT_CONFIGURED"
                    ? "Two-factor email delivery is not configured."
                    : error.code === "EMAIL_DELIVERY_FAILED"
                        ? "Unable to send the two-factor code. Please try again."
                        : error.statusCode === 429
                            ? error.message
                            : "Sign-in failed. Please try again."
        });
    }
};

const verifyGitHubIdentity = async (accessToken, decodedToken) => {
    if (typeof accessToken !== "string" || !accessToken) {
        throw new Error("GitHub access token is required.");
    }

    const headers = {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "ResearchHub"
    };

    const userResponse = await fetch(
        "https://api.github.com/user",
        { headers }
    );

    if (!userResponse.ok) {
        throw new Error("Unable to verify the GitHub account.");
    }

    const githubUser = await userResponse.json();

    const emailResponse = await fetch(
        "https://api.github.com/user/emails",
        { headers }
    );

    if (!emailResponse.ok) {
        throw new Error("Unable to verify the GitHub email address.");
    }

    const githubEmails = await emailResponse.json();

    const verifiedPrimaryEmail = Array.isArray(githubEmails)
        ? githubEmails.find(
            item => item.primary === true && item.verified === true
        )
        : null;

    const githubIds = decodedToken.firebase?.identities?.["github.com"] || [];

    if (
        !githubIds.some(id => String(id) === String(githubUser.id)) ||
        !verifiedPrimaryEmail?.email
    ) {
        throw new Error(
            "The GitHub account or its primary email could not be verified."
        );
    }

    return {
        id: String(githubUser.id),
        email: String(verifiedPrimaryEmail.email).toLowerCase().trim(),
        name: String(
            githubUser.name || githubUser.login || "Researcher"
        ).trim()
    };
};

const verifyLoginOtp = async (req, res) => {
    try {
        const otp = String(req.body.otp || "").trim();

        if (!/^\d{6}$/.test(otp)) {
            return res.status(400).json({
                message: "Enter a valid 6-digit code."
            });
        }

        const challenge = await readChallenge(req.body.challengeToken);

        if (
            !challenge ||
            !challenge.user.isActive ||
            !challenge.user.twoFactorEnabled
        ) {
            return res.status(400).json({
                message: "The verification challenge is invalid or has expired. Sign in again."
            });
        }

        const { user, challengeId } = challenge;

        if (
            !user.loginOtpExpiresAt ||
            user.loginOtpExpiresAt.getTime() < Date.now()
        ) {
            return res.status(400).json({
                message: "The verification code has expired. Sign in again."
            });
        }

        if ((user.loginOtpAttempts || 0) >= OTP_MAX_ATTEMPTS) {
            return res.status(429).json({
                message: "Too many incorrect attempts. Sign in again to request a new code."
            });
        }

        if (!matchesOtp(otp, challengeId, user.loginOtpHash)) {
            const attempt = await User.findOneAndUpdate(
                {
                    _id: user._id,
                    loginOtpChallengeId: challengeId,
                    loginOtpHash: user.loginOtpHash,
                    loginOtpExpiresAt: { $gt: new Date() },
                    loginOtpAttempts: { $lt: OTP_MAX_ATTEMPTS }
                },
                { $inc: { loginOtpAttempts: 1 } },
                { new: true }
            ).select("+loginOtpAttempts");

            if (!attempt) {
                return res.status(429).json({
                    message: "Too many attempts or the challenge has expired. Sign in again."
                });
            }

            return res.status(400).json({
                message: "Incorrect verification code."
            });
        }

        const verifiedUser = await User.findOneAndUpdate(
            {
                _id: user._id,
                loginOtpChallengeId: challengeId,
                loginOtpHash: user.loginOtpHash,
                loginOtpExpiresAt: { $gt: new Date() },
                loginOtpAttempts: { $lt: OTP_MAX_ATTEMPTS },
                isActive: true,
                twoFactorEnabled: true
            },
            {
                $unset: {
                    loginOtpHash: "",
                    loginOtpExpiresAt: "",
                    loginOtpLastSentAt: "",
                    loginOtpChallengeId: ""
                },
                $set: { loginOtpAttempts: 0 }
            },
            { new: true }
        ).select("+tokenVersion");

        if (!verifiedUser) {
            return res.status(400).json({
                message: "The verification code is invalid, expired, or already used."
            });
        }

        const session = await createSession(
            verifiedUser,
            req,
            res,
            true
        );

        return res.json({
            message: "Sign-in successful.",
            token: session.token,
            user: serializeAuthUser(verifiedUser)
        });
    } catch (error) {
        console.error(
            "Verify login OTP failed:",
            error.code || error.name
        );

        return res.status(500).json({
            message: "Unable to verify the sign-in code."
        });
    }
};

const resendLoginOtp = async (req, res) => {
    try {
        const challenge = await readChallenge(req.body.challengeToken);

        if (
            !challenge ||
            !challenge.user.isActive ||
            !challenge.user.twoFactorEnabled
        ) {
            return res.status(400).json({
                message: "The verification challenge is invalid or has expired. Sign in again."
            });
        }

        const challengeToken = await createChallenge(challenge.user);

        return res.json({
            challengeToken,
            message: "A new verification code has been sent."
        });
    } catch (error) {
        console.error(
            "Resend login OTP failed:",
            error.code || error.name
        );

        return res.status(
            error.statusCode ||
            (error.code === "EMAIL_NOT_CONFIGURED" ? 503 : 500)
        ).json({
            message: error.statusCode === 429
                ? error.message
                : error.code === "EMAIL_NOT_CONFIGURED"
                    ? "Two-factor email delivery is not configured."
                    : "Unable to resend the verification code."
        });
    }
};

const getTwoFactorStatus = async (req, res) => {
    return res.json({
        enabled: Boolean(req.user.twoFactorEnabled),
        emailVerified: Boolean(req.user.isEmailVerified)
    });
};

const beginTwoFactorSetup = async (req, res) => {
    try {
        const user = await User.findById(req.user._id).select(
            "+twoFactorSetupOtpHash +twoFactorSetupOtpExpiresAt +twoFactorSetupOtpAttempts +twoFactorSetupOtpLastSentAt +tokenVersion"
        );

        if (!user) {
            return res.status(404).json({
                message: "Account not found."
            });
        }

        if (!user.isEmailVerified) {
            return res.status(403).json({
                message: "Verify your email before enabling two-factor authentication."
            });
        }

        if (user.twoFactorEnabled) {
            return res.status(409).json({
                message: "Two-factor authentication is already enabled."
            });
        }

        await verifyRecentFirebaseToken(req.body.idToken, user);

        if (
            user.twoFactorSetupOtpLastSentAt &&
            Date.now() - user.twoFactorSetupOtpLastSentAt.getTime() <
                OTP_RESEND_COOLDOWN_MS
        ) {
            return res.status(429).json({
                message: "Please wait before requesting another setup code."
            });
        }

        const challengeId = crypto.randomBytes(32).toString("hex");
        const otp = crypto.randomInt(100000, 1000000).toString();

        user.twoFactorSetupOtpHash = hashOtp(otp, challengeId);
        user.twoFactorSetupOtpExpiresAt = new Date(
            Date.now() + OTP_EXPIRY_MS
        );
        user.twoFactorSetupOtpAttempts = 0;
        user.twoFactorSetupOtpLastSentAt = new Date();
        user.twoFactorSetupChallengeId = challengeId;

        await user.save();

        try {
            await sendTwoFactorSetupOtp(user, otp);
        } catch (error) {
            clearSetupOtp(user);
            user.twoFactorSetupChallengeId = undefined;
            await user.save();
            throw error;
        }

        return res.json({
            message: "A setup code has been sent to your verified email address."
        });
    } catch (error) {
        console.error(
            "Start two-factor setup failed:",
            error.code || error.name
        );

        return res.status(
            error.statusCode ||
            (error.code === "EMAIL_NOT_CONFIGURED" ? 503 : 500)
        ).json({
            message: error.code === "EMAIL_NOT_CONFIGURED"
                ? "Two-factor email delivery is not configured."
                : error.message || "Unable to start two-factor setup."
        });
    }
};

const confirmTwoFactorSetup = async (req, res) => {
    try {
        const otp = String(req.body.otp || "").trim();

        if (!/^\d{6}$/.test(otp)) {
            return res.status(400).json({
                message: "Enter a valid 6-digit code."
            });
        }

        const user = await User.findById(req.user._id).select(
            "+twoFactorSetupOtpHash +twoFactorSetupOtpExpiresAt +twoFactorSetupOtpAttempts +twoFactorSetupChallengeId +tokenVersion"
        );

        if (
            !user ||
            !user.twoFactorSetupOtpHash ||
            !user.twoFactorSetupChallengeId
        ) {
            return res.status(400).json({
                message: "The setup code is invalid or has expired."
            });
        }

        if (
            !user.twoFactorSetupOtpExpiresAt ||
            user.twoFactorSetupOtpExpiresAt.getTime() < Date.now()
        ) {
            return res.status(400).json({
                message: "The setup code has expired. Start again."
            });
        }

        if ((user.twoFactorSetupOtpAttempts || 0) >= OTP_MAX_ATTEMPTS) {
            return res.status(429).json({
                message: "Too many incorrect attempts. Start setup again later."
            });
        }

        if (
            !matchesOtp(
                otp,
                user.twoFactorSetupChallengeId,
                user.twoFactorSetupOtpHash
            )
        ) {
            const attempt = await User.findOneAndUpdate(
                {
                    _id: user._id,
                    twoFactorSetupChallengeId: user.twoFactorSetupChallengeId,
                    twoFactorSetupOtpHash: user.twoFactorSetupOtpHash,
                    twoFactorSetupOtpExpiresAt: { $gt: new Date() },
                    twoFactorSetupOtpAttempts: { $lt: OTP_MAX_ATTEMPTS }
                },
                { $inc: { twoFactorSetupOtpAttempts: 1 } },
                { new: true }
            ).select("+twoFactorSetupOtpAttempts");

            if (!attempt) {
                return res.status(429).json({
                    message: "Too many attempts or the setup code has expired."
                });
            }

            return res.status(400).json({
                message: "Incorrect setup code."
            });
        }

        const enabledUser = await User.findOneAndUpdate(
            {
                _id: user._id,
                twoFactorSetupChallengeId: user.twoFactorSetupChallengeId,
                twoFactorSetupOtpHash: user.twoFactorSetupOtpHash,
                twoFactorSetupOtpExpiresAt: { $gt: new Date() },
                twoFactorSetupOtpAttempts: { $lt: OTP_MAX_ATTEMPTS },
                twoFactorEnabled: false,
                isEmailVerified: true
            },
            {
                $set: {
                    twoFactorEnabled: true,
                    twoFactorSetupOtpAttempts: 0
                },
                $inc: { tokenVersion: 1 },
                $unset: {
                    twoFactorSetupOtpHash: "",
                    twoFactorSetupOtpExpiresAt: "",
                    twoFactorSetupOtpLastSentAt: "",
                    twoFactorSetupChallengeId: ""
                }
            },
            { new: true }
        ).select("+tokenVersion");

        if (!enabledUser) {
            return res.status(400).json({
                message: "The setup code is invalid, expired, or already used."
            });
        }

        const session = await createSession(
            enabledUser,
            req,
            res,
            true
        );

        return res.json({
            enabled: true,
            token: session.token,
            message: "Two-factor authentication is enabled."
        });
    } catch (error) {
        console.error(
            "Confirm two-factor setup failed:",
            error.code || error.name
        );

        return res.status(500).json({
            message: "Unable to enable two-factor authentication."
        });
    }
};

const disableTwoFactor = async (req, res) => {
    try {
        const user = await User.findById(req.user._id)
            .select("+tokenVersion");

        if (!user) {
            return res.status(404).json({
                message: "Account not found."
            });
        }

        if (!user.twoFactorEnabled) {
            return res.status(409).json({
                message: "Two-factor authentication is already disabled."
            });
        }

        await verifyRecentFirebaseToken(req.body.idToken, user);

        user.twoFactorEnabled = false;
        user.tokenVersion = (user.tokenVersion || 0) + 1;

        clearLoginOtp(user);

        await user.save();

        const session = await createSession(
            user,
            req,
            res,
            false
        );

        return res.json({
            enabled: false,
            token: session.token,
            message: "Two-factor authentication is disabled."
        });
    } catch (error) {
        console.error(
            "Disable two-factor setup failed:",
            error.code || error.name
        );

        return res.status(error.statusCode || 500).json({
            message: error.message ||
                "Unable to disable two-factor authentication."
        });
    }
};

module.exports = {
    registerUser,
    migrateLegacyPasswordLogin,
    firebaseLogin,
    verifyLoginOtp,
    resendLoginOtp,
    getTwoFactorStatus,
    beginTwoFactorSetup,
    confirmTwoFactorSetup,
    disableTwoFactor
};
