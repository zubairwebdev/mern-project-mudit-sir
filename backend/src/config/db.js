import mongoose from "mongoose";

// Keep API routes responsive when MongoDB is offline. Models will fail with a
// clear error instead of waiting in Mongoose's command buffer.
mongoose.set("bufferCommands", false);

export const connectToDb = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.warn("MONGODB_URI is missing. Starting API without database access.");
    return false;
  }

  try {
    await mongoose.connect(uri);
    console.log(`Connected to MongoDB`);
    return true;
  } catch (error) {
    console.error("MongoDB is unavailable; starting API in limited mode:", error.message);
    return false;
  }

  mongoose.connection.on("error", (error) => {
    console.error("MongoDB connection error:", error.message);
  });
};
