const express = require('express');
const { sendEmail } = require('../utils/email');
const router = express.Router();

router.post('/', async (req, res) => {
  try {
    const to = req.body?.to || process.env.SMTP_USER;
    await sendEmail({ to, subject: 'WSU Tender Email Test', text: 'This is a test email from the backend.' });
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

module.exports = router;






