// ============================================================
// db.ts — libSQL/Turso store. ბაზა ერთი JSON დოკუმენტია kv ცხრილში.
// ლოკალურად: file:.data/app.db ; production-ზე: Turso URL + token.
// ერთადერთი წყარო (serverless-friendly, multi-device).
// ============================================================
import { createClient, type Client } from '@libsql/client';
import { existsSync, readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { mkdirSync } from 'node:fs';
import { config } from './config.js';
import type { DB } from './types.js';
import { emptyDB } from './seedData.js';

// ლოკალური file: ბაზისთვის დირექტორია შევქმნათ
if (config.dbUrl.startsWith('file:')) {
  const p = resolve(process.cwd(), config.dbUrl.slice('file:'.length));
  mkdirSync(dirname(p), { recursive: true });
}

let client: Client | null = null;
let ready: Promise<void> | null = null;

function db(): Client {
  if (!client) {
    client = createClient({
      url: config.dbUrl,
      authToken: config.dbAuthToken || undefined,
    });
  }
  return client;
}

async function ensureSchema(): Promise<void> {
  if (!ready) {
    ready = db().execute('CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT NOT NULL)').then(() => undefined);
  }
  return ready;
}

/** One-time import of a previously exported relational DB (.data/export.json). */
function importedDoc(): DB | null {
  try {
    const p = resolve(process.cwd(), '.data/export.json');
    if (existsSync(p)) return JSON.parse(readFileSync(p, 'utf8')) as DB;
  } catch { /* ignore */ }
  return null;
}

export async function readAll(): Promise<DB> {
  await ensureSchema();
  const res = await db().execute("SELECT value FROM kv WHERE key = 'db'");
  if (res.rows.length) {
    return JSON.parse(String(res.rows[0].value)) as DB;
  }
  // first run: import previous data if present, else empty
  const seed = importedDoc() ?? emptyDB();
  await writeAll(seed);
  return seed;
}

export async function writeAll(data: DB): Promise<void> {
  await ensureSchema();
  await db().execute({
    sql: "INSERT INTO kv(key, value) VALUES('db', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    args: [JSON.stringify(data)],
  });
}

/** Wipe to defaults. */
export async function resetDb(): Promise<void> {
  await ensureSchema();
  await db().execute("DELETE FROM kv WHERE key = 'db'");
  await writeAll(emptyDB());
}
