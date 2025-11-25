const express = require('express');
const { Notification } = require('../utils/notification');
const { protect, authorize } = require('../middleware/auth');
const router = express.Router();

// Get all notifications
router.get('/', protect, authorize('admin', 'purchasing_officer'), async (req, res) => {
  try {
    const notifications = await Notification.find()
      .sort({ createdAt: -1 })
      .limit(100);
    
    res.json({ success: true, data: notifications });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error fetching notifications', error: err.message });
  }
});

// Get unread notifications count
router.get('/unread/count', protect, authorize('admin', 'purchasing_officer'), async (req, res) => {
  try {
    const count = await Notification.countDocuments({ read: false });
    res.json({ success: true, count });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error counting notifications', error: err.message });
  }
});

// Mark notification as read
router.post('/:notificationId/read', protect, authorize('admin', 'purchasing_officer'), async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.notificationId);
    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }
    
    notification.read = true;
    notification.readAt = new Date();
    await notification.save();
    
    res.json({ success: true, message: 'Notification marked as read', data: notification });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error updating notification', error: err.message });
  }
});

// Mark all notifications as read
router.post('/read-all', protect, authorize('admin', 'purchasing_officer'), async (req, res) => {
  try {
    await Notification.updateMany(
      { read: false },
      { read: true, readAt: new Date() }
    );
    
    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error updating notifications', error: err.message });
  }
});

module.exports = router;







