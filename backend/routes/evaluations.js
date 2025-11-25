const express = require('express');
const Bid = require('../models/Bid');
const AuditLog = require('../models/AuditLog');
const router = express.Router();

// Update bid evaluation
// Public for beginner usage
router.patch('/:bidId', async (req, res) => {
  try {
    const { bidId } = req.params;
    const evaluationData = req.body;
    
    console.log('[EVALUATION API] Updating bid evaluation:', bidId, evaluationData);
    
    // Map incoming fields for technical evaluation
    const update = {
      evaluatedAt: new Date().toISOString()
    };

    if (typeof evaluationData.technicalScore === 'number') {
      update.technicalScore = evaluationData.technicalScore;
    }
    if (typeof evaluationData.financialScore === 'number') {
      update.financialScore = evaluationData.financialScore;
      // If financial evaluation, map finance fields
      if (typeof evaluationData.budgetCompliance === 'string') {
        update.budgetCompliance = evaluationData.budgetCompliance;
      }
      if (typeof evaluationData.taxCompliance === 'string') {
        update.taxCompliance = evaluationData.taxCompliance;
      }
      if (typeof evaluationData.financialStrength === 'string') {
        update.financialStrength = evaluationData.financialStrength;
      }
    }
    if (typeof evaluationData.totalScore === 'number') {
      update.totalScore = evaluationData.totalScore;
    }
    if (typeof evaluationData.comments === 'string') {
      // Route comments to the right field depending on evaluation type
      if (typeof evaluationData.financialScore === 'number') {
        update.financialComments = evaluationData.comments;
      } else {
        update.technicalComments = evaluationData.comments;
      }
    }
    if (typeof evaluationData.status === 'string') {
      update.status = evaluationData.status;
    }
    if (typeof evaluationData.technicalStatus === 'string') {
      update.technicalStatus = evaluationData.technicalStatus;
    }

    const updatedBid = await Bid.findByIdAndUpdate(bidId, update, { new: true });
    
    if (!updatedBid) {
      return res.status(404).json({ 
        success: false, 
        message: 'Bid not found' 
      });
    }
    
    try { await AuditLog.create({ action: 'evaluation.update', actorId: req.user?._id, actorRole: req.user?.role, entityType: 'Bid', entityId: String(updatedBid._id), changes: evaluationData, ip: req.ip }); } catch (e) {}
    res.json({ 
      success: true, 
      message: 'Bid evaluation updated successfully', 
      data: updatedBid 
    });
  } catch (error) {
    console.error('[EVALUATION API] Error updating evaluation:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error updating evaluation', 
      error: error.message 
    });
  }
});

// Get bid evaluation details
router.get('/:bidId', async (req, res) => {
  try {
    const { bidId } = req.params;
    
    const bid = await Bid.findById(bidId).populate('tender', 'title description budget');
    
    if (!bid) {
      return res.status(404).json({ 
        success: false, 
        message: 'Bid not found' 
      });
    }
    
    res.json({ 
      success: true, 
      data: bid 
    });
  } catch (error) {
    console.error('[EVALUATION API] Error fetching bid:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching bid', 
      error: error.message 
    });
  }
});

module.exports = router;


