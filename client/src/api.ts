import type {
  Snapshot, Task, Goal, Reward, CalEvent, Learning, LearningTrack, Category, GoalType, RankId, XpResult,
} from './types';

// ლოკალურად: '' → vite proxy /api. production-ზე: VITE_API_BASE = backend URL.
const BASE = ((import.meta as any).env?.VITE_API_BASE ?? '') + '/api';

async function req<T>(path: string, opts: RequestInit = {}): Promise<T> {
  const res = await fetch(BASE + path, {
    headers: { 'content-type': 'application/json' },
    ...opts,
  });
  if (!res.ok) {
    let body: any = null;
    try { body = await res.json(); } catch { /* ignore */ }
    throw new Error(body?.error ? JSON.stringify(body.error) : `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}
const get = <T,>(p: string) => req<T>(p);
const post = <T,>(p: string, body?: unknown) => req<T>(p, { method: 'POST', body: body ? JSON.stringify(body) : undefined });
const patch = <T,>(p: string, body?: unknown) => req<T>(p, { method: 'PATCH', body: body ? JSON.stringify(body) : undefined });
const del = <T,>(p: string) => req<T>(p, { method: 'DELETE' });

export type XpResponse = XpResult & Snapshot;

export const api = {
  state: () => get<Snapshot>('/state'),
  dashboard: () => get<any>('/dashboard'),

  goals: () => get<{ quarter: Goal[]; monthly: Task[]; weekly: Task[]; daily: Task[] }>('/goals'),
  createGoal: (b: { title: string; cat: Category; type: GoalType; horizon?: 'month' | 'quarter'; targetAmount?: number; unit?: string; daysTarget?: number; milestones?: string[]; desc?: string }) =>
    post<{ goal: Goal }>('/goals', b),
  deleteGoal: (id: string) => del<{ ok: true }>(`/goals/${id}`),
  logProgress: (id: string, amount: number) => post<{ goal: Goal }>(`/goals/${id}/progress`, { amount }),
  toggleMilestone: (id: string, index: number) => post<{ goal: Goal }>(`/goals/${id}/milestone`, { index }),
  goalSuggestions: () => get<{ suggestions: { title: string; cat: Category; type: GoalType }[] }>('/goals/suggestions'),

  tasks: (scope?: 'monthly' | 'weekly' | 'daily') => get<{ tasks: Task[] }>(`/tasks${scope ? `?scope=${scope}` : ''}`),
  completeTask: (id: string) => post<XpResponse & { task: Task; done: boolean }>(`/tasks/${id}/complete`),
  rerollTask: (id: string) => post<{ task: Task } | { error: string }>(`/tasks/${id}/reroll`),
  createTask: (b: { scope?: 'monthly' | 'weekly' | 'daily'; title: string; cat?: Category; xp?: number; sub?: string; time?: string; end?: string }) => post<{ task: Task }>('/tasks', b),
  updateTask: (id: string, b: { title?: string; cat?: Category; time?: string; end?: string; xp?: number }) => patch<{ task: Task }>(`/tasks/${id}`, b),
  deleteTask: (id: string) => del<{ ok: true }>(`/tasks/${id}`),

  challengeToday: () => get<any>('/challenge/today'),
  challengeComplete: () => post<XpResponse & { already?: boolean }>('/challenge/complete'),
  challengeSkip: () => post<XpResponse>('/challenge/skip'),

  learning: () => get<Omit<Learning, 'track'> & { track: LearningTrack; quizDoneToday?: boolean }>('/learning'),
  learningDomains: () => get<{ domains: { id: string; name: string; desc: string; modules: number }[] }>('/learning/domains'),
  setCourse: (domainId: string) => post<{ track: LearningTrack; monthly: Learning['monthly'] }>('/learning/course', { domainId }),
  learningRead: (id: string) => post<XpResponse>(`/learning/read/${id}`),
  quizSubmit: (correct: number) => post<XpResponse & { gained: number; track: LearningTrack; trackLevelUp: boolean }>('/learning/quiz', { correct }),

  ranks: () => get<{ rankInfo: Snapshot['rankInfo']; ranks: Snapshot['ranks']; rewards: Reward[]; xp: number }>('/ranks'),
  addReward: (b: { title: string; sub?: string; emoji?: string; tier: RankId }) => post<{ reward: Reward }>('/rewards', b),
  updateReward: (id: string, b: Partial<{ title: string; sub: string; emoji: string; tier: RankId }>) => patch<{ reward: Reward }>(`/rewards/${id}`, b),
  deleteReward: (id: string) => del<{ ok: true }>(`/rewards/${id}`),
  claimReward: (id: string) => post<{ reward: Reward }>(`/rewards/${id}/claim`),

  stats: () => get<any>('/stats'),

  calendarStatus: () => get<{ connected: boolean; mode: string; email: string | null; googleAvailable: boolean }>('/calendar/status'),
  calendarEvents: () => get<{ events: CalEvent[] }>('/calendar/events'),
  calendarDisconnect: () => post<{ ok: true }>('/calendar/disconnect'),
  calendarSync: () => post<{ pushed: number }>('/calendar/sync'),
  createEvent: (b: { title: string; cat?: Category; date: string; start: number; end: number; taskId?: string; goalId?: string }) => post<{ event: any }>('/events', b),
  updateEvent: (id: string, b: { title?: string; cat?: Category; date?: string; start?: number; end?: number }) => patch<{ event: any }>(`/events/${id}`, b),
  deleteEvent: (id: string) => del<{ ok: true }>(`/events/${id}`),
  advice: () => get<{ advice: string[] }>('/advice'),

  prefs: (b: Record<string, unknown>) => post<{ prefs: any }>('/profile/prefs', b),
  profile: (b: Record<string, unknown>) => post<{ profile: any }>('/profile', b),

  grantXp: (amount: number) => post<XpResponse>('/admin/grant-xp', { amount }),
  regenerate: () => post<{ ok: true }>('/admin/regenerate'),
  penalties: () => post<XpResponse & { lost: number }>('/admin/penalties'),
};
