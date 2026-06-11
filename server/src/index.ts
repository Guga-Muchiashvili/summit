// ============================================================
// index.ts — ლოკალური გაშვება (listen + scheduler).
// ============================================================
import { app } from './app.js';
import { config, llmActive, googleActive } from './config.js';
import { ensureCurrentPeriods, startScheduler } from './scheduler/rollover.js';

async function boot() {
  await ensureCurrentPeriods();
  startScheduler();
  app.listen(config.port, () => {
    console.log(`\n  მწვერვალი (Summit) API → http://localhost:${config.port}`);
    console.log(`  AI: ${llmActive() ? config.gen.provider : 'local (offline/უფასო)'}  |  ` +
      `Google Calendar: ${googleActive() ? 'OAuth ready' : 'demo'}\n`);
  });
}

boot().catch((e) => { console.error('boot failed', e); process.exit(1); });
