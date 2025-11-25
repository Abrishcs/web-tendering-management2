const mongoose = require('mongoose');

// Notification Schema
const notificationSchema = new mongoose.Schema({
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: { 
    type: String, 
    enum: ['tender_opened', 'tender_closed', 'tender_extended', 'tender_cancelled', 'tender_advertised', 'document_uploaded', 'bid_submitted', 'complaint_submitted', 'payment_approved', 'system_alert'],
    required: true 
  },
  recipient: { type: String }, // email or 'all_bidders', 'all_users', etc.
  tenderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tender' },
  read: { type: Boolean, default: false },
  readAt: { type: Date }
}, { timestamps: true });

const Notification = mongoose.connection.models.Notification || 
  mongoose.model('Notification', notificationSchema);

/**
 * Generate notification for tender operations
 */
async function generateNotification(type, title, message, recipient = 'all_bidders', tenderId = null) {
  try {
    const notification = await Notification.create({
      title,
      message,
      type,
      recipient,
      tenderId,
      read: false
    });
    
    console.log(`✅ Notification generated: ${title}`);
    return notification;
  } catch (error) {
    console.error('❌ Error generating notification:', error);
    return null;
  }
}

/**
 * Notification templates for different actions
 */
const notificationTemplates = {
  tender_opened: (tender) => ({
    title: `New Tender Opened: ${tender.title}`,
    message: `A new tender "${tender.title}" has been opened. Closing date: ${new Date(tender.closingDate).toLocaleDateString()}. Budget: ETB ${tender.budget?.toLocaleString()}.`
  }),
  
  tender_closed: (tender) => ({
    title: `Tender Closed: ${tender.title}`,
    message: `The tender "${tender.title}" has been closed. No more bids will be accepted.`
  }),
  
  tender_extended: (tender, newDate) => ({
    title: `Tender Deadline Extended: ${tender.title}`,
    message: `The deadline for tender "${tender.title}" has been extended to ${newDate}.`
  }),
  
  tender_cancelled: (tender, reason) => ({
    title: `Tender Cancelled: ${tender.title}`,
    message: `The tender "${tender.title}" has been cancelled. ${reason ? `Reason: ${reason}` : ''}`
  }),
  
  tender_advertised: (tender) => ({
    title: `New Tender Advertisement: ${tender.title}`,
    message: `A new tender advertisement has been posted: "${tender.title}".`
  }),
  
  document_uploaded: (tender, docName) => ({
    title: `New Document: ${tender.title}`,
    message: `A new document "${docName}" has been uploaded for tender "${tender.title}".`
  })
};

/**
 * Send notification when tender is opened
 */
async function notifyTenderOpened(tender) {
  const { title, message } = notificationTemplates.tender_opened(tender);
  return await generateNotification('tender_opened', title, message, 'all_bidders', tender._id);
}

/**
 * Send notification when tender is closed
 */
async function notifyTenderClosed(tender) {
  const { title, message } = notificationTemplates.tender_closed(tender);
  return await generateNotification('tender_closed', title, message, 'all_bidders', tender._id);
}

/**
 * Send notification when tender date is extended
 */
async function notifyTenderExtended(tender, newDate) {
  const { title, message } = notificationTemplates.tender_extended(tender, newDate);
  return await generateNotification('tender_extended', title, message, 'all_bidders', tender._id);
}

/**
 * Send notification when tender is cancelled
 */
async function notifyTenderCancelled(tender, reason) {
  const { title, message } = notificationTemplates.tender_cancelled(tender, reason);
  return await generateNotification('tender_cancelled', title, message, 'all_bidders', tender._id);
}

/**
 * Send notification when tender advertisement is posted
 */
async function notifyTenderAdvertised(tender) {
  const { title, message } = notificationTemplates.tender_advertised(tender);
  return await generateNotification('tender_advertised', title, message, 'all_bidders', tender._id);
}

/**
 * Send notification when document is uploaded
 */
async function notifyDocumentUploaded(tender, docName) {
  const { title, message } = notificationTemplates.document_uploaded(tender, docName);
  return await generateNotification('document_uploaded', title, message, 'all_bidders', tender._id);
}

module.exports = {
  Notification,
  generateNotification,
  notifyTenderOpened,
  notifyTenderClosed,
  notifyTenderExtended,
  notifyTenderCancelled,
  notifyTenderAdvertised,
  notifyDocumentUploaded
};







