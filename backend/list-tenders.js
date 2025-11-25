const mongoose = require('mongoose');

async function listTenders() {
  try {
    await mongoose.connect('mongodb://localhost:27017/wsutendering', {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    
    console.log('✅ Connected to MongoDB');
    
    // Get the database
    const db = mongoose.connection.db;
    
    // List all collections
    const collections = await db.listCollections().toArray();
    console.log('Collections:', collections.map(c => c.name));
    
    // Check each possible collection
    for (const collectionName of collections.map(c => c.name)) {
      const collection = db.collection(collectionName);
      const count = await collection.countDocuments();
      console.log(`\nCollection: ${collectionName} - ${count} documents`);
      
      if (count > 0 && collectionName.toLowerCase().includes('tender')) {
        const sample = await collection.findOne();
        console.log('Sample document:', JSON.stringify(sample, null, 2));
        
        if (!sample.documents || sample.documents.length === 0) {
          console.log('\nAdding documents to all tenders...');
          const tenders = await collection.find({}).toArray();
          
          for (const tender of tenders) {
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
            
            await collection.updateOne(
              { _id: tender._id },
              { $set: { documents: sampleDocs } }
            );
            
            console.log(`✅ Added documents to: "${tender.title}"`);
          }
        }
      }
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

listTenders();







