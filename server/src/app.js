import 'express-async-errors';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { getAllowedOrigins } from './config/cors.js';
import router from './routes/api.js';
import taskManagementRouter from './routes/taskManagement.js';

export function createApp() {
  const allowedOrigins = getAllowedOrigins();
  const app = express();

  app.set('trust proxy', 1);
  app.set('allowedOrigins', allowedOrigins);
  app.use(cors({ origin: allowedOrigins, credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(morgan('dev'));
  app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, max: 60 }));
  app.get('/', (req, res) => res.json({
    message: 'Sahulat API is running',
    health: '/api/health',
  }));
  app.get('/api/health', (req, res) => res.json({ status: 'ok', app: 'Sahulat API' }));
  app.use('/api', taskManagementRouter);
  app.use('/api', router);
  app.use((req, res) => res.status(404).json({ message: 'Route not found' }));
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    console.error('API request failed:', error);
    const status = Number(error.status || error.statusCode);
    const statusCode = Number.isInteger(status) && status >= 400 && status < 600 ? status : 500;
    res.status(statusCode).json({
      message: statusCode < 500 ? error.message : 'Server error',
    });
  });

  return app;
}

export default createApp();
