// ============================================================
// services/generator.ts — v2: goal-driven tasks + random learning/challenges.
// ============================================================
import { randomUUID } from 'node:crypto';
import {
  DOMAINS, WEEKLY_TOPICS, CHALLENGE_POOLS, SKILLS, SKILLS_MONTHLY, GOAL_PHRASES, CATEGORY_ICONS,
  type Domain,
} from '../content/pools.js';
import { resourcesFor } from '../content/resources.js';
import { dailyTopicFor, quizPoolFor } from '../content/dailytopics.js';
import { hashSeed, rng, pick, dateKey, mondayOf } from '../periods.js';

/** დომენი სახელით (fallback — პირველი). */
export function domainByName(name: string): Domain {
  return DOMAINS.find((d) => d.name === name) ?? DOMAINS[0];
}

function skillTask(scope: 'daily' | 'weekly' | 'monthly', r: () => number): { title: string; xp: number } {
  if (scope === 'monthly') return { title: pick(SKILLS_MONTHLY, r), xp: 150 };
  return { title: pick(SKILLS, r), xp: scope === 'weekly' ? 45 : 15 };
}

export function chooseDomainById(id: string): Domain | undefined {
  return DOMAINS.find((d) => d.id === id);
}
export function listDomains() {
  return DOMAINS.map((d) => ({ id: d.id, name: d.name, desc: d.desc, modules: d.curriculum.length }));
}
import { generateJSON } from './llm.js';
import type {
  Goal, GoalBreakdown, Task, Scope, Kind, LearningTrack, Learning, Category, GoalType, Prefs, ScheduledEvent, DB,
} from '../types.js';

function fill(s: string, goal: Goal): string {
  const metric = goal.type === 'metric' && goal.targetAmount ? `${goal.targetAmount} ${goal.unit}`.trim() : (goal.targetAmount ? String(goal.targetAmount) : goal.title);
  return s.replace(/\{metric\}/g, metric).replace(/\{goal\}/g, goal.title);
}

function mkTask(
  p: { title: string; sub: string; cat: Category; xp: number; amount?: number },
  scope: Scope, periodKey: string, extra: Partial<Task> = {},
): Task {
  return {
    id: randomUUID(), scope, kind: extra.kind ?? 'task',
    title: p.title, sub: p.sub, cat: p.cat, xp: p.xp, done: false,
    periodKey, rerollsUsed: 0, amount: p.amount ?? 0, ...extra,
  };
}

// ============================================================
// მიზნის breakdown
// ============================================================
export async function generateGoalBreakdown(goal: Goal): Promise<GoalBreakdown> {
  const local = (): GoalBreakdown => {
    const p = GOAL_PHRASES[goal.cat] ?? GOAL_PHRASES.free;
    return {
      months: p.months.map((m, i) => ({ title: fill(m, goal), pct: [20, 8, 2][i] ?? 5 })),
      weeks: p.weeks.map((w, i) => ({ title: fill(w, goal), pct: [30, 15, 10, 5][i] ?? 0 })),
      advice: fill(p.advice, goal),
    };
  };
  const system =
    'შენ ხარ პროდუქტიულობის ქოუჩი. დაშალე მომხმარებლის მიზანი. უპასუხე ქართულად JSON-ით: ' +
    '{"months":[{"title":string,"pct":number}×3],"weeks":[{"title":string,"pct":number}],"advice":string}. ' +
    'advice — 2-3 წინადადება, როგორ გადაანაწილოს დრო Google Calendar-ში (კონკრეტული დღეები/საათები).';
  const user = `მიზანი: „${goal.title}“\nტიპი: ${goal.type}\nმაჩვენებელი: ${goal.targetAmount} ${goal.unit}\nკატეგორია: ${goal.cat}`;
  const res = await generateJSON<GoalBreakdown>(system, user, local);
  if (!res || !Array.isArray(res.months) || res.months.length === 0) return local();
  return {
    months: res.months.slice(0, 3).map((m: any) => ({ title: String(m.title), pct: Number(m.pct) || 0 })),
    weeks: (Array.isArray(res.weeks) ? res.weeks : []).slice(0, 6).map((w: any) => ({ title: String(w.title), pct: Number(w.pct) || 0 })),
    advice: String(res.advice || local().advice),
  };
}

// ============================================================
// სასწავლო — დომენი + curriculum + action plan
// ============================================================
export function chooseMonthlyDomain(monthKeyStr: string): Domain {
  return pick(DOMAINS, rng(hashSeed('domain:' + monthKeyStr)));
}

function buildActionPlan(domain: Domain): string[] {
  // curriculum-ის განაწილება თვის კვირებზე + ფინალური გამოწვევა
  const plan = domain.curriculum.map((m, i) => `კვირა ${Math.min(4, i + 1)}: ${m.title} — ${m.focus}`);
  plan.push(`ფინალი: ${domain.monthlyChallenge}`);
  return plan;
}

export function buildTrack(domain: Domain, prev?: LearningTrack): LearningTrack {
  const resources = resourcesFor(domain.id);
  if (prev && prev.name === domain.name) return { ...prev, resources: prev.resources ?? resources };
  return {
    name: domain.name, level: 1, levelName: 'დამწყები', pct: 0, xpInLevel: 0, xpForLevel: 500,
    desc: domain.desc,
    reading: domain.reading.map((rd) => ({ id: randomUUID(), title: rd.title, sub: rd.sub, type: rd.type, done: false })),
    quiz: { topic: domain.name, xpPerQ: 20, questions: quizPoolFor(domain.id, domain.quiz) },
    curriculum: domain.curriculum,
    actionPlan: buildActionPlan(domain),
    resources,
  };
}

export function generateMonthlyLearning(monthKeyStr: string): Learning['monthly'] {
  const d = chooseMonthlyDomain(monthKeyStr);
  return { periodKey: monthKeyStr, domain: d.name, desc: d.desc, challenge: d.monthlyChallenge };
}

export function generateWeeklyLearning(weekKeyStr: string): Learning['weekly'] {
  const t = pick(WEEKLY_TOPICS, rng(hashSeed('weeklytopic:' + weekKeyStr)));
  return { periodKey: weekKeyStr, topic: t.topic, challenge: t.challenge };
}

export function generateDailyLearning(dayKeyStr: string, domainName: string, weeklyTopic = ''): Learning['daily'] {
  const d = domainByName(domainName);
  const seed = hashSeed('dailytopic:' + dayKeyStr);
  const topic = dailyTopicFor(d.id, d.dailyTopics, seed, weeklyTopic);
  const challenge = pick(CHALLENGE_POOLS.daily.physical, rng(seed)).title;
  return { periodKey: dayKeyStr, topic, challenge };
}

// ============================================================
// თასქების გენერაცია — მხოლოდ random (learning/challenge); goal-driven ცალკე
// ============================================================
export function generateMonthlyTasks(_goals: Goal[], monthKeyStr: string): Task[] {
  const r = rng(hashSeed('mc:' + monthKeyStr));
  const d = chooseMonthlyDomain(monthKeyStr);
  const ph = pick(CHALLENGE_POOLS.monthly.physical, r);
  const sk = skillTask('monthly', r);
  return [
    mkTask({ title: ph.title, sub: 'თვის ფიზიკური გამოწვევა', cat: 'physical', xp: ph.xp }, 'monthly', monthKeyStr, { kind: 'challenge' }),
    mkTask({ title: sk.title, sub: 'თვის უნარის გამოწვევა', cat: 'skill', xp: sk.xp }, 'monthly', monthKeyStr, { kind: 'challenge' }),
    mkTask({ title: 'თვის სასწავლო გამოწვევა', sub: d.name + ' · ' + d.monthlyChallenge, cat: 'study', xp: 120 }, 'monthly', monthKeyStr, { kind: 'challenge' }),
  ];
}

// კვირაში მხოლოდ ფიზიკური + უნარი (სასწავლო გამოწვევა აღარ)
export function generateWeeklyTasks(_goals: Goal[], weekKeyStr: string): Task[] {
  const r = rng(hashSeed('wc:' + weekKeyStr));
  const ph = pick(CHALLENGE_POOLS.weekly.physical, r);
  const sk = skillTask('weekly', r);
  return [
    mkTask({ title: ph.title, sub: 'კვირის ფიზიკური გამოწვევა', cat: 'physical', xp: ph.xp }, 'weekly', weekKeyStr, { kind: 'challenge' }),
    mkTask({ title: sk.title, sub: 'კვირის უნარის გამოწვევა', cat: 'skill', xp: sk.xp }, 'weekly', weekKeyStr, { kind: 'challenge' }),
  ];
}

const DAY_SLOTS = [
  ['07:00', '07:45'], ['08:00', '08:45'], ['10:00', '11:00'], ['13:00', '13:45'],
  ['15:00', '16:00'], ['17:30', '18:15'], ['20:00', '20:45'], ['21:00', '21:30'],
];
function shiftTime(hhmm: string, shiftH: number): string {
  if (!shiftH) return hhmm;
  const [h, m] = hhmm.split(':').map(Number);
  let nh = h + shiftH; if (nh < 0) nh = 0; if (nh > 23) nh = 23;
  return String(nh).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}

/** დღიური ქვე-თასქი ერთი მიზნისთვის (goal-driven). */
function goalDailyTask(goal: Goal, dayKeyStr: string): Task | null {
  if (goal.type === 'metric') {
    const amt = goal.dailyAmount || Math.max(1, Math.round(goal.targetAmount / Math.max(1, goal.daysTarget)));
    return mkTask(
      { title: `${goal.title} — ${amt} ${goal.unit}`.trim(), sub: `მიზანი: ${goal.targetAmount} ${goal.unit}`.trim(), cat: goal.cat, xp: 35, amount: amt },
      'daily', dayKeyStr, { goalId: goal.id },
    );
  }
  if (goal.type === 'daily') {
    return mkTask(
      { title: goal.title, sub: `ყოველდღიური მიზანი · ${goal.daysDone}/${goal.daysTarget} დღე`, cat: goal.cat, xp: 30 },
      'daily', dayKeyStr, { goalId: goal.id },
    );
  }
  return null; // simple goals — milestone checklist in Goals, no daily task
}

export function generateDailyTasks(goals: Goal[], dayKeyStr: string, domainName: string, _prefs: Prefs): Task[] {
  const r = rng(hashSeed('daily:' + dayKeyStr));
  const blocks: Task[] = [];

  // goal-driven (metric + daily)
  for (const g of goals) {
    const t = goalDailyTask(g, dayKeyStr);
    if (t) blocks.push(t);
  }

  // daily challenges — ფიზიკური + უნარი (+ სწავლა ქვემოთ)
  const ph = pick(CHALLENGE_POOLS.daily.physical, r);
  const sk = skillTask('daily', r);
  blocks.push(mkTask({ title: ph.title, sub: 'დღის ფიზიკური გამოწვევა', cat: 'physical', xp: ph.xp }, 'daily', dayKeyStr, { kind: 'challenge' }));
  blocks.push(mkTask({ title: sk.title, sub: 'დღის უნარის გამოწვევა', cat: 'skill', xp: sk.xp }, 'daily', dayKeyStr, { kind: 'challenge' }));

  // daily learning micro (study) — შენი აქტიური თემიდან, ყოველდღე სხვა
  const d = domainByName(domainName);
  const dl = generateDailyLearning(dayKeyStr, domainName, '');
  blocks.push(mkTask({ title: 'სწავლა: ' + d.name, sub: dl.topic, cat: 'study', xp: 35 }, 'daily', dayKeyStr, { kind: 'learning' }));

  // დრო ავტომატურად აღარ ენიჭება — მომხმარებელი თვითონ ჩასვამ კალენდარში სასურველ დროზე.
  return blocks;
}

/** ახალი მიზნის შექმნისას — დღევანდელი goal-task (თუ აქვს). */
export function buildGoalTasks(goal: Goal, dayKeyStr: string): Task[] {
  const t = goalDailyTask(goal, dayKeyStr);
  return t ? [t] : [];
}

// ============================================================
// კალენდრის ბლოკები — სინქრონი დღის გეგმასთან (in-app + Google auto-push)
// დღევანდელ დღეს — რეალური დღის გეგმიდან (დროიანი თასქები);
// დანარჩენ დღეებზე — მიზნების პროექცია ფიქს. დროზე.
// ============================================================
function parseTimeToHours(t?: string): number | null {
  if (!t) return null;
  const [h, m] = t.split(':').map(Number);
  if (Number.isNaN(h)) return null;
  return h + (m || 0) / 60;
}

export function buildWeekEvents(db: DB): ScheduledEvent[] {
  const monday = mondayOf();
  const todayKey = dateKey();
  const startHour = db.profile.prefs.dayStartHour || 7;
  const out: ScheduledEvent[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday); d.setDate(monday.getDate() + i);
    const dk = dateKey(d);
    if (dk === todayKey) {
      for (const t of db.tasks.filter((x) => x.scope === 'daily' && x.periodKey === dk && x.time)) {
        const start = parseTimeToHours(t.time);
        if (start == null) continue;
        const endH = parseTimeToHours(t.end);
        const dur = endH != null && endH > start ? endH - start : 1;
        out.push({ id: randomUUID(), date: dk, start, dur, title: t.title, cat: t.cat, goalId: t.goalId, googleEventId: null });
      }
    } else {
      let slot = 0;
      for (const g of db.goals) {
        if (g.type === 'simple') continue;
        out.push({ id: randomUUID(), date: dk, start: Math.min(21, startHour + slot), dur: 1, title: g.title, cat: g.cat, goalId: g.id, googleEventId: null });
        slot += 1;
      }
    }
  }
  return out;
}

// ============================================================
// AI რჩევები — რა მიზნები დაამატოს მომხმარებელმა
// ============================================================
const SUGGESTION_BASE: { title: string; cat: Category; type: GoalType }[] = [
  { title: '50 კმ სირბილი თვეში', cat: 'physical', type: 'metric' },
  { title: 'ყოველდღე 10 000 ნაბიჯი', cat: 'physical', type: 'daily' },
  { title: 'წაიკითხე 2 წიგნი თვეში', cat: 'reading', type: 'metric' },
  { title: 'ისწავლე 300 ახალი სიტყვა ენაზე', cat: 'study', type: 'metric' },
  { title: 'ყოველდღე 15 წთ მედიტაცია', cat: 'free', type: 'daily' },
  { title: 'დაასრულე 1 პორტფოლიო-პროექტი', cat: 'skill', type: 'simple' },
  { title: 'ნახევარმარათონი (21 კმ)', cat: 'physical', type: 'simple' },
  { title: 'ყოველდღე 30 წთ უნარის ვარჯიში', cat: 'skill', type: 'daily' },
];

export async function generateGoalSuggestions(goals: Goal[]): Promise<{ title: string; cat: Category; type: GoalType }[]> {
  const cats = new Set(goals.map((g) => g.cat));
  const local = () => SUGGESTION_BASE.filter((s) => !cats.has(s.cat)).slice(0, 4)
    .concat(SUGGESTION_BASE.slice(0, 4)).slice(0, 4);
  if (!goals.length) return SUGGESTION_BASE.slice(0, 4);
  const system =
    'შენ ხარ პროდუქტიულობის ქოუჩი. მომხმარებლის არსებული მიზნების მიხედვით შესთავაზე 4 ახალი, ' +
    'დამაბალანსებელი მიზანი. JSON: {"suggestions":[{"title":string,"cat":"physical|skill|study|reading|lesson|work|free","type":"metric|daily|simple"}]}';
  const user = 'არსებული მიზნები:\n' + goals.map((g) => `• ${g.title} (${g.cat})`).join('\n');
  const res = await generateJSON<{ suggestions: any[] }>(system, user, () => ({ suggestions: local() }));
  const valid = (Array.isArray(res.suggestions) ? res.suggestions : []).filter((s) => s && s.title).slice(0, 4)
    .map((s) => ({ title: String(s.title), cat: (s.cat ?? 'free') as Category, type: (s.type ?? 'simple') as GoalType }));
  return valid.length ? valid : local();
}

// ============================================================
// Reroll — weekly/monthly challenge თასქის თემის შეცვლა
// ============================================================
export function rerollTaskContent(task: Task, _goals: Goal[]): Partial<Task> {
  const r = rng(hashSeed('reroll:' + task.id + ':' + task.rerollsUsed + ':' + Date.now()));
  const scope = (task.scope === 'monthly' ? 'monthly' : task.scope === 'weekly' ? 'weekly' : 'daily') as 'monthly' | 'weekly' | 'daily';
  if (task.cat === 'physical') {
    const c = pick(CHALLENGE_POOLS[scope].physical, r);
    return { title: c.title, xp: c.xp, rerollsUsed: task.rerollsUsed + 1 };
  }
  if (task.cat === 'skill') {
    const c = skillTask(scope, r);
    return { title: c.title, xp: c.xp, rerollsUsed: task.rerollsUsed + 1 };
  }
  // study challenge → new domain
  const d = pick(DOMAINS, r);
  return { title: 'თვის სასწავლო გამოწვევა', sub: d.name + ' · ' + d.monthlyChallenge, rerollsUsed: task.rerollsUsed + 1 };
}

// ============================================================
// კალენდრის რჩევა
// ============================================================
export async function generateCalendarAdvice(goals: Goal[]): Promise<string[]> {
  const local = (): string[] => {
    if (!goals.length) return ['დაამატე მიზანი, რომ AI-მ შემოგთავაზოს დროის გადანაწილება კალენდარში.'];
    return goals.map((g) => {
      const p = GOAL_PHRASES[g.cat] ?? GOAL_PHRASES.free;
      return `„${g.title}“ — ${fill(p.advice, g)}`;
    });
  };
  if (!goals.length) return local();
  const system =
    'შენ ხარ პროდუქტიულობის ქოუჩი. მიზნების მიხედვით ურჩიე დროის გადანაწილება Google Calendar-ში. ' +
    'უპასუხე ქართულად JSON-ით: {"advice":[string,...]} — თითო მიზანზე 1 კონკრეტული რჩევა (დღეები/საათები).';
  const user = goals.map((g) => `• ${g.title} (${g.targetAmount} ${g.unit}, ${g.type}, ${g.cat})`).join('\n');
  const res = await generateJSON<{ advice: string[] }>(system, user, () => ({ advice: local() }));
  return Array.isArray(res.advice) && res.advice.length ? res.advice.map(String) : local();
}

export { CATEGORY_ICONS };
