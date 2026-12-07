
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const protect = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                message: "Authentication required"
            });
        }

        const token = authHeader.split(" ")[1];

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        const user = await User.findById(decoded.id).select("+tokenVersion");

        if (!user || !user.isActive) {
            return res.status(401).json({
                message: "Invalid or inactive account"
            });
        }

        if (Number(decoded.tokenVersion || 0) !== Number(user.tokenVersion || 0)) {
            return res.status(401).json({
                message: "Session expired. Please sign in again."
            });
        }

        if (!user.isEmailVerified) {
            return res.status(403).json({ message: "Verify your email address before accessing ResearchHub." });
        }

        if (user.twoFactorEnabled && decoded.twoFactorComplete !== true) {
            return res.status(401).json({ message: "Complete two-factor authentication before accessing ResearchHub." });
        }

        req.user = user;
        next();

    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired token"
        });
    }
};

module.exports = { protect };
