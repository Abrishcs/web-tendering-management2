const { v2: cloudinary } = require('cloudinary');
require('dotenv').config();

// Configure Cloudinary using environment variables.
// Ensure the following env vars are set in your .env file or environment:
// CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

// Helpful runtime check: warn if Cloudinary isn't configured
const isConfigured = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET &&
  String(process.env.CLOUDINARY_DISABLED || '').toLowerCase() !== 'true'
);
if (!isConfigured) {
  console.warn('⚠️ Cloudinary is not fully configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET in backend/.env');
} else {
  console.log('✅ Cloudinary configured');
}

module.exports = { cloudinary, isConfigured };
