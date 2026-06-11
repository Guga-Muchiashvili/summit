// ============================================================
// services/goals.ts — typed goals (metric / daily / simple) + progress
// ============================================================
import { randomUUID } from 'node:crypto';
import type { DB, Goal, Category, GoalType } from '../types.js';
import { generateGoalBreakdown } from './generator.js';
import { CATEGORY_ICONS } from '../content/pools.js';
import { dateKey } from '../periods.js';

/** Progress % by goal type. */
export function goalProgress(db: DB, g: Goal): number {
  if (g.type === 'metric') {
    if (!g.targetAmount) return 0;
    return Math.min(100, Math.round((g.current / g.targetAmount) * 100));
  }
  if (g.type === 'daily') {
    if (!g.daysTarget) return 0;
    return Math.min(100, Math.round((g.daysDone / g.daysTarget) * 100));
  }
  // simple
  if (!g.milestones.length) return 0;
  const done = g.milestones.filter((m) => m.done).length;
  return Math.round((done / g.milestones.length) * 100);
}

export interface NewGoalInput {
  title: string;
  cat: Category;
  type: GoalType;
  horizon?: 'month' | 'quarter';
  targetAmount?: number;
  unit?: string;
  daysTarget?: number;
  milestones?: string[];
  desc?: string;
}

function daysLeftInMonth(): number {
  const now = new Date();
  const last = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  return last - now.getDate() + 1;
}

export async function createGoal(db: DB, input: NewGoalInput): Promise<Goal> {
  const horizon = input.horizon ?? 'month';
  const defaultDays = horizon === 'quarter' ? 90 : daysLeftInMonth();
  const daysTarget = input.daysTarget && input.daysTarget > 0 ? input.daysTarget : defaultDays;
  const targetAmount = input.targetAmount ?? 0;
  const goal: Goal = {
    id: randomUUID(),
    title: input.title.trim(),
    desc: (input.desc ?? '').trim() || (input.type === 'metric' ? 'გაზომვადი მიზანი' : input.type === 'daily' ? 'ყოველდღიური მიზანი' : 'მიზანი'),
    cat: input.cat,
    icon: CATEGORY_ICONS[input.cat] ?? 'target',
    type: input.type,
    horizon,
    targetAmount,
    unit: (input.unit ?? '').trim(),
    current: 0,
    dailyAmount: input.type === 'metric'
      ? Math.max(1, Math.round(targetAmount / Math.max(1, daysTarget)))
      : input.type === 'daily' ? targetAmount : 0,
    daysTarget,
    daysDone: 0,
    milestones: (input.milestones ?? []).filter((m) => m.trim()).map((m) => ({ title: m.trim(), done: false })),
    createdAt: new Date().toISOString(),
    breakdown: { months: [], weeks: [], advice: '' },
  };
  goal.breakdown = await generateGoalBreakdown(goal);
  db.goals.push(goal);
  return goal;
}

/** Toggle a milestone of a simple goal. */
export function toggleMilestone(db: DB, goalId: string, index: number): Goal | null {
  const g = db.goals.find((x) => x.id === goalId);
  if (!g || !g.milestones[index]) return null;
  g.milestones[index].done = !g.milestones[index].done;
  return g;
}

/** Manually log progress for a metric goal. */
export function logProgress(db: DB, goalId: string, amount: number, note = 'ხელით'): Goal | null {
  const g = db.goals.find((x) => x.id === goalId);
  if (!g || g.type !== 'metric') return null;
  g.current = Math.max(0, g.current + amount);
  db.progressLog.push({ goalId, date: dateKey(), amount, note });
  return g;
}
