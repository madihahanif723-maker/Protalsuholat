import mongoose from 'mongoose';

let connectionPromise;
const retryableDnsErrors = new Set(['ESERVFAIL', 'ENOTFOUND', 'EAI_AGAIN']);

const delay = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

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

export async function connectDBWithRetry(connect = connectDB, { attempts = 5, delayMs = 1000, sleep = delay } = {}) {
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await connect();
    } catch (error) {
      if (!retryableDnsErrors.has(error.code) || attempt === attempts) throw error;
      const waitMs = delayMs * (2 ** (attempt - 1));
      console.error(`MongoDB DNS lookup failed (${error.code}); retrying in ${waitMs}ms (attempt ${attempt}/${attempts}).`);
      await sleep(waitMs);
    }
  }
}
