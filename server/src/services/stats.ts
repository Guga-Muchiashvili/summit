// ============================================================
// services/stats.ts — derive analytics from xpLog + dailyStats
// ============================================================
import type { DB, Category } from '../types.js';
import { dateKey } from '../periods.js';
import { goalProgress } from './goals.js';

const KA_DOW_SHORT = ['ორშ', 'სამ', 'ოთხ', 'ხუთ', 'პარ', 'შაბ', 'კვ'];

const CAT_COLOR: Record<Category, string> = {
  lesson: '#b794f6', physical: '#4ec77f', work: '#6aa8ff', study: '#f7c84a',
  reading: '#38cfe0', skill: '#f57fb3', challenge: '#ff8c42', free: '#8b8275',
};
const CAT_ICON: Record<Category, string> = {
  lesson: 'coins', physical: 'run', work: 'chart', study: 'book',
  reading: 'book', skill: 'sparkle', challenge: 'bolt', free: 'star',
};

function dowShort(d: Date): string {
  return KA_DOW_SHORT[(d.getDay() + 6) % 7];
}

export function computeStats(db: DB) {
  // --- XP earned per day, last 14 days ---
  const earnedByDay = new Map<string, number>();
  for (const e of db.xpLog) {
    if (e.delta <= 0) continue;
    const k = e.date.slice(0, 10);
    earnedByDay.set(k, (earnedByDay.get(k) ?? 0) + e.delta);
  }
  const xpHistory: { d: string; xp: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const k = dateKey(d);
    xpHistory.push({ d: dowShort(d), xp: earnedByDay.get(k) ?? 0 });
  }
  const weekTotal = xpHistory.slice(-7).reduce((s, h) => s + h.xp, 0);
  const nonZero = xpHistory.filter((h) => h.xp > 0);
  const avg = nonZero.length ? Math.round(nonZero.reduce((s, h) => s + h.xp, 0) / nonZero.length) : 0;

  // --- completion ---
  const completed = db.dailyStats.reduce((s, d) => s + d.completed, 0);
  const skipped = db.dailyStats.reduce((s, d) => s + d.skipped, 0);
  const totalCnt = completed + skipped;
  const completionPct = totalCnt ? Math.round((completed / totalCnt) * 100) : 0;

  // --- streak heatmap, last 35 days (5 weeks) intensity 0-3 ---
  const statByDay = new Map(db.dailyStats.map((d) => [d.date, d.completed]));
  const heatmap: number[] = [];
  for (let i = 34; i >= 0; i--) {
    const k = dateKey(new Date(Date.now() - i * 86400000));
    const c = statByDay.get(k) ?? 0;
    heatmap.push(c >= 5 ? 3 : c >= 3 ? 2 : c >= 1 ? 1 : 0);
  }

  // --- tracks: current learning track + goals as progress tracks ---
  const tracks: { name: string; level: number; pct: number; color: string; icon: string }[] = [];
  if (db.learning.track.name) {
    tracks.push({
      name: db.learning.track.name,
      level: db.learning.track.level,
      pct: db.learning.track.pct,
      color: '#b794f6',
      icon: 'columns',
    });
  }
  for (const g of db.goals) {
    const pct = goalProgress(db, g);
    tracks.push({
      name: g.title,
      level: Math.max(1, Math.ceil(pct / 20)),
      pct,
      color: CAT_COLOR[g.cat],
      icon: CAT_ICON[g.cat],
    });
  }

  return {
    tiles: { totalXp: db.state.xp, weekTotal, avg, streak: db.state.streak },
    xpHistory,
    completion: { pct: completionPct, completed, skipped },
    heatmap,
    tracks,
  };
}
