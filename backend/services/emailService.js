
const sendEmail = async ({ to, subject, text, html }) => {
    const { GOOGLE_SCRIPT_URL, GOOGLE_SCRIPT_SECRET } = process.env;

    if (!GOOGLE_SCRIPT_URL || !GOOGLE_SCRIPT_SECRET) {
        const error = new Error("Email delivery is not configured.");
        error.code = "EMAIL_NOT_CONFIGURED";
        throw error;
    }

    try {
        const response = await fetch(GOOGLE_SCRIPT_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                secret: GOOGLE_SCRIPT_SECRET,
                to,
                subject,
                text,
                html
            }),
            signal: AbortSignal.timeout(20000)
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Email service rejected the request.");
        }
    } catch (err) {
        console.error("Email delivery failed:", err.message);

        const error = new Error("Unable to send email. Please try again.");
        error.code = "EMAIL_DELIVERY_FAILED";
        error.statusCode = 502;
        throw error;
    }
};

const escapeHtml = (value) =>
    String(value || "").replace(/[&<>"']/g, (character) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        "\"": "&quot;",
        "'": "&#39;"
    })[character]);

const sendLoginOtp = (user, otp) => {
    const safeName = escapeHtml(user.name || "Researcher");
    const safeOtp = escapeHtml(otp);

    return sendEmail({
        to: user.email,
        subject: "Your ResearchHub sign-in code",
        text: `Hello ${user.name || "Researcher"}, your ResearchHub sign-in code is ${otp}. It expires in 5 minutes. Never share this code with anyone.`,
        html: `
            <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px;color:#202033">
                <h2>ResearchHub sign-in verification</h2>
                <p>Hello ${safeName},</p>
                <p>Use this code to complete your sign-in:</p>
                <div style="font-size:32px;font-weight:700;letter-spacing:8px;padding:18px;background:#f3f0ff;border-radius:12px;text-align:center;color:#6636d9">
                    ${safeOtp}
                </div>
                <p>This code expires in 5 minutes. Never share this code with anyone.</p>
            </div>
        `
    });
};

const sendTwoFactorSetupOtp = (user, otp) => {
    const safeName = escapeHtml(user.name || "Researcher");
    const safeOtp = escapeHtml(otp);

    return sendEmail({
        to: user.email,
        subject: "Confirm ResearchHub two-factor authentication",
        text: `Hello ${user.name || "Researcher"}, your code to enable two-factor authentication is ${otp}. It expires in 5 minutes. Never share this code with anyone.`,
        html: `
            <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px;color:#202033">
                <h2>ResearchHub security setup</h2>
                <p>Hello ${safeName},</p>
                <p>Enter this code to enable two-factor authentication:</p>
                <div style="font-size:32px;font-weight:700;letter-spacing:8px;padding:18px;background:#f3f0ff;border-radius:12px;text-align:center;color:#6636d9">
                    ${safeOtp}
                </div>
                <p>This code expires in 5 minutes. Never share this code with anyone.</p>
            </div>
        `
    });
};

module.exports = {
    sendLoginOtp,
    sendTwoFactorSetupOtp
};
