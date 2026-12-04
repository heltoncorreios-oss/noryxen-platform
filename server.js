'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const GLOBAL_KEY = Symbol.for('noryxen.cjs.bootstrapPromise');

function bootstrap() {
  if (globalThis[GLOBAL_KEY]) {
    return globalThis[GLOBAL_KEY];
  }

  if (!process.env.NORYXEN_APP_ROOT) {
    process.env.NORYXEN_APP_ROOT = __dirname;
  }

  const compiledServer = path.resolve(__dirname, 'dist-server', 'server.mjs');
  const sourceServer = path.resolve(__dirname, 'server.ts');

  const targetUrl = fs.existsSync(compiledServer)
    ? pathToFileURL(compiledServer).href
    : pathToFileURL(sourceServer).href;

  globalThis[GLOBAL_KEY] = import(targetUrl).catch((err) => {
    console.error('Falha crítica ao inicializar o servidor NORYXEN (server.js):', err);
    process.exit(1);
  });

  return globalThis[GLOBAL_KEY];
}

const startupPromise = bootstrap();

module.exports = { startupPromise };
