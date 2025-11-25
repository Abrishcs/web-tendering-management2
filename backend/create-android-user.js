const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

async function createAndroidUser() {
  try {
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/wsutendering';
    await mongoose.connect(uri, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('Connected to database:', uri);

    const User = require('./models/User');

    const email = 'android@wsu.edu.et';
    const password = 'android123';
    const role = 'bidder';

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      console.log('User already exists:', existingUser.email);
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const baseUsername = email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '');

    const newUser = new User({
      username: baseUsername,
      email,
      password: hashedPassword,
      role,
      status: 'active',
      profile: {
        fullName: 'Android Test',
        company: 'WSU',
        department: 'Mobile'
      }
    });

    await newUser.save();
    console.log('User created successfully:', newUser.email);
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await mongoose.connection.close();
  }
}

createAndroidUser();









