const mongoose = require("mongoose");

/**
 * Connect to MongoDB using MONGO_URI from backend/.env.
 * Enforces the 'cinebook' database and handles connection errors gracefully.
 */
const connectDB = async () => {
  const uri = process.env.MONGO_URI || process.env.MONGO_URL;

  if (!uri) {
    console.error("Database connection error: MONGO_URI is not defined in backend/.env");
    throw new Error("Missing MONGO_URI environment variable");
  }

  try {
    const conn = await mongoose.connect(uri, {
      dbName: "cinebook",
      serverSelectionTimeoutMS: 10000,
    });
    console.log(`MongoDB connected: ${conn.connection.host} (db: ${conn.connection.name})`);
    return conn;
  } catch (error) {
    console.error("Database connection error:", error.message);
    throw error;
  }
};

/**
 * Verify active database connectivity via ping command.
 */
const verifyDBConnection = async () => {
  if (mongoose.connection.readyState !== 1) {
    throw new Error("Database is not connected");
  }
  await mongoose.connection.db.admin().ping();
  return true;
};

module.exports = { connectDB, verifyDBConnection };
