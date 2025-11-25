const nodemailer = require('nodemailer');

const host = process.env.SMTP_HOST || 'smtp.gmail.com';
const port = Number(process.env.SMTP_PORT || 465);
const secure = String(process.env.SMTP_SECURE || 'true') === 'true';
const user = process.env.SMTP_USER;
const pass = process.env.SMTP_PASS;

let transporter = null;

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({ host, port, secure, auth: { user, pass } });
  }
  return transporter;
}

async function sendEmail({ to, subject, html, text }) {
  if (!user || !pass) {
    console.warn('[email] SMTP not configured; skipping email to', to);
    return;
  }
  const mailer = getTransporter();
  await mailer.sendMail({
    from: process.env.SYSTEM_FROM || user,
    to: Array.isArray(to) ? to.join(',') : to,
    subject,
    text: text || '',
    html: html || text || '',
  });
}

module.exports = { sendEmail };






