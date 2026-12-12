// MongoDB connection configuration.
// Reads the connection string from the MONGODB_URI environment variable
// (loaded via dotenv by the server entry point) — never hardcode credentials.

const mongoose = require('mongoose');

const FATAL_MESSAGE = 'Could not connect to MongoDB.';
const MISSING_URI_MESSAGE =
  'MONGODB_URI is not set. Copy server/.env.example to server/.env and provide a valid MongoDB connection string.';

async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error(MISSING_URI_MESSAGE);
  }

  // Log connection disruptions after the initial connect succeeds.
  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected');
  });
  mongoose.connection.on('error', (err) => {
    console.error('MongoDB connection error:', err.message);
  });

  try {
    await mongoose.connect(uri);
    console.log(`MongoDB connected: ${mongoose.connection.host}`);
  } catch (err) {
    console.error('MongoDB connection failed:', err.message);
    throw new Error(FATAL_MESSAGE, { cause: err });
  }
}

module.exports = connectDB;
