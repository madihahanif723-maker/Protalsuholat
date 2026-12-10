import mongoose from "mongoose";
let pendingConnection;

export async function connectDB() {
  if (!process.env.MONGO_URI) throw new Error("MONGO_URI is missing");
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (!pendingConnection) {
    pendingConnection = mongoose.connect(process.env.MONGO_URI).then(connection => {
      console.log("MongoDB connected");
      return connection;
    });
  }
  try {
    return await pendingConnection;
  } finally {
    pendingConnection = undefined;
  }
}