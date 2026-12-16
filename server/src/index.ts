import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { openDatabase } from './db.js';
import { seedDemoData } from './seed.js';
import { createServices } from './services.js';
import { createBackgroundWorker } from './workers/background-worker.js';

const config = loadConfig();
const db = openDatabase(config.databasePath);
const webhook = { url: config.webhookUrl, timeoutMs: config.webhookTimeoutMs };
const services = createServices(db, {
  webhook,
  retry: { maxAttempts: config.webhookMaxAttempts, baseDelayMs: config.webhookRetryBaseMs },
});
if (config.seedDemoData) seedDemoData(db, services);

const worker = createBackgroundWorker(services.jobs, config.workerIntervalMs);
const app = createApp(db, webhook, services);
const server = app.listen(config.port, config.host, (err?: Error) => {
  if (err) {
    console.error(`[server] could not listen on ${config.host}:${config.port}: ${err.message}`);
    process.exit(1);
  }
  console.log(`[server] http://${config.host}:${config.port}  database: ${config.databasePath}`);
  // Started last: the default webhook endpoint is served by this same process.
  worker.start();
});

let stopping = false;
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, async () => {
    if (stopping) return;
    stopping = true;
    // Let in-flight requests and deliveries record their outcome before closing the database.
    const serverClosed = new Promise((done) => server.close(done));
    server.closeIdleConnections();
    await Promise.all([serverClosed, worker.stop()]);
    db.close();
    process.exit(0);
  });
}
