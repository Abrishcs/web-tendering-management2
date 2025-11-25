const mongoose = require('mongoose');

// Direct MongoDB connection without model - simpler
async function addDocuments() {
  try {
    await mongoose.connect('mongodb://localhost:27017/wsutendering', {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    
    console.log('✅ Connected to MongoDB');
    
    // Get the database
    const db = mongoose.connection.db;
    
    // Get the tenders collection
    const tendersCollection = db.collection('tenders');
    
    // Find all tenders
    const tenders = await tendersCollection.find({}).toArray();
    console.log(`Found ${tenders.length} tenders`);
    
    let updated = 0;
    for (const tender of tenders) {
      // Check if tender already has documents
      if (!tender.documents || tender.documents.length === 0) {
        const sampleDocs = [
          {
            name: 'Bid Submission Form.pdf',
            type: 'application/pdf',
            size: '2.5',
            uploadDate: new Date().toISOString(),
            uploadedBy: 'System Admin'
          },
          {
            name: 'Technical Specifications.docx',
            type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            size: '1.8',
            uploadDate: new Date().toISOString(),
            uploadedBy: 'System Admin'
          },
          {
            name: 'Terms and Conditions.pdf',
            type: 'application/pdf',
            size: '0.5',
            uploadDate: new Date().toISOString(),
            uploadedBy: 'System Admin'
          }
        ];
        
        await tendersCollection.updateOne(
          { _id: tender._id },
          { $set: { documents: sampleDocs } }
        );
        
        updated++;
        console.log(`✅ Added documents to: "${tender.title}"`);
      } else {
        console.log(`ℹ️  "${tender.title}" already has ${tender.documents.length} documents`);
      }
    }
    
    console.log(`\n✅ Done! Updated ${updated} tenders`);
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

addDocuments();







