const createAuthRateLimit = ({ windowMs = 15 * 60 * 1000, limit = 10 } = {}) => {
    const requests = new Map();
    let lastCleanup = Date.now();

    return (req, res, next) => {
        const now = Date.now();
        if (now - lastCleanup >= windowMs) {
            for (const [key, record] of requests) {
                if (record.resetAt <= now) requests.delete(key);
            }
            lastCleanup = now;
        }

        const address = req.ip || req.socket.remoteAddress || "unknown";
        const key = `${address}:${req.baseUrl}${req.path}`;
        const record = requests.get(key);
        const current = record && record.resetAt > now
            ? record
            : { count: 0, resetAt: now + windowMs };

        current.count += 1;
        requests.set(key, current);
        if (current.count > limit) {
            res.set("Retry-After", String(Math.ceil((current.resetAt - now) / 1000)));
            return res.status(429).json({ message: "Too many requests. Please wait and try again." });
        }
        return next();
    };
};

module.exports = createAuthRateLimit;
