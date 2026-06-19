// ============================================================
// scheduler/rollover.ts — lazy ensure + time-based rollover.
// კალენდრის events აღარ გენერდება ავტომატურად — ისინი მომხმარებლის
// მიერ შექმნილია (იხ. routes /events). აქ მხოლოდ task/learning rollover.
// ============================================================
import cron from 'node-cron';
import { config } from '../config.js';
import { update } from '../store.js';
import { dateKey, weekKey, monthKey } from '../periods.js';
import {
  generateMonthlyTasks, generateWeeklyTasks, generateDailyTasks,
  generateMonthlyLearning, generateWeeklyLearning, generateDailyLearning,
  chooseMonthlyDomain, buildTrack,
} from '../services/generator.js';
import { addXp } from '../services/leveling.js';
import type { DB } from '../types.js';

function hasTasks(db: DB, scope: 'monthly' | 'weekly' | 'daily', periodKey: string): boolean {
  return db.tasks.some((t) => t.scope === scope && t.periodKey === periodKey);
}

function processDayEnd(db: DB, endedDayKey: string): void {
  if (db.profile.prefs.penalties) {
    const missed = db.tasks.filter((t) => t.scope === 'daily' && t.periodKey === endedDayKey && !t.done);
    for (const t of missed) {
      const penalty = Math.round(t.xp * 0.5) * (db.profile.prefs.hardMode ? 2 : 1);
      if (penalty > 0) addXp(db, -penalty, `შეუსრულებელი: ${t.title}`);
    }
    let row = db.dailyStats.find((d) => d.date === endedDayKey);
    if (!row) { row = { date: endedDayKey, completed: 0, skipped: 0 }; db.dailyStats.push(row); }
    row.skipped += missed.length;
  }
  if (db.state.lastActiveDate !== endedDayKey) db.state.streak = 0;
}

function prune(db: DB, mk: string, wk: string, dk: string): void {
  db.tasks = db.tasks.filter((t) => {
    if (t.scope === 'monthly') return t.periodKey === mk;
    if (t.scope === 'weekly') return t.periodKey === wk;
    return t.periodKey === dk;
  });
}

export async function ensureCurrentPeriods(): Promise<void> {
  await update((db) => {
    const mk = monthKey(), wk = weekKey(), dk = dateKey();

    if (db.state.lastDailyKey && db.state.lastDailyKey !== dk) processDayEnd(db, db.state.lastDailyKey);

    if (db.learning.monthly.periodKey !== mk) {
      db.learning.monthly = generateMonthlyLearning(mk);
      db.learning.track = buildTrack(chooseMonthlyDomain(mk), db.learning.track);
    }
    if (db.learning.weekly.periodKey !== wk) db.learning.weekly = generateWeeklyLearning(wk);
    if (db.learning.daily.periodKey !== dk) db.learning.daily = generateDailyLearning(dk, db.learning.monthly.domain, db.learning.weekly.topic);

    if (!hasTasks(db, 'monthly', mk)) db.tasks.push(...generateMonthlyTasks(db.goals, mk));
    if (!hasTasks(db, 'weekly', wk)) db.tasks.push(...generateWeeklyTasks(db.goals, wk));
    if (!hasTasks(db, 'daily', dk)) db.tasks.push(...generateDailyTasks(db.goals, dk, db.learning.monthly.domain, db.profile.prefs));

    prune(db, mk, wk, dk);
    db.state.lastMonthlyKey = mk; db.state.lastWeeklyKey = wk; db.state.lastDailyKey = dk;
  });
}

/** On goal delete — remove its scheduled calendar events. */
export function removeGoalEvents(db: DB, goalId: string): void {
  db.events = db.events.filter((e) => e.goalId !== goalId);
}

/** TEST/ADMIN: regenerate current period plans (does NOT touch user calendar events). */
export async function regenerateCurrentPlans(): Promise<void> {
  await update((db) => {
    const mk = monthKey(), wk = weekKey(), dk = dateKey();
    db.tasks = db.tasks.filter((t) => {
      if (t.scope === 'monthly') return t.periodKey !== mk;
      if (t.scope === 'weekly') return t.periodKey !== wk;
      return t.periodKey !== dk;
    });
    db.learning.monthly = generateMonthlyLearning(mk);
    db.learning.weekly = generateWeeklyLearning(wk);
    db.learning.daily = generateDailyLearning(dk, db.learning.monthly.domain, db.learning.weekly.topic);
    db.learning.track = buildTrack(chooseMonthlyDomain(mk), db.learning.track);
    db.tasks.push(...generateMonthlyTasks(db.goals, mk));
    db.tasks.push(...generateWeeklyTasks(db.goals, wk));
    db.tasks.push(...generateDailyTasks(db.goals, dk, db.learning.monthly.domain, db.profile.prefs));
  });
}

export async function runPenaltiesNow(): Promise<number> {
  return update((db) => {
    const before = db.state.xp;
    processDayEnd(db, dateKey());
    return before - db.state.xp;
  });
}

export function startScheduler(): void {
  if (!config.schedulerEnabled) { console.log('[scheduler] disabled'); return; }
  cron.schedule('5 0 * * *', () => { ensureCurrentPeriods().catch((e) => console.error('[scheduler] daily', e)); });
  cron.schedule('0 * * * *', () => { ensureCurrentPeriods().catch((e) => console.error('[scheduler] hourly', e)); });
  console.log('[scheduler] cron jobs registered');
}
