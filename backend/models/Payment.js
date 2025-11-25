const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  bidderId: {
    type: String,
    required: true
  },
  bidderEmail: {
    type: String,
    required: true
  },
  bidderName: {
    type: String,
    required: true
  },
  amount: {
    type: Number,
    required: true
  },
  purpose: {
    type: String,
    enum: ['tender_fee', 'bid_bond', 'performance_bond', 'advance_payment', 'final_payment', 'penalty', 'document_download_fee'],
    required: true
  },
  tenderId: {
    type: String,
    default: ''
  },
  paymentMethod: {
    type: String,
    enum: ['bank_transfer', 'mobile_money', 'telebirr', 'chapa', 'cash', 'check'],
    required: true
  },
  description: {
    type: String,
    default: ''
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'completed'],
    default: 'pending'
  },
  transactionId: {
    type: String,
    default: ''
  },
  financeOfficerResponse: {
    type: String,
    default: ''
  },
  processedAt: {
    type: Date
  },
  submittedAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Payment', paymentSchema);
