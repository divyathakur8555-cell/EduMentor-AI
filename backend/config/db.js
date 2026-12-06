const mongoose = require('mongoose');
const env = require('./env');

/**
 * Establishes a MongoDB connection using Mongoose with sensible timeouts.
 */
async function connectDatabase() {
  mongoose.set('strictQuery', true);

  mongoose.connection.on('error', (err) => {
    console.error('[MongoDB] Connection error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[MongoDB] Disconnected from database');
  });

  await mongoose.connect(env.mongoUri, {
    serverSelectionTimeoutMS: 10000,
  });

  console.log(`[MongoDB] Connected: ${mongoose.connection.host}`);
}

module.exports = connectDatabase;
