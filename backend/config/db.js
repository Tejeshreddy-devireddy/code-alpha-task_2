const mongoose = require('mongoose');

let mongoServer;

const connectDB = async () => {
  const dbUri = process.env.MONGO_URI || 'mongodb://localhost:27017/connecthub';
  try {
    const conn = await mongoose.connect(dbUri, {
      serverSelectionTimeoutMS: 2000,
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.log(`Failed to connect to primary MongoDB (${dbUri}): ${error.message}`);
    console.log('Starting in-memory MongoDB server as fallback...');
    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      mongoServer = await MongoMemoryServer.create();
      const mongoUri = mongoServer.getUri();
      
      const conn = await mongoose.connect(mongoUri);
      console.log(`In-memory MongoDB Connected: ${conn.connection.host}`);
      
      // Update environment variable
      process.env.MONGO_URI = mongoUri;

      // Seed database if empty
      const User = require('../models/User');
      const userCount = await User.countDocuments();
      if (userCount === 0) {
        console.log('In-memory database is empty. Seeding dummy data...');
        const seedData = require('../seed');
        await seedData();
      }
    } catch (memError) {
      console.error(`Error starting/seeding in-memory MongoDB: ${memError.message}`);
      process.exit(1);
    }
  }
};

module.exports = connectDB;

