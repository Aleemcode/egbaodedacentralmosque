import { createApp } from './app.js';
import { config } from './config.js';
import { getDb } from './db/index.js';

const app = createApp({ serveStatic: process.env.SERVE_STATIC !== '0' });

// Connect and migrate before taking traffic, so a bad DATABASE_URL fails loudly at boot.
const db = await getDb();
const server = app.listen(config.port, config.host, () => {
  console.log(`Egba Odeda Central Mosque API on http://${config.host ?? 'localhost'}:${config.port} (${db.engine})`);
  console.log(`  admin   → http://localhost:${config.port}/manage`);
  console.log(`  health  → http://localhost:${config.port}/api/health`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${config.port} is already in use: another API server is probably running. Stop it, or set PORT in backend/.env.`);
    process.exit(1);
  }
  throw err;
});
