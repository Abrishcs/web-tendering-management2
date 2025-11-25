const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

async function createTestUser() {
  try {
    // Use the same database connection pattern as your server
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/wsutendering';
    await mongoose.connect(uri, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('✅ Connected to database:', uri);

    const User = require('./models/User');

    // Test user credentials as specified
    const email = 'android@test.com';
    const password = '123456';
    const role = 'bidder';
    const status = 'active'; // Using 'active' so login works (also accepts 'approved')

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      console.log('⚠️  User already exists with email:', email);
      console.log('   Current status:', existingUser.status);
      console.log('   Current role:', existingUser.role);
      
      // Update the existing user to ensure correct password and status
      console.log('\n🔄 Updating existing user...');
      
      // Hash password using the same method as your routes (10 salt rounds)
      const hashedPassword = await bcrypt.hash(password, 10);
      
      // Generate username from email (same logic as registration route)
      const baseUsername = email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '');
      let username = baseUsername;
      let usernameExists = await User.findOne({ username, _id: { $ne: existingUser._id } });
      let counter = 1;
      
      // Ensure username is unique
      while (usernameExists) {
        username = `${baseUsername}${counter}`;
        usernameExists = await User.findOne({ username, _id: { $ne: existingUser._id } });
        counter++;
      }

      // Update user with correct password, status, and role
      existingUser.password = hashedPassword;
      existingUser.status = status;
      existingUser.role = role;
      existingUser.username = username;
      
      // Ensure required profile fields exist
      if (!existingUser.profile || !existingUser.profile.fullName) {
        existingUser.profile = existingUser.profile || {};
        existingUser.profile.fullName = existingUser.profile.fullName || 'Android Test User';
      }
      if (!existingUser.profile.company) {
        existingUser.profile.company = existingUser.profile.company || 'Test Company';
      }

      await existingUser.save();
      console.log('✅ User updated successfully!');
      console.log('   Email:', existingUser.email);
      console.log('   Username:', existingUser.username);
      console.log('   Role:', existingUser.role);
      console.log('   Status:', existingUser.status);
      console.log('   Password: 123456 (hashed)');
    } else {
      // Create new user
      console.log('📝 Creating new test user...');
      
      // Hash password using the same method as your routes (10 salt rounds)
      const hashedPassword = await bcrypt.hash(password, 10);
      
      // Generate username from email (same logic as registration route)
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

      // Create new user with all required fields
      const newUser = new User({
        username,
        email,
        password: hashedPassword,
        role,
        status,
        profile: {
          fullName: 'Android Test User',
          company: 'Test Company',
          department: 'External Vendor'
        }
      });

      await newUser.save();
      console.log('✅ User created successfully!');
      console.log('   Email:', newUser.email);
      console.log('   Username:', newUser.username);
      console.log('   Role:', newUser.role);
      console.log('   Status:', newUser.status);
      console.log('   Password: 123456 (hashed)');
    }

    console.log('\n📋 Login Credentials:');
    console.log('   Email: android@test.com');
    console.log('   Password: 123456');
    console.log('   Status: active (can login)');
    console.log('\n✅ Test user is ready for Android app login!');

  } catch (error) {
    console.error('❌ Error:', error);
    if (error.name === 'ValidationError') {
      console.error('   Validation errors:', Object.values(error.errors).map(e => e.message).join(', '));
    }
  } finally {
    await mongoose.connection.close();
    console.log('\n🔌 Database connection closed');
  }
}

createTestUser();




