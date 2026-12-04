import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Server } from 'node:http';
import { createBackendApp } from './backend/app.ts';
import { closeDatabase, getDbMode, initDatabase } from './backend/config/db.ts';

const appRoot = process.env.NORYXEN_APP_ROOT || process.cwd();
const rootEnvPath = path.join(appRoot, '.env');
dotenv.config(fs.existsSync(rootEnvPath) ? { path: rootEnvPath } : undefined);

const GLOBAL_KEY = Symbol.for('noryxen.server.bootPromise');

type GlobalWithServer = typeof globalThis & {
  [GLOBAL_KEY]?: Promise<Server>;
};

type ListenTarget =
  | { type: 'socket'; path: string }
  | { type: 'port'; port: number };

function resolveListenTarget(rawPort: string | undefined): ListenTarget {
  const trimmed = typeof rawPort === 'string' ? rawPort.trim() : '';

  if (!trimmed) {
    return { type: 'port', port: 3000 };
  }

  // Hostinger LiteSpeed (lsnode) / Passenger podem fornecer socket Unix ou pipe em process.env.PORT
  if (trimmed.startsWith('/') || trimmed.endsWith('.sock') || trimmed.startsWith('\\\\.\\pipe\\')) {
    return { type: 'socket', path: trimmed };
  }

  if (/^\d+$/.test(trimmed)) {
    const parsed = Number(trimmed);
    if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 65535) {
      return { type: 'port', port: parsed };
    }
  }

  const sanitized = trimmed.replace(/[^\x20-\x7E]/g, '').slice(0, 32);
  console.warn(
    `[NORYXEN] Variável PORT inválida recebida ("${sanitized}"); utilizando porta padrão 3000.`
  );
  return { type: 'port', port: 3000 };
}

export function startServer(): Promise<Server> {
  const g = globalThis as GlobalWithServer;
  if (g[GLOBAL_KEY]) {
    return g[GLOBAL_KEY];
  }

  g[GLOBAL_KEY] = (async () => {
    await initDatabase();

    const app = createBackendApp();
    const listenTarget = resolveListenTarget(process.env.PORT);
    const isProduction = process.env.NODE_ENV === 'production';

    if (!isProduction) {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } else {
      const distDir = path.resolve(appRoot, 'dist');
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

    const server = await new Promise<Server>((resolve, reject) => {
      if (listenTarget.type === 'socket') {
        const srv = app.listen(listenTarget.path, () => {
          console.log(`NORYXEN servidor ativo no socket ${listenTarget.path} (${getDbMode()})`);
          resolve(srv);
        });
        srv.on('error', reject);
      } else {
        const srv = app.listen(listenTarget.port, '0.0.0.0', () => {
          console.log(`NORYXEN servidor ativo na porta ${listenTarget.port} (${getDbMode()})`);
          resolve(srv);
        });
        srv.on('error', reject);
      }
    });

    let shuttingDown = false;
    const shutdown = async (signal: string) => {
      if (shuttingDown) return;
      shuttingDown = true;
      console.log(`Encerrando servidor NORYXEN (${signal})...`);

      const forceTimer = setTimeout(async () => {
        await closeDatabase();
        process.exit(0);
      }, 5000);
      forceTimer.unref();

      server.close(async () => {
        clearTimeout(forceTimer);
        await closeDatabase();
        process.exit(0);
      });
      server.closeIdleConnections?.();
    };

    process.once('SIGINT', () => void shutdown('SIGINT'));
    process.once('SIGTERM', () => void shutdown('SIGTERM'));

    return server;
  })();

  g[GLOBAL_KEY].catch((err) => {
    console.error('Falha crítica ao iniciar o servidor NORYXEN:', err);
    process.exit(1);
  });

  return g[GLOBAL_KEY];
}

void startServer();
