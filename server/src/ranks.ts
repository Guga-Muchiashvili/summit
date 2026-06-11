import type { RankId } from './types.js';

export interface Rank {
  id: RankId;
  name: string;
  min: number;
  color: string;
  icon: 'shield' | 'diamond';
}

// დიზაინიდან verbatim (data.jsx → RANKS)
export const RANKS: Rank[] = [
  { id: 'bronze', name: 'ბრინჯაო', min: 0, color: '#cd7f47', icon: 'shield' },
  { id: 'silver', name: 'ვერცხლი', min: 1000, color: '#c7cdd6', icon: 'shield' },
  { id: 'gold', name: 'ოქრო', min: 2500, color: '#f7c84a', icon: 'shield' },
  { id: 'platinum', name: 'პლატინა', min: 5000, color: '#7fe3d6', icon: 'shield' },
  { id: 'diamond', name: 'ბრილიანტი', min: 9000, color: '#8fb8ff', icon: 'diamond' },
];

export interface RankInfo {
  cur: Rank;
  next: Rank | null;
  idx: number;
  pct: number;
  floor: number;
  ceil: number;
  toNext: number;
}

// დიზაინის currentRankInfo() ლოგიკა
export function currentRankInfo(xp: number): RankInfo {
  let idx = 0;
  for (let i = 0; i < RANKS.length; i++) if (xp >= RANKS[i].min) idx = i;
  const cur = RANKS[idx];
  const next = RANKS[idx + 1] || null;
  const floor = cur.min;
  const ceil = next ? next.min : cur.min + 4000;
  const pct = Math.min(100, Math.round(((xp - floor) / (ceil - floor)) * 100));
  return { cur, next, idx, pct, floor, ceil, toNext: next ? ceil - xp : 0 };
}

export function rankIndexById(id: RankId): number {
  return RANKS.findIndex((r) => r.id === id);
}
