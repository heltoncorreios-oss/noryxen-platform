import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const compiledServer = path.resolve(process.cwd(), 'dist-server', 'server.mjs');

if (fs.existsSync(compiledServer)) {
  await import(pathToFileURL(compiledServer).href);
} else {
  await import('./server.ts');
}
