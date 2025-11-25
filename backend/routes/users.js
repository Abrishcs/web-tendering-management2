const express = require('express');
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const AuditLog = require('../models/AuditLog');
const { protect, authorize } = require('../middleware/auth');
const { sendEmail } = require('../utils/email');
const router = express.Router();

// Public: Login
router.post('/login', async (req, res) => {
  try {
    const { email, username, password } = req.body || {};

    if (!password || (!email && !username)) {
      return res.status(400).json({ success: false, message: 'email or username and password are required' });
    }

    // Find by email or username
    const user = await User.findOne(
      email ? { email } : { username }
    );

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Only allow login for active internal users or approved bidders
    const isAllowed = user.status === 'active' || user.status === 'approved';
    if (!isAllowed) {
      return res.status(403).json({ success: false, message: `Account status '${user.status}' is not allowed to log in` });
    }

    // Issue JWT
    const payload = { id: user._id, role: user.role };
    const token = jwt.sign(payload, process.env.JWT_SECRET || 'your-secret-key-change-in-production', { expiresIn: '7d' });

    // Update last login asynchronously (do not block response)
    try { await User.findByIdAndUpdate(user._id, { lastLogin: new Date() }); } catch (e) {}

    return res.json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        user: {
          id: user._id,
          email: user.email,
          username: user.username,
          role: user.role,
          status: user.status,
          profile: user.profile
        }
      }
    });
  } catch (error) {
    console.error('[USER API] Login error:', error);
    return res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

// Get all users
router.get('/', protect, authorize('admin'), async (req, res) => {
  try {
    const users = await User.find().sort({ registeredAt: -1 });
    res.json({ success: true, data: users });
  } catch (error) {
    console.error('[USER API] Error fetching users:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching users', 
      error: error.message 
    });
  }
});

// Register new bidder
router.post('/register', async (req, res) => {
  try {
    const {
      companyName,
      contactPerson,
      email,
      phone,
      address,
      city,
      region,
      website,
      description,
      password
    } = req.body;

    console.log('[USER API] Registering bidder:', { email, companyName });

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ 
        success: false, 
        message: 'User with this email already exists' 
      });
    }

    // Hash password
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Generate unique username from email
    const baseUsername = email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '');
    let username = baseUsername;
    let usernameExists = await User.findOne({ username });
    let counter = 1;
    
    // Ensure username is unique
    while (usernameExists) {
      username = `${baseUsername}${counter}`;
      usernameExists = await User.findOne({ username });
      counter++;
    }

    // Create new user
    const newUser = new User({
      username,
      email,
      password: hashedPassword,
      role: 'bidder',
      status: 'pending', // Awaiting admin approval
      profile: {
        fullName: contactPerson,
        company: companyName,
        department: 'External Vendor',
        phone: phone || '',
        address: address || '',
        city: city || '',
        region: region || '',
        website: website || '',
        description: description || ''
        // businessLicense and taxId removed - no longer required
      }
    });

    await newUser.save();

    res.status(201).json({
      success: true,
      message: 'Registration submitted successfully. Awaiting admin approval.',
      data: {
        id: newUser._id,
        email: newUser.email,
        role: newUser.role,
        status: newUser.status
      }
    });
  } catch (error) {
    console.error('[USER API] Error registering bidder:', error);
    
    // Handle specific error types
    let errorMessage = error.message;
    let statusCode = 500;
    
    if (error.name === 'ValidationError') {
      statusCode = 400;
      const validationErrors = Object.values(error.errors).map(err => err.message).join(', ');
      errorMessage = `Validation error: ${validationErrors}`;
    } else if (error.code === 11000) {
      // Duplicate key error
      statusCode = 400;
      const field = Object.keys(error.keyPattern || {})[0] || 'email';
      if (field === 'username') {
        errorMessage = 'Registration failed due to username conflict. Please try again or contact support.';
      } else if (field === 'email') {
        errorMessage = 'An account with this email already exists.';
      } else {
        errorMessage = `A user with this ${field} already exists.`;
      }
    } else if (error.name === 'CastError') {
      statusCode = 400;
      errorMessage = `Invalid ${error.path}: ${error.value}`;
    }
    
    res.status(statusCode).json({ 
      success: false, 
      message: errorMessage,
      error: errorMessage
    });
  }
});

// Register new user (admin/internal)
router.post('/', protect, authorize('admin'), async (req, res) => {
  try {
    const incoming = req.body || {};
    console.log('[USER API] Creating user:', incoming);

    // Normalize role naming inconsistencies from frontend
    const roleMap = {
      purchase_officer: 'purchasing_officer'
    };
    const normalizedRole = roleMap[incoming.role] || incoming.role;

    // Check if user already exists
    const existingUser = await User.findOne({ email: incoming.email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists'
      });
    }

    // Ensure password exists
    if (!incoming.password || String(incoming.password).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password is required and must be at least 6 characters'
      });
    }

    // Hash password
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(incoming.password, saltRounds);

    // Generate unique username from email if not provided
    let username = incoming.username;
    if (!username) {
      const baseUsername = incoming.email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '');
      username = baseUsername;
      let usernameExists = await User.findOne({ username });
      let counter = 1;
      
      // Ensure username is unique
      while (usernameExists) {
        username = `${baseUsername}${counter}`;
        usernameExists = await User.findOne({ username });
        counter++;
      }
    }

    // Accept both flattened and properly nested profile structures
    const profile = incoming.profile || {
      fullName: incoming.fullName,
      company: incoming.company,
      department: incoming.department,
      phone: incoming.phone,
      address: incoming.address
    };

    // Basic validation for required profile fields
    if (!profile || !profile.fullName || !profile.company) {
      return res.status(400).json({
        success: false,
        message: 'Profile fullName and company are required'
      });
    }

    const user = new User({
      username,
      email: incoming.email,
      password: hashedPassword,
      role: normalizedRole,
      status: incoming.status || 'active',
      profile,
      registeredAt: incoming.registeredAt || new Date()
    });

    await user.save();
    try { await AuditLog.create({ action: 'user.create', actorId: req.user?._id, actorRole: req.user?.role, entityType: 'User', entityId: String(user._id), changes: { email: user.email, role: user.role }, ip: req.ip }); } catch (e) {}

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: {
        id: user._id,
        email: user.email,
        role: user.role,
        status: user.status
      }
    });
  } catch (error) {
    console.error('[USER API] Error creating user:', error);
    
    // Handle Mongoose validation errors
    let errorMessage = error.message;
    let statusCode = 500;
    
    if (error.name === 'ValidationError') {
      statusCode = 400;
      const validationErrors = Object.values(error.errors).map(err => err.message).join(', ');
      errorMessage = `Validation error: ${validationErrors}`;
    } else if (error.code === 11000) {
      // Duplicate key error
      statusCode = 400;
      const field = Object.keys(error.keyPattern || {})[0] || 'email';
      if (field === 'username') {
        errorMessage = 'Username conflict occurred. Please try again.';
      } else {
        errorMessage = `User with this ${field} already exists`;
      }
    } else if (error.name === 'CastError') {
      statusCode = 400;
      errorMessage = `Invalid ${error.path}: ${error.value}`;
    }
    
    res.status(statusCode).json({
      success: false,
      message: 'Error registering user',
      error: errorMessage
    });
  }
});

// Get pending bidder registrations
router.get('/pending', protect, authorize('admin'), async (req, res) => {
  try {
    const pendingUsers = await User.find({ 
      status: 'pending',
      role: 'bidder'
    }).sort({ registeredAt: -1 });
    
    res.json({ success: true, data: pendingUsers });
  } catch (error) {
    console.error('[USER API] Error fetching pending users:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching pending users', 
      error: error.message 
    });
  }
});

// Helper function to send approval email notification
async function sendApprovalEmail(user) {
  if (!user || user.role !== 'bidder' || !user.email) {
    return;
  }

  const companyName = user.profile?.company || user.profile?.fullName || 'Your Company';
  const fullName = user.profile?.fullName || 'Valued Bidder';
  
  const emailSubject = '🎉 Your Bidder Registration Has Been Approved!';
  
  const emailHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
          line-height: 1.6;
          color: #333;
          max-width: 600px;
          margin: 0 auto;
          padding: 20px;
          background-color: #f5f5f5;
        }
        .container {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          border-radius: 12px;
          padding: 30px;
          box-shadow: 0 10px 25px rgba(0,0,0,0.1);
        }
        .content {
          background: white;
          border-radius: 8px;
          padding: 30px;
          margin-top: 20px;
        }
        .header {
          text-align: center;
          color: white;
          margin-bottom: 20px;
        }
        .header h1 {
          margin: 0;
          font-size: 28px;
          font-weight: 700;
        }
        .icon {
          font-size: 64px;
          margin-bottom: 10px;
        }
        .greeting {
          font-size: 18px;
          color: #333;
          margin-bottom: 20px;
        }
        .message {
          color: #555;
          font-size: 16px;
          margin-bottom: 25px;
        }
        .highlight {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 20px;
          border-radius: 8px;
          margin: 25px 0;
          text-align: center;
          font-weight: 600;
        }
        .info-box {
          background: #f8f9fa;
          border-left: 4px solid #667eea;
          padding: 15px;
          margin: 20px 0;
          border-radius: 4px;
        }
        .button {
          display: inline-block;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 14px 30px;
          text-decoration: none;
          border-radius: 6px;
          font-weight: 600;
          margin: 20px 0;
          text-align: center;
        }
        .footer {
          text-align: center;
          color: #888;
          font-size: 14px;
          margin-top: 30px;
          padding-top: 20px;
          border-top: 1px solid #eee;
        }
        .company-details {
          background: #f8f9fa;
          padding: 15px;
          border-radius: 6px;
          margin: 15px 0;
        }
        .company-details strong {
          color: #667eea;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <div class="icon">✅</div>
          <h1>Registration Approved!</h1>
        </div>
        <div class="content">
          <div class="greeting">
            <strong>Dear ${fullName},</strong>
          </div>
          
          <div class="message">
            We are pleased to inform you that your bidder registration for <strong>${companyName}</strong> has been reviewed and <strong>approved</strong> by our administration team.
          </div>
          
          <div class="highlight">
            🎉 Your account is now active and ready to use!
          </div>
          
          <div class="info-box">
            <strong>What's Next?</strong><br>
            You can now log in to the WSU Tendering System and start participating in tender opportunities. Browse available tenders, submit bids, and track your applications all in one place.
          </div>
          
          <div style="text-align: center;">
            <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/login" class="button">
              Access Your Account
            </a>
          </div>
          
          <div class="company-details">
            <strong>Registration Details:</strong><br>
            Company: ${companyName}<br>
            Email: ${user.email}<br>
            Status: <strong style="color: #28a745;">Approved ✓</strong>
          </div>
          
          <div class="message">
            If you have any questions or need assistance, please don't hesitate to contact our support team.
          </div>
          
          <div class="footer">
            <p>Best regards,<br><strong>WSU Tendering System Administration</strong></p>
            <p style="font-size: 12px; color: #999;">
              This is an automated email. Please do not reply to this message.
            </p>
          </div>
        </div>
      </div>
    </body>
    </html>
  `;

  try {
    await sendEmail({
      to: user.email,
      subject: emailSubject,
      html: emailHtml
    });
    console.log(`[EMAIL] Approval notification sent to ${user.email}`);
  } catch (error) {
    console.error(`[EMAIL] Failed to send approval email to ${user.email}:`, error.message);
    // Don't throw - email failure shouldn't block the approval
  }
}

// Approve/reject bidder registration
router.patch('/:userId/approve', protect, authorize('admin'), async (req, res) => {
  try {
    const { userId } = req.params;
    const { status } = req.body; // 'approved' or 'rejected'
    
    console.log('[USER API] Approving/rejecting user:', userId, status);
    
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Status must be either "approved" or "rejected"' 
      });
    }

    // Get user before update to check if status is changing from pending
    const oldUser = await User.findById(userId);
    const wasPending = oldUser && oldUser.status === 'pending';

    const user = await User.findByIdAndUpdate(
      userId,
      { status },
      { new: true }
    );
    
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    // Send email notification if bidder is being approved
    if (status === 'approved' && user.role === 'bidder' && wasPending) {
      await sendApprovalEmail(user);
    }
    
    try { await AuditLog.create({ action: 'user.approval', actorId: req.user?._id, actorRole: req.user?.role, entityType: 'User', entityId: String(user._id), changes: { status }, ip: req.ip }); } catch (e) {}
    res.json({ 
      success: true, 
      message: `User ${status} successfully`,
      data: user 
    });
  } catch (error) {
    console.error('[USER API] Error approving/rejecting user:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Update user
router.patch('/:userId', protect, authorize('admin'), async (req, res) => {
  try {
    const { userId } = req.params;
    const updateData = { ...(req.body || {}) };
    
    console.log('[USER API] Updating user:', userId, updateData);
    
    // Get user before update to check if status is changing from pending to approved
    const oldUser = await User.findById(userId);
    const wasPending = oldUser && oldUser.status === 'pending';
    const isBeingApproved = updateData.status === 'approved';
    
    // If password provided, hash it securely before updating
    if (updateData.password) {
      const saltRounds = 10;
      try {
        const hashedPassword = await bcrypt.hash(updateData.password, saltRounds);
        updateData.password = hashedPassword;
      } catch (e) {
        return res.status(400).json({ success: false, message: 'Failed to hash password' });
      }
    }

    const updatedUser = await User.findByIdAndUpdate(userId, updateData, { new: true });
    
    if (!updatedUser) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }
    
    // Send email notification if bidder status changed from pending to approved
    if (isBeingApproved && wasPending && updatedUser.role === 'bidder') {
      await sendApprovalEmail(updatedUser);
    }
    
    try { await AuditLog.create({ action: 'user.update', actorId: req.user?._id, actorRole: req.user?.role, entityType: 'User', entityId: String(updatedUser._id), changes: updateData, ip: req.ip }); } catch (e) {}
    res.json({ 
      success: true, 
      message: 'User updated successfully', 
      data: updatedUser 
    });
  } catch (error) {
    console.error('[USER API] Error updating user:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error updating user', 
      error: error.message 
    });
  }
});

// Delete user
router.delete('/:userId', protect, authorize('admin'), async (req, res) => {
  try {
    const { userId } = req.params;
    
    console.log('[USER API] Deleting user:', userId);
    
    const deletedUser = await User.findByIdAndDelete(userId);
    
    if (!deletedUser) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }
    
    try { await AuditLog.create({ action: 'user.delete', actorId: req.user?._id, actorRole: req.user?.role, entityType: 'User', entityId: String(userId), ip: req.ip }); } catch (e) {}
    res.json({ 
      success: true, 
      message: 'User deleted successfully' 
    });
  } catch (error) {
    console.error('[USER API] Error deleting user:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error deleting user', 
      error: error.message 
    });
  }
});

module.exports = router;