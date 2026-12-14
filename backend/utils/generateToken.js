
const { createAccessToken } = require("./sessionManager");

const generateToken = (user, sessionId, twoFactorComplete = false) => {
    if (!user || !sessionId) {
        throw new Error("User and session ID are required.");
    }

    return createAccessToken(user, sessionId, twoFactorComplete);
};

module.exports = generateToken;
