// ============================================================
// scripts/rollover-now.ts — manually regenerate current plans (testing)
// run: npm run rollover
// ============================================================
import { regenerateCurrentPlans } from '../scheduler/rollover.js';

regenerateCurrentPlans()
  .then(() => { console.log('✓ მიმდინარე გეგმები თავიდან დაგენერირდა'); process.exit(0); })
  .catch((e) => { console.error(e); process.exit(1); });
