// ============================================================
// services/leveling.ts — XP, rank-up, reward draw, streak
// ============================================================
import { currentRankInfo, RANKS, rankIndexById, type Rank } from '../ranks.js';
import { dateKey } from '../periods.js';
import type { DB, Reward } from '../types.js';

export interface XpResult {
  xpDelta: number;
  xp: number;
  levelUp: Rank | null;
  reward: Reward | null;
}

/**
 * Add XP (can be negative). Detects rank-up and, on rank-up, randomly unlocks
 * one eligible user-defined reward. Records an xpLog entry. Mutates db.
 */
export function addXp(db: DB, delta: number, reason: string): XpResult {
  const beforeIdx = currentRankInfo(db.state.xp).idx;
  const next = Math.max(0, db.state.xp + delta);
  db.state.xp = next;
  db.xpLog.push({ date: new Date().toISOString(), delta, reason });
  // keep log bounded
  if (db.xpLog.length > 2000) db.xpLog = db.xpLog.slice(-2000);

  const afterIdx = currentRankInfo(next).idx;
  let levelUp: Rank | null = null;
  let reward: Reward | null = null;
  if (afterIdx > beforeIdx) {
    levelUp = RANKS[afterIdx];
    reward = drawReward(db, afterIdx);
  }
  return { xpDelta: delta, xp: next, levelUp, reward };
}

/**
 * Randomly unlock one still-locked reward eligible for the reached rank.
 * Prefers rewards exactly at the new tier; falls back to any lower-or-equal
 * tier. Higher rank → access to a better pool ("რაც მაღალი ლეველი, მით უკეთესი").
 */
export function drawReward(db: DB, reachedRankIdx: number): Reward | null {
  const locked = db.rewards.filter((r) => !r.unlocked && rankIndexById(r.tier) <= reachedRankIdx);
  if (!locked.length) return null;
  const atTier = locked.filter((r) => rankIndexById(r.tier) === reachedRankIdx);
  const pool = atTier.length ? atTier : locked;
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  chosen.unlocked = true;
  return chosen;
}

/**
 * Register a completion for streak purposes (called when a task/challenge is
 * completed). Increments the streak once per day.
 */
export function touchStreakOnCompletion(db: DB): void {
  const today = dateKey();
  if (db.state.lastActiveDate === today) return;
  const yesterday = dateKey(new Date(Date.now() - 86400000));
  if (db.state.lastActiveDate === yesterday) db.state.streak += 1;
  else db.state.streak = 1;
  db.state.lastActiveDate = today;
  if (db.state.streak > db.state.bestStreak) db.state.bestStreak = db.state.streak;
}

/** XP multiplier for hard mode. */
export function xpMult(db: DB): number {
  return db.profile.prefs.hardMode ? 2 : 1;
}

/** Record today's completion/skip counters for stats. */
export function bumpDailyStat(db: DB, field: 'completed' | 'skipped', by = 1): void {
  const today = dateKey();
  let row = db.dailyStats.find((d) => d.date === today);
  if (!row) {
    row = { date: today, completed: 0, skipped: 0 };
    db.dailyStats.push(row);
  }
  row[field] = Math.max(0, row[field] + by);
  if (db.dailyStats.length > 400) db.dailyStats = db.dailyStats.slice(-400);
}
