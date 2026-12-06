const multer = require("multer");

const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

const profileImageUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, callback) => {
        if (allowedTypes.includes(file.mimetype)) {
            callback(null, true);
        } else {
            callback(new Error("Only JPG, PNG and WebP images are allowed."));
        }
    }
});

module.exports = profileImageUpload;
