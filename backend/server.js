const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const tenderRoutes = require('./routes/tenders');
const bidRoutes = require('./routes/bids');
const evaluationRoutes = require('./routes/evaluations');
const complaintRoutes = require('./routes/complaints');
const paymentRoutes = require('./routes/payments');
const userRoutes = require('./routes/users');
const notificationRoutes = require('./routes/notifications');
const documentRoutes = require('./routes/documentRoutes');
const testEmailRoutes = require('./routes/testEmail');

const app = express();
app.use(cors({
    origin: [
        'http://localhost:3000', 
        'http://10.0.2.2:5000', 
        'http://10.150.135.39:5000',
        'http://10.150.135.39:3000'
    ],
    credentials: true
}));
app.use(express.json());
const path = require('path');

// Connect to MongoDB - use wsutendering if no env var is set
const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/wsutendering';
mongoose.connect(uri, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => console.error('❌ MongoDB connection error:', err));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Backend is working!' });
});

// Tender endpoints
app.use('/api/tenders', tenderRoutes);
app.use('/api/bids', bidRoutes);
app.use('/api/evaluations', evaluationRoutes);
// Alias to avoid path typos
app.use('/api/evaluation', evaluationRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/users', userRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/test/email', testEmailRoutes);

// Serve uploaded files from /uploads when local-disk fallback is used
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Generic error handler — return JSON for errors (helps surface Cloudinary errors clearly)
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err && err.stack ? err.stack : err);
  res.status(500).json({ success: false, message: err?.message || 'Internal Server Error' });
});

// Auto-close expired tenders (runs every hour)
const { closeExpiredTenders } = require('./utils/tenderCron');
setInterval(async () => {
  try {
    await closeExpiredTenders();
  } catch (error) {
    console.error('Error in tender cron job:', error);
  }
}, 3600000); // Every hour (3600000 ms)

// Also run on server start
closeExpiredTenders().catch(err => console.error('Error running initial tender close check:', err));

const PORT = process.env.PORT || 5000;
app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Server running on port ${PORT} - accessible from network`);
    console.log('📅 Auto-close tender cron job is active (runs every hour)');
});