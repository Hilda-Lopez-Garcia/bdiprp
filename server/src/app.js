import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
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

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Front compilado (npm run build en la raíz). Solo existe tras compilar.
const clientDist = path.resolve(__dirname, '../../client/dist');

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  // En desarrollo, el proxy de Vite (localhost) envía X-Forwarded-For: así req.ip
  // es la IP real del cliente y el límite de intentos por IP no se comparte.
  // En la nube hay un proxy delante: se define TRUST_PROXY=1 en las variables.
  app.set('trust proxy', process.env.TRUST_PROXY ? Number(process.env.TRUST_PROXY) : 'loopback');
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

  // Producción: el mismo servidor entrega el front compilado.
  if (fs.existsSync(path.join(clientDist, 'index.html'))) {
    app.use(express.static(clientDist));
    // Rutas de react-router (p. ej. /proyectos/3): devuelven index.html.
    app.use((req, res, next) => {
      if (req.method !== 'GET') return next();
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }

  app.use(errorHandler);
  return app;
}