// ============================================================
// store.ts — libSQL/Turso single source of truth (db.ts).
// ყოველი read/update პირდაპირ ბაზიდან კითხულობს და წერს.
// ============================================================
import { readAll, writeAll, resetDb } from './db.js';
import type { DB } from './types.js';

let writeChain: Promise<void> = Promise.resolve();

export async function load(): Promise<DB> {
  return readAll();
}

/** Serialized read-modify-write: always re-reads latest state, mutates, persists. */
export async function update<T>(mutator: (db: DB) => T | Promise<T>): Promise<T> {
  let result!: T;
  writeChain = writeChain.then(async () => {
    const db = await readAll();
    result = await mutator(db);
    await writeAll(db);
  });
  await writeChain;
  return result;
}

export async function replace(db: DB): Promise<void> {
  await writeAll(db);
}

export async function reset(): Promise<void> {
  await resetDb();
}

export function resetCache(): void { /* no-op */ }
