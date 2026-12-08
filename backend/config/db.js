const mongoose = require('mongoose');
const env = require('./env');

/**
 * Establishes a MongoDB connection using Mongoose with clear connection diagnostics.
 */
async function connectDatabase() {
  mongoose.set('strictQuery', true);

  mongoose.connection.on('error', (err) => {
    console.error('[MongoDB] Connection error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[MongoDB] Disconnected from database');
  });

  try {
    await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log(`[MongoDB] Connected: ${mongoose.connection.host}`);
  } catch (err) {
    console.error(
      `[MongoDB] Failed to connect to "${env.mongoUri}". ` +
        'Make sure MongoDB service is running locally OR set a valid MongoDB Atlas MONGO_URI in backend/.env.'
    );
    throw err;
  }
}

module.exports = connectDatabase;