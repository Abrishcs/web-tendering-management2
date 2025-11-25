const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    tender: { type: mongoose.Schema.Types.ObjectId, ref: 'Tender' },
    rating: { type: Number, min: 1, max: 5, default: 5 },
    message: { type: String, default: '' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Feedback', feedbackSchema);


