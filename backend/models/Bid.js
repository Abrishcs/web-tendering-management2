const mongoose = require('mongoose');

const bidSchema = new mongoose.Schema({
  tender: { type: mongoose.Schema.Types.ObjectId, ref: 'Tender', required: true },
  bidderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  bidderName: { type: String, required: true },
  proposedAmount: { type: Number, required: true },
  currency: { type: String, default: 'ETB' },
  status: { type: String, enum: ['submitted', 'under_review', 'evaluated', 'awarded', 'rejected', 'under_financial_review', 'financially_approved'], default: 'submitted' },
  technicalStatus: { type: String, enum: ['pending', 'technical_pass', 'technical_fail'], default: 'pending' },
  technicalScore: { type: Number, default: 0 },
  financialScore: { type: Number, default: 0 },
  totalScore: { type: Number, default: 0 },
  technicalComments: { type: String, default: '' },
  // Financial review fields
  budgetCompliance: { type: String, enum: ['compliant', 'minor_issues', 'non_compliant', ''], default: '' },
  taxCompliance: { type: String, enum: ['compliant', 'non_compliant', ''], default: '' },
  financialStrength: { type: String, enum: ['excellent', 'strong', 'moderate', 'weak', ''], default: '' },
  financialComments: { type: String, default: '' },
  evaluatedAt: { type: Date },
  submittedAt: { type: Date, default: Date.now }
});

bidSchema.index({ tender: 1, bidderId: 1 });

module.exports = mongoose.model('Bid', bidSchema);


