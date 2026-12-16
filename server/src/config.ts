import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Both src/ and dist/ sit directly under server/, so this holds in development and production. */
const SERVER_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const CLIENT_DIST = resolve(SERVER_ROOT, '../client/dist');

export interface Config {
  port: number;
  host: string;
  databasePath: string;
  webhookUrl: string;
  webhookTimeoutMs: number;
  seedDemoData: boolean;
}

function positiveInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${name} must be a positive integer, received "${raw}"`);
  }
  return value;
}

export function loadConfig(): Config {
  const envFile = resolve(SERVER_ROOT, '../.env');
  if (existsSync(envFile)) process.loadEnvFile(envFile);

  const port = positiveInt('PORT', 4000);
  const webhookUrl = process.env.WEBHOOK_URL || `http://127.0.0.1:${port}/mock/webhook`;
  if (!URL.canParse(webhookUrl)) throw new Error(`WEBHOOK_URL is not a valid URL: "${webhookUrl}"`);

  return {
    port,
    host: process.env.HOST || '127.0.0.1',
    databasePath: resolve(SERVER_ROOT, process.env.DATABASE_PATH || 'data/hub.db'),
    webhookUrl,
    webhookTimeoutMs: positiveInt('WEBHOOK_TIMEOUT_MS', 3000),
    seedDemoData: process.env.SEED_DEMO_DATA !== 'false',
  };
}
