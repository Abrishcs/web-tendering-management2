const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema(
  {
    action: { type: String, required: true }, // e.g., user.create, tender.open, payment.approve
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    actorRole: { type: String },
    entityType: { type: String }, // User, Tender, Payment, Evaluation, Complaint, Bid, Document
    entityId: { type: String },
    changes: { type: Object },
    metadata: { type: Object },
    ip: { type: String }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

module.exports = mongoose.model('AuditLog', auditLogSchema);


