
const jwt = require("jsonwebtoken");

const generateToken = (userId, tokenVersion = 0, twoFactorComplete = false) => {
    return jwt.sign(
        { id: userId, tokenVersion, twoFactorComplete },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRE || "1d" }
    );
};

module.exports = generateToken;
