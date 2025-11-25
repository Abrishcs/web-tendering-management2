const express = require('express');
const Bid = require('../models/Bid');
const AuditLog = require('../models/AuditLog');
const router = express.Router();

// List all bids
// Public list (simplified)
router.get('/', async (req, res) => {
  try {
    const bids = await Bid.find().populate('tender', 'title');
    res.json({ success: true, data: bids });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

// Place new bid
// Public create (simplified for beginner usage)
router.post('/', async (req, res) => {
  console.log('[BID API] Received bid payload:', req.body); // DEBUG LOG
  try {
    const payload = { ...req.body };
    const bid = await Bid.create(payload);
    try {
      await AuditLog.create({
        action: 'bid.create',
        actorId: req.user?._id,
        actorRole: req.user?.role,
        entityType: 'Bid',
        entityId: String(bid._id),
        changes: payload,
        ip: req.ip
      });
    } catch (e) { /* non-blocking */ }
    res.status(201).json({ success: true, message: 'Bid placed', data: bid });
  } catch (err) {
    console.error('[BID API] Error:', err.message); // DEBUG LOG
    res.status(400).json({ success: false, message: 'Error placing bid', error: err.message });
  }
});

module.exports = router;