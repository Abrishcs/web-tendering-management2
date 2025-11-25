const express = require('express');
const Complaint = require('../models/Complaint');
const AuditLog = require('../models/AuditLog');
const { protect, authorize } = require('../middleware/auth');
const router = express.Router();

// Get all complaints (for admin)
router.get('/', protect, authorize('admin'), async (req, res) => {
  try {
    const complaints = await Complaint.find().sort({ submittedAt: -1 });
    res.json({ success: true, data: complaints });
  } catch (error) {
    console.error('[COMPLAINT API] Error fetching complaints:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching complaints', 
      error: error.message 
    });
  }
});

// Submit new complaint
router.post('/', protect, authorize('bidder'), async (req, res) => {
  try {
    const complaintData = req.body;
    console.log('[COMPLAINT API] Creating complaint:', complaintData);
    
    const complaint = new Complaint(complaintData);
    await complaint.save();
    
    try { await AuditLog.create({ action: 'complaint.create', actorId: req.user?._id, actorRole: req.user?.role, entityType: 'Complaint', entityId: String(complaint._id), changes: complaintData, ip: req.ip }); } catch (e) {}
    res.json({ 
      success: true, 
      message: 'Complaint submitted successfully', 
      data: complaint 
    });
  } catch (error) {
    console.error('[COMPLAINT API] Error creating complaint:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error submitting complaint', 
      error: error.message 
    });
  }
});

// Update complaint (admin response)
router.patch('/:complaintId', protect, authorize('admin'), async (req, res) => {
  try {
    const { complaintId } = req.params;
    const { adminResponse, status } = req.body;
    
    console.log('[COMPLAINT API] Updating complaint:', complaintId, { adminResponse, status });
    
    const updatedComplaint = await Complaint.findByIdAndUpdate(
      complaintId,
      {
        adminResponse,
        status: status || 'under_review',
        respondedAt: new Date()
      },
      { new: true }
    );
    
    if (!updatedComplaint) {
      return res.status(404).json({ 
        success: false, 
        message: 'Complaint not found' 
      });
    }
    
    try { await AuditLog.create({ action: 'complaint.update', actorId: req.user?._id, actorRole: req.user?.role, entityType: 'Complaint', entityId: String(updatedComplaint._id), changes: { adminResponse, status }, ip: req.ip }); } catch (e) {}
    res.json({ 
      success: true, 
      message: 'Complaint updated successfully', 
      data: updatedComplaint 
    });
  } catch (error) {
    console.error('[COMPLAINT API] Error updating complaint:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error updating complaint', 
      error: error.message 
    });
  }
});

module.exports = router;
