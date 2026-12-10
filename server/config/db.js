const mongoose = require('mongoose');

let connectionPromise;

async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error('MONGO_URI is required. Set it in server/.env.');
  }

  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (mongoose.connection.readyState === 2 && connectionPromise) return connectionPromise;

  connectionPromise = mongoose.connect(uri)
    .then(connection => {
      console.log(`MongoDB connected: ${mongoose.connection.host}`);
      return connection;
    })
    .catch(error => {
      connectionPromise = null;
      throw error;
    });
  return connectionPromise;
}

module.exports = connectDB;
