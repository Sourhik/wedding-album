import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import fs from 'fs';
import helmet from 'helmet';
import path from 'path';
import { env } from './config/env.js';
import { initDatabase } from './db/store.js';
import adminRoutes from './routes/adminRoutes.js';
import guestRoutes from './routes/guestRoutes.js';
import publicRoutes from './routes/publicRoutes.js';
import { initFaceRecognition } from './services/faceRecognition.js';

const app = express();

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false
  })
);
const allowedOrigins = (env.clientUrl || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, cb) {
      if (!origin) return cb(null, true);
      if (env.nodeEnv === 'development') return cb(null, true);
      if (allowedOrigins.includes(origin)) return cb(null, true);
      if (/^https:\/\/[a-z0-9-]+\.(web\.app|firebaseapp\.com|onrender\.com)$/i.test(origin)) {
        return cb(null, true);
      }
      if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
        return cb(null, true);
      }
      return cb(new Error('Origin not allowed by CORS'));
    },
    credentials: true
  })
);
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false
});

app.use('/api/admin/login', authLimiter);
app.use('/api/public/guest/unlock', authLimiter);

// Serve uploaded media files with reasonable caching
app.use(
  '/uploads',
  express.static(path.join(env.serverDir, 'uploads'), {
    maxAge: '7d'
  })
);

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, timestamp: new Date().toISOString() });
});

app.use('/api/public', publicRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/wedding', guestRoutes);
app.use('/api', guestRoutes);

// Serve built React app in production
const clientDistDir = path.join(env.clientDir, 'dist');
if (fs.existsSync(clientDistDir)) {
  app.use(express.static(clientDistDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
    res.sendFile(path.join(clientDistDir, 'index.html'));
  });
}

// Centralized error handler (including multer upload errors)
app.use((err, _req, res, _next) => {
  const status = err.status || (err.name === 'MulterError' ? 400 : 500);
  res.status(status).json({
    error: err.message || 'An unexpected server error occurred.'
  });
});

async function start() {
  await initDatabase();
  // Warm up AI face recognition models in background on startup
  initFaceRecognition().catch(() => {});

  app.listen(env.port, () => {
    console.log(`[Server] Royal Maroon Wedding API running on http://localhost:${env.port}`);
  });
}

start().catch((err) => {
  console.error('[Server] Failed to start:', err);
  process.exit(1);
});
