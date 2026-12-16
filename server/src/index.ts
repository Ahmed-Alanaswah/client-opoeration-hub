import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { openDatabase } from './db.js';
import { countPendingEvents } from './integrations.js';
import { seedDemoData } from './seed.js';

const config = loadConfig();
const db = openDatabase(config.databasePath);
if (config.seedDemoData) seedDemoData(db);

const pending = countPendingEvents(db);
if (pending > 0) {
  console.warn(`[integration] ${pending} event(s) left pending by an earlier run; they are not re-sent`);
}

const app = createApp(db, { url: config.webhookUrl, timeoutMs: config.webhookTimeoutMs });
const server = app.listen(config.port, config.host, (err?: Error) => {
  if (err) {
    console.error(`[server] could not listen on ${config.host}:${config.port}: ${err.message}`);
    process.exit(1);
  }
  console.log(`[server] http://${config.host}:${config.port}  database: ${config.databasePath}`);
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    // Let in-flight deliveries record their outcome before closing the database.
    server.close(() => {
      db.close();
      process.exit(0);
    });
    server.closeIdleConnections();
  });
}
