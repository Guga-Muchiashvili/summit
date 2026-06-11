// ============================================================
// scripts/seed.ts — reset to a CLEAN EMPTY start (no goals, streak 0).
// მომხმარებელი თვითონ წერს მიზნებს. run: npm run seed
// ============================================================
import { reset } from '../store.js';
import { ensureCurrentPeriods } from '../scheduler/rollover.js';

async function main() {
  await reset(); // wipe DB → defaults (xp 0, streak 0, no goals; reward base kept)
  await ensureCurrentPeriods(); // create today's challenge + learning (no goal tasks yet)
  console.log('✓ ცარიელი სტარტი მზადაა — გაუშვი: npm run dev და დაამატე შენი მიზნები აპში');
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
