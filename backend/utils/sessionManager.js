const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const Session = require("../models/Session");

const ACCESS_TOKEN_EXPIRY = "15m";
const REFRESH_TOKEN_DAYS = 1 / 24; // 1 hour
const REFRESH_COOKIE_NAME = "researchhub_refresh";

const hashToken = (token) => {
    return crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");
};

const getCookieOptions = () => {
    const isProduction = process.env.NODE_ENV === "production";

    return {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? "none" : "lax",
        path: "/api/auth",
        maxAge: REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000
    };
};

const createAccessToken = (user, sessionId, twoFactorComplete = false) => {
    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET is required.");
    }

    if (!user || !user._id || !sessionId) {
        throw new Error("User and session ID are required.");
    }

    return jwt.sign(
        {
            id: String(user._id),
            sid: String(sessionId),
            tokenVersion: user.tokenVersion || 0,
            twoFactorComplete: twoFactorComplete === true
        },
        process.env.JWT_SECRET,
        {
            expiresIn: ACCESS_TOKEN_EXPIRY
        }
    );
};

const createSession = async (user, req, res, twoFactorComplete = false) => {
    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET is required.");
    }

    if (!user || !user._id) {
        throw new Error("A valid user is required to create a session.");
    }

    const refreshToken = crypto.randomBytes(64).toString("hex");

    const expiresAt = new Date(
        Date.now() + REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000
    );

    const userAgent = req.get("user-agent") || "Unknown device";

    const session = await Session.create({
        user: user._id,
        tokenVersion: user.tokenVersion || 0,
        refreshTokenHash: hashToken(refreshToken),
        expiresAt,
        twoFactorComplete: twoFactorComplete === true,
        userAgent,
        ipAddress: req.ip || "",
        deviceName: userAgent,
        lastUsedAt: new Date()
    });

    res.cookie(
        REFRESH_COOKIE_NAME,
        refreshToken,
        getCookieOptions()
    );

    return {
        token: createAccessToken(
            user,
            session._id,
            twoFactorComplete
        ),
        sessionId: session._id
    };
};

const clearRefreshCookie = (res) => {
    const options = { ...getCookieOptions() };
    delete options.maxAge;

    res.clearCookie(REFRESH_COOKIE_NAME, options);
};

module.exports = {
    hashToken,
    createAccessToken,
    createSession,
    getCookieOptions,
    clearRefreshCookie,
    REFRESH_COOKIE_NAME,
    REFRESH_TOKEN_DAYS
};