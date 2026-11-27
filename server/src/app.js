import express from 'express';
import authRoutes from './routes/auth.js';
import metaRoutes from './routes/meta.js';
import projectRoutes from './routes/projects.js';
import applicationRoutes from './routes/applications.js';
import catalogRoutes from './routes/catalog.js';
import certificateRoutes from './routes/certificates.js';
import dashboardRoutes from './routes/dashboard.js';
import aiRoutes from './routes/ai.js';
import { errorHandler, notFoundApi } from './middleware/errors.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  // El proxy de Vite (localhost) envía X-Forwarded-For: así req.ip es la IP real
  // del cliente y el límite de intentos por IP no se comparte entre todos.
  app.set('trust proxy', 'loopback');
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => res.json({ data: { ok: true } }));
  app.use('/api/auth', authRoutes);
  app.use('/api/meta', metaRoutes);
  app.use('/api/projects', projectRoutes);
  app.use('/api/applications', applicationRoutes);
  app.use('/api/catalog', catalogRoutes);
  app.use('/api/constancias', certificateRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/ai', aiRoutes);

  app.use('/api', notFoundApi);
  app.use(errorHandler);
  return app;
}
