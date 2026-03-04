import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { runMigrations } from './migrations.js';
import { seed } from './seed.js';
import { checkConnection } from './config/db.js';
import authRoutes from './modules/auth/auth.routes.js';
import subjectsRoutes from './modules/subjects/subjects.routes.js';
import videosRoutes from './modules/videos/videos.routes.js';
import progressRoutes from './modules/progress/progress.routes.js';

dotenv.config();

const app = express();

app.use(helmet());
app.use(morgan('dev'));
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json());
app.use(cookieParser());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/subjects', subjectsRoutes);
app.use('/api/videos', videosRoutes);
app.use('/api/progress', progressRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Root
app.get('/', (req, res) => {
  res.send('LMS API is running');
});

// Run migrations and seed data on startup
async function startup() {
  const isDbConnected = await checkConnection();
  if (isDbConnected) {
    await runMigrations();
    await seed();
    console.log('Database initialized');
  } else {
    console.error('Initial DB connection failed. Skipping migrations/seeding.');
  }
}

startup();

export default app;
