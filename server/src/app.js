import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import authRouter from './routes/auth.js';
import apiRouter from './routes/api.js';
import { errorHandler } from './middleware/validate.js';

export function createApp() {
  const app = express();

  app.use(helmet());

  const defaultOrigins = [
    'http://localhost:5173',
    'https://haajari-ai-voice-xi.vercel.app',
  ];
  const envOrigins = (process.env.CLIENT_ORIGIN || '')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  const allowedOrigins = Array.from(new Set([...defaultOrigins, ...envOrigins]));

  app.use(
    cors({
      origin(origin, cb) {
        const normalized = origin ? origin.replace(/\/+$/, '') : '';
        const isVercelPreview = /^https:\/\/haajari-ai-voice[a-z0-9-]*\.vercel\.app$/i.test(normalized);
        if (!origin || allowedOrigins.includes(normalized) || isVercelPreview) {
          return cb(null, true);
        }
        return cb(new Error('Origin not allowed by CORS'));
      },
      credentials: true,
    })
  );

  app.use(cookieParser());
  app.use(express.json({ limit: '64kb' }));

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
  });

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.use('/api/auth', authLimiter, authRouter);
  app.use('/api/v1', apiLimiter, apiRouter);

  app.use((req, res) => {
    res.status(404).json({ data: null, error: { message: 'Not found' } });
  });

  app.use(errorHandler);

  return app;
}
