import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import adminRoutes from './routes/adminRoutes.ts';
import authRoutes from './routes/authRoutes.ts';
import publicRoutes from './routes/publicRoutes.ts';

export function createBackendApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use((req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

    const allowedOrigins = (process.env.ALLOWED_ORIGIN || '')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean);
    const requestOrigin = req.headers.origin;
    if (requestOrigin && allowedOrigins.includes(requestOrigin)) {
      res.setHeader('Access-Control-Allow-Origin', requestOrigin);
      res.setHeader('Vary', 'Origin');
      res.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type, Authorization, X-Apk-Filename, X-Apk-Version, X-Apk-Release-Date, X-Apk-Changelog, X-Apk-Is-Latest, X-Apk-Update-Solution-Version'
      );
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    }

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }

    next();
  });

  app.use(express.json({ limit: '1mb' }));

  // Serve real installer binaries (.exe and .apk) placed in public/downloads safely
  const appRoot = process.env.NORYXEN_APP_ROOT || process.cwd();
  const downloadsDir = path.resolve(appRoot, 'public', 'downloads');
  const apksDir = path.resolve(downloadsDir, 'apks');
  if (!fs.existsSync(downloadsDir)) {
    fs.mkdirSync(downloadsDir, { recursive: true });
  }
  if (!fs.existsSync(apksDir)) {
    fs.mkdirSync(apksDir, { recursive: true });
  }

  app.get('/downloads/*', (req: Request, res: Response) => {
    const requestedRel = String(req.params[0] ?? '');
    if (!requestedRel || requestedRel.includes('..') || requestedRel.includes('\\')) {
      res.status(400).json({ error: 'Caminho de arquivo inválido.' });
      return;
    }

    const resolvedPath = path.resolve(downloadsDir, requestedRel);
    if (!resolvedPath.startsWith(downloadsDir + path.sep)) {
      res.status(403).json({ error: 'Acesso negado.' });
      return;
    }

    if (path.basename(resolvedPath).startsWith('.')) {
      res.status(404).json({ error: 'Arquivo não disponível para download.' });
      return;
    }

    if (!fs.existsSync(resolvedPath) || !fs.statSync(resolvedPath).isFile()) {
      res.status(404).json({
        error: 'Arquivo ainda não publicado neste diretório.',
      });
      return;
    }

    if (resolvedPath.toLowerCase().endsWith('.apk')) {
      res.type('application/vnd.android.package-archive');
    }

    res.download(resolvedPath);
  });

  // REST API routes
  app.use('/api/auth', authRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api', publicRoutes);

  // Unknown API endpoints return JSON 404
  app.use('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Endpoint da API não encontrado.' });
  });

  // Centralized error handler
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Erro inesperado na aplicação:', err);
    res.status(500).json({ error: 'Erro interno do servidor.' });
  });

  return app;
}
