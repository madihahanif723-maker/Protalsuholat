import 'dotenv/config';
import app from './app.js';
import { initializeBackend } from './bootstrap.js';

export default async function handler(req, res) {
  try {
    await initializeBackend();
    return app(req, res);
  } catch (error) {
    console.error('API initialization failed:', error);
    if (!res.headersSent) {
      return res.status(503).json({
        message: 'API is unavailable. Check the backend environment variables and MongoDB connection.',
      });
    }
  }
}
