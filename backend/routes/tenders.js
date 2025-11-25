const express = require('express');
const Tender = require('../models/Tender');
const Document = require('../models/Document');
const router = express.Router();

// Get all tenders
router.get('/', async (req, res) => {
  try {
    const tenders = await Tender.find().sort({ createdAt: -1 });
    const now = new Date();
    const data = tenders.map(t => {
      const opening = new Date(t.openingDate);
      const closing = new Date(t.closingDate);
      let computedStatus = 'published';
      if (now < opening) computedStatus = 'upcoming';
      else if (now >= opening && now < closing) computedStatus = 'open';
      else if (now >= closing) computedStatus = 'closed';
      const json = t.toObject();
      json.status = computedStatus;
      return json;
    });
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

// Get single tender by ID
router.get('/:id', async (req, res) => {
  try {
    const tender = await Tender.findById(req.params.id);
    if (!tender) {
      return res.status(404).json({ success: false, message: 'Tender not found' });
    }
    
    const now = new Date();
    const opening = new Date(tender.openingDate);
    const closing = new Date(tender.closingDate);
    let computedStatus = 'published';
    if (now < opening) computedStatus = 'upcoming';
    else if (now >= opening && now < closing) computedStatus = 'open';
    else if (now >= closing) computedStatus = 'closed';
    
    const json = tender.toObject();
    json.status = computedStatus;
    
    res.json({ success: true, data: json });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

// Create a new tender
router.post('/', async (req, res) => {
  try {
    // All fields direct from frontend
    const documents = req.body.documents || [];
    const tenderPayload = { ...req.body };
    // Remove documents from payload stored separately on Document collection and inside Tender.documents
    delete tenderPayload.documents;

    const tender = await Tender.create({ ...tenderPayload, documents: documents.map(d => ({
      name: d.name,
      type: d.type,
      size: d.size,
      url: d.url,
      uploadDate: d.uploadDate,
      uploadedBy: d.uploadedBy
    })) });

    // Attach any pre-uploaded Document records (by documentId or by URL)
    for (const d of documents) {
      try {
        if (d.documentId) {
          await Document.findByIdAndUpdate(d.documentId, { tenderId: tender._id });
        } else if (d.url) {
          await Document.findOneAndUpdate({ url: d.url }, { tenderId: tender._id });
        }
      } catch (innerErr) {
        // ignore per-document association failures but log
        console.warn('Failed to associate document to tender:', innerErr.message || innerErr);
      }
    }

    res.status(201).json({ success: true, message: 'Tender created', data: tender });
  } catch (err) {
    res.status(400).json({ success: false, message: 'Error creating tender', error: err.message });
  }
});

module.exports = router;
 
// Helper to check if a tender is closed
function isTenderClosed(tender) {
  if (!tender) return false;
  const now = new Date();
  return now >= new Date(tender.closingDate);
}

// List tender documents with confidentiality: hidden until tender closes
router.get('/:tenderId/documents', async (req, res) => {
  try {
    const { tenderId } = req.params;
    const tender = await Tender.findById(tenderId);
    if (!tender) {
      return res.status(404).json({ success: false, message: 'Tender not found' });
    }

    if (!isTenderClosed(tender)) {
      // Before tender closes: return only public documents (uploaded by purchasing officers/admins)
      // Documents uploaded by bidders (have bidderId) remain hidden until tender closing.
      const publicDocs = await Document.find({ tenderId, bidderId: null }).sort({ uploadedAt: -1 });
      return res.json({ success: true, data: publicDocs });
    }

    // After tender closes: return all documents attached to the tender
    const docs = await Document.find({ tenderId }).sort({ uploadedAt: -1 });
    return res.json({ success: true, data: docs });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Error fetching documents', error: err.message });
  }
});

// Upload a tender document (by bidder) - only allowed before closing
router.post('/:tenderId/documents', async (req, res) => {
  try {
    const { tenderId } = req.params;
    const tender = await Tender.findById(tenderId);
    if (!tender) {
      return res.status(404).json({ success: false, message: 'Tender not found' });
    }

    if (isTenderClosed(tender)) {
      return res.status(400).json({ success: false, message: 'Tender is closed. Uploads are not allowed.' });
    }

    const { name, type, size, url, description, uploadedBy } = req.body || {};
    if (!name || !type || !size || !url || !uploadedBy) {
      return res.status(400).json({ success: false, message: 'name, type, size, url and uploadedBy are required' });
    }

    const doc = await Document.create({
      tenderId,
      name,
      type,
      size,
      url,
      description: description || '',
      uploadedBy
    });

    return res.status(201).json({ success: true, message: 'Document uploaded', data: doc });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Error uploading document', error: err.message });
  }
});