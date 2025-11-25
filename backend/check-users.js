const mongoose = require('mongoose');

async function checkUsers() {
  try {
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/wsutendering';
    await mongoose.connect(uri, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('Connected to database:', uri);

    const User = require('./models/User');
    const users = await User.find({}).lean();

    console.log('=== ALL USERS IN DATABASE ===');
    if (!users || users.length === 0) {
      console.log('No users found in database!');
    } else {
      users.forEach(u => {
        console.log('Email:', u.email);
        console.log('Username:', u.username);
        console.log('Role:', u.role);
        console.log('Status:', u.status);
        console.log('ID:', u._id);
        console.log('---');
      });
    }
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await mongoose.connection.close();
  }
}

checkUsers();









