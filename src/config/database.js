
import mongoose from "mongoose";
import { env } from "./env.js";

export const connectDB = async () => {
  try {
    await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
      
    });

    console.log("MongoDB connected successfully");
    console.log(`Database: ${mongoose.connection.name}`);
  } catch (error) {
    // Never log the original error; it may contain database credentials.
    console.error("MongoDB connection failed");
    throw error;
  }
};

export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 1) {
    return;
  }

  try {
    await mongoose.disconnect();
    console.log("MongoDB disconnected successfully");
  } catch (error) {
    console.error("MongoDB disconnection failed");
    throw error;
  }
};
