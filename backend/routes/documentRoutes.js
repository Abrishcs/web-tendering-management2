const express = require('express');
const upload = require('../middleware/upload');
const Document = require('../models/Document');
const path = require('path');
const fs = require('fs');
const { cloudinary, isConfigured } = require('../config/cloudinary');

const router = express.Router();

router.post('/upload', upload.single('file'), async (req, res) => {
  try {
    // Determine local path and public URL for the uploaded file
    let fileUrl = null;
    let localPath = null;
    if (req.file) {
      localPath = req.file.path || path.join(__dirname, '..', 'uploads', req.file.filename || '');
      // default local URL
      const localUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
      fileUrl = localUrl;

      // If Cloudinary configured, attempt to upload the saved file to Cloudinary at runtime
      if (isConfigured && fs.existsSync(localPath)) {
        try {
          const uploadResult = await cloudinary.uploader.upload(localPath, { resource_type: 'auto', folder: 'tenders' });
          if (uploadResult && (uploadResult.secure_url || uploadResult.url)) {
            fileUrl = uploadResult.secure_url || uploadResult.url;
            // remove local file after successful cloud upload
            try { fs.unlinkSync(localPath); } catch (e) { /* ignore unlink errors */ }
          }
        } catch (cloudErr) {
          // Cloudinary failed (could be stale request or network); keep local file and log the error
          console.error('Cloudinary upload failed, falling back to local file:', cloudErr && cloudErr.message ? cloudErr.message : cloudErr);
        }
      }
    }

    // Always persist a Document record (tenderId may be null for pre-creation uploads)
    const newDoc = new Document({
      tenderId: req.body.tenderId || null,
      bidderId: req.body.bidderId || null,
      name: (req.file && req.file.originalname) || req.body.name || 'document',
      type: (req.file && req.file.mimetype) || req.body.type || 'application/octet-stream',
      size: (req.file && req.file.size) || req.body.size || 0,
      url: fileUrl,
      description: req.body.description || '',
      uploadedBy: req.body.uploadedBy || 'Purchasing Officer',
      uploadedAt: new Date(),
    });

    await newDoc.save();
    return res.json({ message: 'File uploaded and recorded', fileUrl: newDoc.url, documentId: newDoc._id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
