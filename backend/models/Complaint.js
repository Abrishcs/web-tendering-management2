const mongoose = require('mongoose');

const complaintSchema = new mongoose.Schema({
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
  subject: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  category: {
    type: String,
    enum: ['general', 'tender_process', 'evaluation', 'payment', 'technical'],
    default: 'general'
  },
  tenderId: {
    type: String,
    default: ''
  },
  status: {
    type: String,
    enum: ['pending', 'under_review', 'resolved', 'rejected'],
    default: 'pending'
  },
  adminResponse: {
    type: String,
    default: ''
  },
  respondedAt: {
    type: Date
  },
  submittedAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Complaint', complaintSchema);
