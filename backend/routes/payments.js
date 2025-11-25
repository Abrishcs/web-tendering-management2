const express = require('express');
const Payment = require('../models/Payment');
const AuditLog = require('../models/AuditLog');
const { protect, authorize } = require('../middleware/auth');
const { initiateTelebirrPayment, verifyTelebirrPayment, handleTelebirrCallback } = require('../utils/telebirr');
const { initializeChapaPayment, verifyChapaPayment, handleChapaCallback } = require('../utils/chapa');
const router = express.Router();

// Get all payments
router.get('/', protect, authorize('admin', 'finance_officer', 'purchasing_officer'), async (req, res) => {
  try {
    const payments = await Payment.find().sort({ submittedAt: -1 });
    res.json({ success: true, data: payments });
  } catch (error) {
    console.error('[PAYMENT API] Error fetching payments:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching payments', 
      error: error.message 
    });
  }
});

// Submit new payment
router.post('/', protect, authorize('bidder'), async (req, res) => {
  try {
    const paymentData = req.body;
    console.log('[PAYMENT API] Creating payment:', paymentData);
    
    const payment = new Payment(paymentData);
    await payment.save();
    
    try { await AuditLog.create({ action: 'payment.create', actorId: req.user?._id, actorRole: req.user?.role, entityType: 'Payment', entityId: String(payment._id), changes: paymentData, ip: req.ip }); } catch (e) {}
    res.json({ 
      success: true, 
      message: 'Payment submitted successfully', 
      data: payment 
    });
  } catch (error) {
    console.error('[PAYMENT API] Error creating payment:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error submitting payment', 
      error: error.message 
    });
  }
});

// Update payment (finance officer approval)
router.patch('/:paymentId', protect, authorize('finance_officer'), async (req, res) => {
  try {
    const { paymentId } = req.params;
    const { financeOfficerResponse, status, transactionId } = req.body;
    
    console.log('[PAYMENT API] Updating payment:', paymentId, { financeOfficerResponse, status, transactionId });
    
    const updatedPayment = await Payment.findByIdAndUpdate(
      paymentId,
      {
        financeOfficerResponse,
        status: status || 'approved',
        transactionId,
        processedAt: new Date()
      },
      { new: true }
    );
    
    if (!updatedPayment) {
      return res.status(404).json({ 
        success: false, 
        message: 'Payment not found' 
      });
    }
    
    try { await AuditLog.create({ action: 'payment.update', actorId: req.user?._id, actorRole: req.user?.role, entityType: 'Payment', entityId: String(updatedPayment._id), changes: { financeOfficerResponse, status, transactionId }, ip: req.ip }); } catch (e) {}
    res.json({ 
      success: true, 
      message: 'Payment updated successfully', 
      data: updatedPayment 
    });
  } catch (error) {
    console.error('[PAYMENT API] Error updating payment:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error updating payment', 
      error: error.message 
    });
  }
});

// Verify payment for document download
router.get('/verify-document-access/:tenderId', protect, authorize('bidder'), async (req, res) => {
  try {
    const { tenderId } = req.params;
    const bidderId = req.user._id.toString();

    // Check if bidder has approved payment for document download fee
    const payment = await Payment.findOne({
      bidderId,
      tenderId,
      purpose: 'document_download_fee',
      status: 'approved'
    });

    if (payment) {
      return res.json({
        success: true,
        hasAccess: true,
        message: 'Payment verified. You can download documents.',
        paymentDate: payment.processedAt || payment.submittedAt
      });
    }

    // Check if there's a pending payment
    const pendingPayment = await Payment.findOne({
      bidderId,
      tenderId,
      purpose: 'document_download_fee',
      status: 'pending'
    });

    return res.json({
      success: true,
      hasAccess: false,
      requiresPayment: true,
      amount: 50, // Minimum 50 ETB
      pendingPayment: pendingPayment ? pendingPayment._id : null,
      message: 'Payment required to download documents'
    });
  } catch (error) {
    console.error('[PAYMENT API] Error verifying document access:', error);
    res.status(500).json({
      success: false,
      message: 'Error verifying payment',
      error: error.message
    });
  }
});

// Initiate Telebirr payment for document download
router.post('/initiate-telebirr', protect, authorize('bidder'), async (req, res) => {
  try {
    const { tenderId, phoneNumber } = req.body;
    const amount = 50; // Minimum 50 ETB for document download

    if (!tenderId) {
      return res.status(400).json({
        success: false,
        message: 'Tender ID is required'
      });
    }

    if (!phoneNumber || phoneNumber.length < 10) {
      return res.status(400).json({
        success: false,
        message: 'Valid phone number is required for Telebirr payment'
      });
    }

    // Generate unique transaction number
    const outTradeNo = `DOC-${tenderId}-${req.user._id}-${Date.now()}`;

    // Create payment record
    const payment = new Payment({
      bidderId: req.user._id.toString(),
      bidderEmail: req.user.email,
      bidderName: req.user.profile?.fullName || req.user.email,
      amount,
      purpose: 'document_download_fee',
      tenderId,
      paymentMethod: 'telebirr',
      description: `Document download fee for tender: ${tenderId}`,
      status: 'pending',
      transactionId: outTradeNo
    });

    await payment.save();

    // Initiate Telebirr payment
    const telebirrResponse = await initiateTelebirrPayment({
      outTradeNo,
      totalAmount: amount,
      subject: `Document Download Fee - Tender ${tenderId}`,
      phoneNumber
    });

    if (!telebirrResponse.success) {
      return res.status(400).json({
        success: false,
        message: telebirrResponse.msg || 'Failed to initiate Telebirr payment'
      });
    }

    try {
      await AuditLog.create({
        action: 'payment.initiate',
        actorId: req.user._id,
        actorRole: req.user.role,
        entityType: 'Payment',
        entityId: String(payment._id),
        changes: { method: 'telebirr', amount, tenderId },
        ip: req.ip
      });
    } catch (e) {}

    res.json({
      success: true,
      message: 'Telebirr payment initiated',
      data: {
        paymentId: payment._id,
        paymentUrl: telebirrResponse.data.paymentUrl,
        qrCode: telebirrResponse.data.qrCode,
        outTradeNo,
        amount
      }
    });
  } catch (error) {
    console.error('[PAYMENT API] Error initiating Telebirr payment:', error);
    res.status(500).json({
      success: false,
      message: 'Error initiating payment',
      error: error.message
    });
  }
});

// Telebirr payment callback/webhook
router.post('/telebirr/callback', async (req, res) => {
  try {
    const callbackData = req.body;
    console.log('[PAYMENT API] Telebirr callback received:', callbackData);

    // Handle callback
    const processedCallback = handleTelebirrCallback(callbackData);

    // Update payment status
    const payment = await Payment.findOne({
      transactionId: processedCallback.outTradeNo
    });

    if (payment) {
      if (processedCallback.status === 'SUCCESS') {
        // Set status to 'pending' first - requires finance officer approval
        // Only auto-approve if it's not a document_download_fee
        if (payment.purpose === 'document_download_fee') {
          payment.status = 'pending'; // Finance officer must approve
          payment.transactionId = processedCallback.tradeNo || payment.transactionId;
        } else {
          payment.status = 'approved';
          payment.processedAt = new Date(processedCallback.transactionTime);
        }
        await payment.save();

        try {
          await AuditLog.create({
            action: 'payment.approved',
            actorId: payment.bidderId,
            actorRole: 'bidder',
            entityType: 'Payment',
            entityId: String(payment._id),
            changes: { status: 'approved', telebirrTradeNo: processedCallback.tradeNo },
            ip: req.ip
          });
        } catch (e) {}
      } else if (processedCallback.status === 'FAILED') {
        payment.status = 'rejected';
        await payment.save();
      }
    }

    // Return success response to Telebirr
    res.json({ success: true, code: '00000', msg: 'SUCCESS' });
  } catch (error) {
    console.error('[PAYMENT API] Error processing Telebirr callback:', error);
    res.status(500).json({
      success: false,
      code: '50000',
      msg: 'Internal server error'
    });
  }
});

// Verify Telebirr payment status
router.get('/telebirr/verify/:transactionId', protect, authorize('bidder'), async (req, res) => {
  try {
    const { transactionId } = req.params;

    // First check our database
    const payment = await Payment.findOne({ transactionId });

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }

    // If already approved, return immediately
    if (payment.status === 'approved') {
      return res.json({
        success: true,
        status: 'approved',
        payment: payment
      });
    }

    // Verify with Telebirr API
    const verification = await verifyTelebirrPayment(transactionId);

    if (verification.success && verification.data.status === 'SUCCESS') {
      // For document download fees, keep as pending until finance officer approves
      if (payment.purpose === 'document_download_fee' && payment.status !== 'approved') {
        payment.status = 'pending'; // Awaiting finance officer approval
        payment.transactionId = verification.data.tradeNo || payment.transactionId;
      } else if (payment.status !== 'approved') {
        payment.status = 'approved';
        payment.processedAt = new Date(verification.data.transactionTime);
        payment.transactionId = verification.data.tradeNo || payment.transactionId;
      }
      await payment.save();

      try {
        await AuditLog.create({
          action: 'payment.verified',
          actorId: req.user._id,
          actorRole: req.user.role,
          entityType: 'Payment',
          entityId: String(payment._id),
          changes: { status: 'approved' },
          ip: req.ip
        });
      } catch (e) {}
    }

    res.json({
      success: true,
      status: payment.status,
      payment: payment,
      telebirrStatus: verification.data?.status
    });
  } catch (error) {
    console.error('[PAYMENT API] Error verifying Telebirr payment:', error);
    res.status(500).json({
      success: false,
      message: 'Error verifying payment',
      error: error.message
    });
  }
});

// Initiate Chapa payment for document download
router.post('/initiate-chapa', protect, authorize('bidder'), async (req, res) => {
  try {
    const { tenderId, phoneNumber, email, firstName, lastName } = req.body;
    const amount = 50; // Minimum 50 ETB for document download

    if (!tenderId) {
      return res.status(400).json({
        success: false,
        message: 'Tender ID is required'
      });
    }

    // Generate unique transaction reference
    const tx_ref = `DOC-${tenderId}-${req.user._id}-${Date.now()}`;

    // Create payment record
    const payment = new Payment({
      bidderId: req.user._id.toString(),
      bidderEmail: email || req.user.email,
      bidderName: `${firstName || req.user.profile?.fullName?.split(' ')[0] || 'Customer'} ${lastName || req.user.profile?.fullName?.split(' ')[1] || ''}`.trim(),
      amount,
      purpose: 'document_download_fee',
      tenderId,
      paymentMethod: 'chapa',
      description: `Document download fee for tender: ${tenderId}`,
      status: 'pending',
      transactionId: tx_ref
    });

    await payment.save();

    // Initialize Chapa payment
    const chapaResponse = await initializeChapaPayment({
      tx_ref,
      amount,
      currency: 'ETB',
      email: email || req.user.email,
      first_name: firstName || req.user.profile?.fullName?.split(' ')[0] || 'Customer',
      last_name: lastName || req.user.profile?.fullName?.split(' ')[1] || 'User',
      phone_number: phoneNumber || '',
      callback_url: `${req.protocol}://${req.get('host')}/api/payments/chapa/callback`,
      return_url: `${req.protocol}://${req.get('host')}/payment-success?tenderId=${tenderId}`
    });

    if (!chapaResponse.success) {
      return res.status(400).json({
        success: false,
        message: chapaResponse.message || 'Failed to initialize Chapa payment'
      });
    }

    try {
      await AuditLog.create({
        action: 'payment.initiate',
        actorId: req.user._id,
        actorRole: req.user.role,
        entityType: 'Payment',
        entityId: String(payment._id),
        changes: { method: 'chapa', amount, tenderId },
        ip: req.ip
      });
    } catch (e) {}

    res.json({
      success: true,
      message: 'Chapa payment initialized successfully',
      data: {
        paymentId: payment._id,
        checkout_url: chapaResponse.data.checkout_url,
        tx_ref: tx_ref,
        amount
      }
    });
  } catch (error) {
    console.error('[PAYMENT API] Error initiating Chapa payment:', error);
    res.status(500).json({
      success: false,
      message: 'Error initiating payment',
      error: error.message
    });
  }
});

// Chapa payment callback/webhook
router.post('/chapa/callback', async (req, res) => {
  try {
    const callbackData = req.body;
    console.log('[PAYMENT API] Chapa callback received:', callbackData);

    // Handle callback
    const processedCallback = handleChapaCallback(callbackData);

    // Update payment status
    const payment = await Payment.findOne({
      transactionId: processedCallback.tx_ref
    });

    if (payment) {
      if (processedCallback.status === 'successful') {
        // For document download fees, set to pending - requires finance officer approval
        if (payment.purpose === 'document_download_fee') {
          payment.status = 'pending'; // Finance officer must approve
        } else {
          payment.status = 'approved';
          payment.processedAt = new Date(processedCallback.updated_at || Date.now());
        }
        await payment.save();

        try {
          await AuditLog.create({
            action: 'payment.approved',
            actorId: payment.bidderId,
            actorRole: 'bidder',
            entityType: 'Payment',
            entityId: String(payment._id),
            changes: { status: 'approved', chapaTxRef: processedCallback.tx_ref },
            ip: req.ip
          });
        } catch (e) {}
      } else if (processedCallback.status === 'failed') {
        payment.status = 'rejected';
        await payment.save();
      }
    }

    // Return success response to Chapa
    res.json({ success: true, status: 'success' });
  } catch (error) {
    console.error('[PAYMENT API] Error processing Chapa callback:', error);
    res.status(500).json({
      success: false,
      status: 'error',
      message: 'Internal server error'
    });
  }
});

// Verify Chapa payment status
router.get('/chapa/verify/:tx_ref', protect, authorize('bidder'), async (req, res) => {
  try {
    const { tx_ref } = req.params;

    // First check our database
    const payment = await Payment.findOne({ transactionId: tx_ref });

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }

    // If already approved, return immediately
    if (payment.status === 'approved') {
      return res.json({
        success: true,
        status: 'approved',
        payment: payment
      });
    }

    // Verify with Chapa API
    const verification = await verifyChapaPayment(tx_ref);

    if (verification.success && verification.data.status === 'successful') {
      // For document download fees, keep as pending until finance officer approves
      if (payment.purpose === 'document_download_fee' && payment.status !== 'approved') {
        payment.status = 'pending'; // Awaiting finance officer approval
      } else if (payment.status !== 'approved') {
        payment.status = 'approved';
        payment.processedAt = new Date(verification.data.updated_at || Date.now());
      }
      await payment.save();

      try {
        await AuditLog.create({
          action: 'payment.verified',
          actorId: req.user._id,
          actorRole: req.user.role,
          entityType: 'Payment',
          entityId: String(payment._id),
          changes: { status: 'approved' },
          ip: req.ip
        });
      } catch (e) {}
    }

    res.json({
      success: true,
      status: payment.status,
      payment: payment,
      chapaStatus: verification.data?.status
    });
  } catch (error) {
    console.error('[PAYMENT API] Error verifying Chapa payment:', error);
    res.status(500).json({
      success: false,
      message: 'Error verifying payment',
      error: error.message
    });
  }
});

module.exports = router;
