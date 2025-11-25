const mongoose = require('mongoose');

const evaluationSchema = new mongoose.Schema(
  {
    tender: { type: mongoose.Schema.Types.ObjectId, ref: 'Tender', required: true },
    bid: { type: mongoose.Schema.Types.ObjectId, ref: 'Bid', required: true },
    evaluatorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    technicalScore: { type: Number, default: 0 },
    financialScore: { type: Number, default: 0 },
    comments: { type: String, default: '' },
    status: { type: String, enum: ['pending', 'under_review', 'completed'], default: 'pending' },
    evaluatedAt: { type: Date }
  },
  { timestamps: true }
);

evaluationSchema.index({ tender: 1, bid: 1 }, { unique: true });

module.exports = mongoose.model('Evaluation', evaluationSchema);


