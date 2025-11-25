const mongoose = require('mongoose');

/**
 * Document Schema with Privacy Support
 * - bidderId: ObjectId reference to User who uploaded (for privacy)
 * - uploadedBy: String name/email for display
 * - Privacy rules:
 *   - Before tender closing: only the bidder who uploaded can see
 *   - After tender closing: visible to all (admin, committee, etc.)
 */
const documentSchema = new mongoose.Schema({
  tenderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tender',
    required: false,
    default: null
  },
  bidderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false, // Optional - only required for bidder-uploaded documents
    default: null // null = public document (uploaded by admin/officer)
  },
  name: {
    type: String,
    required: true
  },
  type: {
    type: String,
    required: true
  },
  size: {
    type: Number,
    required: true
  },
  url: {
    type: String,
    required: true
  },
  description: {
    type: String,
    default: ''
  },
  uploadedBy: {
    type: String,
    required: true
  },
  uploadedAt: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

module.exports = mongoose.model('Document', documentSchema);
