import mongoose from 'mongoose';

let connectionPromise;

export default async function connectDB() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is required to connect to MongoDB');
  }
  if (mongoose.connection.readyState === 1) return mongoose;
  if (mongoose.connection.readyState === 0) connectionPromise = undefined;

  if (!connectionPromise) {
    connectionPromise = mongoose.connect(process.env.MONGODB_URI)
      .then(() => {
        console.log('MongoDB connected');
        return mongoose;
      })
      .catch((error) => {
        connectionPromise = undefined;
        throw error;
      });
  }

  return connectionPromise;
}
