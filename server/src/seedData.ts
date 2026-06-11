import { randomUUID } from 'node:crypto';
import type { Profile, AppState, Learning, Reward, DB } from './types.js';
import { DEFAULT_REWARDS } from './content/pools.js';

export function defaultProfile(): Profile {
  return {
    name: 'მოგზაური',
    initials: 'მ',
    title: 'მწვერვალისკენ',
    joined: 'წევრი ' + new Date().getFullYear() + ' წლიდან',
    prefs: { dayStartHour: 7, focusBlocks: 3, autoPush: true, penalties: true, hardMode: false },
  };
}

export function defaultState(): AppState {
  return {
    xp: 0, streak: 0, bestStreak: 0,
    lastActiveDate: null, lastDailyKey: null, lastWeeklyKey: null, lastMonthlyKey: null, lastQuizKey: null,
  };
}

export function emptyLearning(): Learning {
  return {
    monthly: { periodKey: '', domain: '', desc: '', challenge: '' },
    weekly: { periodKey: '', topic: '', challenge: '' },
    daily: { periodKey: '', topic: '', challenge: '' },
    track: {
      name: '', level: 1, levelName: 'დამწყები', pct: 0, xpInLevel: 0, xpForLevel: 500,
      desc: '', reading: [], quiz: { topic: '', xpPerQ: 20, questions: [] },
      curriculum: [], actionPlan: [], resources: { books: [], videos: [], courses: [] },
    },
  };
}

/** Curated reward base (random unlock on level-up). User can edit/add. */
export function defaultRewards(): Reward[] {
  return DEFAULT_REWARDS.map((r) => ({
    id: randomUUID(), title: r.title, sub: r.sub, emoji: r.emoji, tier: r.tier,
    unlocked: false, claimedAt: null,
  }));
}

/** A complete empty DB document (used by db.ts on first run). */
export function emptyDB(): DB {
  return {
    profile: defaultProfile(),
    state: defaultState(),
    goals: [],
    tasks: [],
    events: [],
    learning: emptyLearning(),
    rewards: defaultRewards(),
    calendarConn: { connected: true, mode: 'demo', email: undefined, tokens: null },
    xpLog: [],
    dailyStats: [],
    progressLog: [],
  };
}
