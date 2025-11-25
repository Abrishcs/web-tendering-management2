import mongoose from 'mongoose';
import Tender from './models/Tender.js';

const uri = 'mongodb://localhost:27017/wsutendering';

try {
  await mongoose.connect(uri, { useNewUrlParser: true, useUnifiedTopology: true });
  console.log('✅ Connected to MongoDB');
  
  const tenders = await Tender.find();
  console.log(`Found ${tenders.length} tenders`);
  
  let updated = 0;
  for (const tender of tenders) {
    if (!tender.documents || tender.documents.length === 0) {
      tender.documents = [
        { name: 'Bid Submission Form.pdf', type: 'application/pdf', size: '2.5', uploadDate: new Date().toISOString(), uploadedBy: 'System' },
        { name: 'Technical Specifications.docx', type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', size: '1.8', uploadDate: new Date().toISOString(), uploadedBy: 'System' },
        { name: 'Terms and Conditions.pdf', type: 'application/pdf', size: '0.5', uploadDate: new Date().toISOString(), uploadedBy: 'System' }
      ];
      await tender.save();
      updated++;
      console.log(`✅ Added docs to: ${tender.title}`);
    }
  }
  
  console.log(`\n✅ Done! Updated ${updated} tenders`);
  process.exit(0);
} catch (err) {
  console.error('❌ Error:', err);
  process.exit(1);
}







