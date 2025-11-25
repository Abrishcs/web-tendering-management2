const mongoose = require('mongoose');

const tenderSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  category: { type: String, required: true },
  openingDate: { type: Date, required: true },
  closingDate: { type: Date, required: true },
  budget: { type: Number, required: true },
  status: { type: String, default: 'published' },
  documents: [{
    name: String,
    type: String,
    size: String,
    url: String,
    uploadDate: String,
    uploadedBy: String
  }]
}, { timestamps: true });

module.exports = mongoose.model('Tender', tenderSchema);


