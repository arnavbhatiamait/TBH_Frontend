const mongoose = require('mongoose');
require('dotenv').config();

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('MongoDB connected successfully');
    console.log('Database:', mongoose.connection.db.databaseName);
  } catch (error) {
    console.error('MongoDB connection error:', error);
    console.log('\nPlease ensure MongoDB is running. You can:');
    console.log('1. Install MongoDB locally from https://www.mongodb.com/try/download/community');
    console.log('2. Or use MongoDB Atlas (cloud) from https://www.mongodb.com/cloud/atlas');
    console.log('3. Update the MONGODB_URI in your .env file\n');
    process.exit(1);
  }
};

module.exports = connectDB;
