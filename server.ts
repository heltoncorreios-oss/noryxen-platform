import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createBackendApp } from './backend/app.ts';
import { closeDatabase, getDbMode, initDatabase } from './backend/config/db.ts';

async function startServer(): Promise<void> {
  await initDatabase();

  const app = createBackendApp();
  const port = Number(process.env.PORT || 3000);
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(500).send('Build de produção não encontrado. Execute npm run build.');
      }
    });
  }

  const server = app.listen(port, '0.0.0.0', () => {
    console.log(`NORYXEN servidor ativo na porta ${port} (${getDbMode()})`);
  });

  const shutdown = async (signal: string) => {
    console.log(`Encerrando servidor NORYXEN (${signal})...`);
    server.close(async () => {
      await closeDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

startServer().catch((err) => {
  console.error('Falha crítica ao iniciar o servidor NORYXEN:', err);
  process.exit(1);
});
