
const jwt = require("jsonwebtoken");

const generateToken = (userId, tokenVersion = 0) => {
    return jwt.sign(
        { id: userId, tokenVersion },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRE || "1d" }
    );
};

module.exports = generateToken;
