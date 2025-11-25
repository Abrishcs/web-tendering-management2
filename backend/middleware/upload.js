const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { isConfigured } = require('../config/cloudinary');

// Ensure uploads dir exists
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Use local disk storage for incoming files. We'll attempt Cloudinary upload at runtime in the route handler.
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const safe = Date.now() + '-' + file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, safe);
  }
});

if (isConfigured) console.log('Cloudinary configured — runtime will attempt Cloudinary uploads');
else console.warn('Cloudinary not configured — storing uploads locally at:', uploadsDir);

const parser = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } }); // 50MB limit

// Export parser but also make uploadsDir accessible
module.exports = parser;
module.exports.uploadsDir = uploadsDir;
