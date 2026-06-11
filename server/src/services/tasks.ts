// ============================================================
// services/tasks.ts — complete/uncomplete a task: XP + streak + stats + goal progress
// ============================================================
import type { DB, Task } from '../types.js';
import { addXp, touchStreakOnCompletion, xpMult, bumpDailyStat, type XpResult } from './leveling.js';
import { dateKey } from '../periods.js';

export interface ToggleResult extends XpResult {
  task: Task;
  done: boolean;
}

/** Apply (or reverse) a task's contribution to its linked goal. */
function applyGoalProgress(db: DB, task: Task, done: boolean): void {
  if (!task.goalId) return;
  const g = db.goals.find((x) => x.id === task.goalId);
  if (!g) return;
  const sign = done ? 1 : -1;
  if (g.type === 'metric' && task.amount) {
    g.current = Math.max(0, g.current + sign * task.amount);
    db.progressLog.push({ goalId: g.id, date: dateKey(), amount: sign * task.amount, note: 'დღიური თასქი' });
  } else if (g.type === 'daily') {
    g.daysDone = Math.max(0, g.daysDone + sign);
  }
}

export function toggleTask(db: DB, id: string): ToggleResult | null {
  const task = db.tasks.find((t) => t.id === id);
  if (!task) return null;

  const nowDone = !task.done;
  task.done = nowDone;
  const amount = task.xp * xpMult(db);

  let result: XpResult;
  if (nowDone) {
    result = addXp(db, amount, `შესრულდა: ${task.title}`);
    touchStreakOnCompletion(db);
    bumpDailyStat(db, 'completed', 1);
  } else {
    result = addXp(db, -amount, `გაუქმდა: ${task.title}`);
    bumpDailyStat(db, 'completed', -1);
  }
  applyGoalProgress(db, task, nowDone);
  return { ...result, task, done: nowDone };
}
