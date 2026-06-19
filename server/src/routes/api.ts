// ============================================================
// routes/api.ts — all REST endpoints for მწვერვალი (Summit)
// ============================================================
import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { load, update, reset } from '../store.js';
import { currentRankInfo, RANKS } from '../ranks.js';
import { dateKey, weekKey, monthKey, dowNameKa, monthNameKa, hashSeed } from '../periods.js';
import { quizPoolFor, dailyQuiz } from '../content/dailytopics.js';
import { ensureCurrentPeriods, regenerateCurrentPlans, runPenaltiesNow, removeGoalEvents } from '../scheduler/rollover.js';
import { toggleTask } from '../services/tasks.js';
import { addXp } from '../services/leveling.js';
import { createGoal, goalProgress, logProgress, toggleMilestone } from '../services/goals.js';
import { buildGoalTasks, rerollTaskContent, generateCalendarAdvice, listDomains, chooseDomainById, buildTrack, generateGoalSuggestions } from '../services/generator.js';
import { computeStats } from '../services/stats.js';
import * as cal from '../services/calendar.js';
import { DOMAINS } from '../content/pools.js';
import { resourcesFor } from '../content/resources.js';
import type { Category, DB, RankId, Task, GoalType } from '../types.js';

const CATEGORIES = ['lesson', 'physical', 'work', 'study', 'reading', 'skill', 'challenge', 'free'] as const;
const GOAL_TYPES = ['metric', 'daily', 'simple'] as const;
const RANK_IDS = ['bronze', 'silver', 'gold', 'platinum', 'diamond'] as const;

export const api = Router();

// ensure plans exist before any data read/write
api.use(async (_req, _res, next) => {
  try { await ensureCurrentPeriods(); next(); }
  catch (e) { next(e); }
});

function snapshot(db: DB) {
  return { profile: db.profile, state: db.state, rankInfo: currentRankInfo(db.state.xp), ranks: RANKS };
}
function rerollsLeft(t: Task) { return Math.max(0, 3 - t.rerollsUsed); }

const CLIENT_URL = process.env.CLIENT_URL ?? 'http://localhost:5173';

// ---------- state / dashboard / profile ----------
api.get('/state', async (_req, res) => {
  res.json(snapshot(await load()));
});

api.get('/dashboard', async (_req, res) => {
  const db = await load();
  const dk = dateKey();
  const today = db.tasks.filter((t) => t.scope === 'daily' && t.periodKey === dk);
  const now = new Date();
  res.json({
    ...snapshot(db),
    date: { dow: dowNameKa(now), day: now.getDate(), month: monthNameKa(now) },
    todayPlan: today,
    goalsPreview: db.goals.slice(0, 3).map((g) => ({ id: g.id, title: g.title, cat: g.cat, pct: goalProgress(db, g) })),
    rewardsPreview: db.rewards.filter((r) => r.unlocked).slice(0, 3),
    learning: db.learning,
  });
});

const prefsSchema = z.object({
  dayStartHour: z.number().min(0).max(23).optional(),
  focusBlocks: z.number().min(1).max(8).optional(),
  autoPush: z.boolean().optional(),
  penalties: z.boolean().optional(),
  hardMode: z.boolean().optional(),
});
api.post('/profile/prefs', async (req, res) => {
  const parsed = prefsSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const db = await update((d) => { Object.assign(d.profile.prefs, parsed.data); return d; });
  res.json({ prefs: db.profile.prefs });
});

const profileSchema = z.object({
  name: z.string().min(1).optional(),
  title: z.string().optional(),
  initials: z.string().max(3).optional(),
});
api.post('/profile', async (req, res) => {
  const parsed = profileSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const db = await update((d) => { Object.assign(d.profile, parsed.data); return d; });
  res.json({ profile: db.profile });
});

// ---------- goals ----------
api.get('/goals', async (_req, res) => {
  const db = await load();
  const mk = monthKey(), wk = weekKey(), dk = dateKey();
  const mapTask = (t: Task) => ({
    id: t.id, title: t.title, sub: t.sub, cat: t.cat, kind: t.kind, xp: t.xp,
    done: t.done, goalId: t.goalId,
    goalTitle: t.goalId ? db.goals.find((g) => g.id === t.goalId)?.title : undefined,
    rerollsUsed: t.rerollsUsed, rerollsLeft: rerollsLeft(t),
  });
  res.json({
    quarter: db.goals.map((g) => ({ ...g, pct: goalProgress(db, g) })),
    monthly: db.tasks.filter((t) => t.scope === 'monthly' && t.periodKey === mk).map(mapTask),
    weekly: db.tasks.filter((t) => t.scope === 'weekly' && t.periodKey === wk).map(mapTask),
    daily: db.tasks.filter((t) => t.scope === 'daily' && t.periodKey === dk).map(mapTask),
  });
});

api.get('/goals/suggestions', async (_req, res) => {
  const db = await load();
  const suggestions = await generateGoalSuggestions(db.goals);
  res.json({ suggestions });
});

const goalSchema = z.object({
  title: z.string().min(1),
  cat: z.enum(CATEGORIES),
  type: z.enum(GOAL_TYPES),
  horizon: z.enum(['month', 'quarter']).optional(),
  targetAmount: z.number().optional(),
  unit: z.string().optional(),
  daysTarget: z.number().optional(),
  milestones: z.array(z.string()).optional(),
  desc: z.string().optional(),
});
api.post('/goals', async (req, res, next) => {
  const parsed = goalSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  try {
    const goal = await update(async (db) => {
      const g = await createGoal(db, parsed.data);
      db.tasks.push(...buildGoalTasks(g, dateKey()));
      return g;
    });
    res.json({ goal });
  } catch (e) { next(e); }
});

api.delete('/goals/:id', async (req, res) => {
  await update((db) => {
    db.goals = db.goals.filter((g) => g.id !== req.params.id);
    db.tasks = db.tasks.filter((t) => t.goalId !== req.params.id);
    removeGoalEvents(db, req.params.id);
    return db;
  });
  res.json({ ok: true });
});

const progressSchema = z.object({ amount: z.number() });
api.post('/goals/:id/progress', async (req, res) => {
  const parsed = progressSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const g = await update((db) => logProgress(db, req.params.id, parsed.data.amount));
  if (!g) return res.status(400).json({ error: 'not-metric-or-missing' });
  const db = await load();
  res.json({ goal: { ...g, pct: goalProgress(db, g) } });
});

const milestoneSchema = z.object({ index: z.number().int().min(0) });
api.post('/goals/:id/milestone', async (req, res) => {
  const parsed = milestoneSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const g = await update((db) => toggleMilestone(db, req.params.id, parsed.data.index));
  if (!g) return res.status(404).json({ error: 'not found' });
  const db = await load();
  res.json({ goal: { ...g, pct: goalProgress(db, g) } });
});

// ---------- tasks ----------
api.get('/tasks', async (req, res) => {
  const db = await load();
  const scope = req.query.scope as string | undefined;
  const key = scope === 'monthly' ? monthKey() : scope === 'weekly' ? weekKey() : dateKey();
  let tasks = db.tasks;
  if (scope) tasks = tasks.filter((t) => t.scope === scope && t.periodKey === key);
  res.json({ tasks: tasks.map((t) => ({ ...t, rerollsLeft: rerollsLeft(t) })) });
});

// user-created task (ad-hoc)
const newTaskSchema = z.object({
  scope: z.enum(['monthly', 'weekly', 'daily']).default('daily'),
  title: z.string().min(1),
  cat: z.enum(CATEGORIES).default('free'),
  xp: z.number().min(0).max(500).optional(),
  sub: z.string().optional(),
  time: z.string().optional(),
  end: z.string().optional(),
});
api.post('/tasks', async (req, res) => {
  const parsed = newTaskSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const p = parsed.data;
  const periodKey = p.scope === 'monthly' ? monthKey() : p.scope === 'weekly' ? weekKey() : dateKey();
  const task: Task = {
    id: randomUUID(), scope: p.scope, kind: 'task', title: p.title, sub: p.sub ?? 'ჩემი ამოცანა',
    cat: p.cat, xp: p.xp ?? 20, done: false, periodKey, rerollsUsed: 0, amount: 0, time: p.time, end: p.end,
  };
  await update((db) => { db.tasks.push(task); return db; });
  res.json({ task: { ...task, rerollsLeft: rerollsLeft(task) } });
});

const taskPatchSchema = z.object({
  title: z.string().optional(),
  cat: z.enum(CATEGORIES).optional(),
  time: z.string().optional(),
  end: z.string().optional(),
  xp: z.number().min(0).max(500).optional(),
});
api.patch('/tasks/:id', async (req, res) => {
  const parsed = taskPatchSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const out = await update((db) => {
    const t = db.tasks.find((x) => x.id === req.params.id);
    if (!t) return null;
    Object.assign(t, parsed.data);
    return t;
  });
  if (!out) return res.status(404).json({ error: 'not found' });
  res.json({ task: { ...out, rerollsLeft: rerollsLeft(out) } });
});

api.delete('/tasks/:id', async (req, res) => {
  await update((db) => { db.tasks = db.tasks.filter((t) => t.id !== req.params.id); return db; });
  res.json({ ok: true });
});

api.post('/tasks/:id/complete', async (req, res) => {
  const result = await update((db) => toggleTask(db, req.params.id));
  if (!result) return res.status(404).json({ error: 'not found' });
  const db = await load();
  res.json({ ...result, ...snapshot(db) });
});

api.post('/tasks/:id/reroll', async (req, res) => {
  const out = await update((db) => {
    const t = db.tasks.find((x) => x.id === req.params.id);
    if (!t) return { error: 'not found' as const };
    if (t.scope === 'daily') return { error: 'daily-not-rerollable' as const };
    if (t.rerollsUsed >= 3) return { error: 'max-rerolls' as const };
    Object.assign(t, rerollTaskContent(t, db.goals));
    return { task: t };
  });
  if ('error' in out) {
    const code = out.error === 'not found' ? 404 : 400;
    return res.status(code).json(out);
  }
  res.json({ task: { ...out.task, rerollsLeft: rerollsLeft(out.task) } });
});

// ---------- challenge (daily learning read + skip) ----------
api.get('/challenge/today', async (_req, res) => {
  const db = await load();
  const domain = DOMAINS.find((d) => d.name === db.learning.monthly.domain);
  const dk = dateKey();
  const task = db.tasks.find((t) => t.scope === 'daily' && t.periodKey === dk && t.kind === 'learning');
  const topic = db.learning.daily.topic;
  const paragraphs = domain
    ? [
        domain.desc,
        `დღევანდელი ფოკუსი: <b>${topic}</b>. ეს არის <b>${domain.name}</b>-ის ნაწილი — ` +
          `მცირე, მაგრამ თანმიმდევრული ნაბიჯი დიდი ცოდნისკენ.`,
        `ამ კვირის ცალკე თემა: <b>${db.learning.weekly.topic}</b>. წაიკითხე, გაიაზრე და ` +
          `შემდეგ შეამოწმე ცოდნა ვიქტორინაში.`,
      ]
    : [db.learning.monthly.desc || 'დღევანდელი სასწავლო მასალა.'];
  res.json({
    category: db.learning.monthly.domain,
    title: topic,
    dailyChallenge: db.learning.daily.challenge,
    minutes: 4,
    xp: task?.xp ?? 35,
    intro: domain?.desc ?? db.learning.monthly.desc,
    paragraphs,
    taskId: task?.id ?? null,
    done: task?.done ?? false,
  });
});

api.post('/challenge/complete', async (req, res) => {
  const db0 = await load();
  const dk = dateKey();
  const task = db0.tasks.find((t) => t.scope === 'daily' && t.periodKey === dk && t.kind === 'learning');
  if (!task || task.done) {
    const db = await load();
    return res.json({ already: true, ...snapshot(db) });
  }
  const result = await update((db) => toggleTask(db, task.id));
  const db = await load();
  res.json({ ...result, ...snapshot(db) });
});

api.post('/challenge/skip', async (_req, res) => {
  const result = await update((db) => {
    const r = addXp(db, -15, 'გამოწვევა გამოტოვე');
    return r;
  });
  const db = await load();
  res.json({ ...result, ...snapshot(db) });
});

// ---------- learning + quiz ----------
api.get('/learning', async (_req, res) => {
  let db = await load();
  // backfill resources for older tracks that predate the resources field
  const r = db.learning.track.resources;
  if (db.learning.track.name && (!r || (r.books.length + r.videos.length + r.courses.length) === 0)) {
    const dom = DOMAINS.find((d) => d.name === db.learning.monthly.domain);
    if (dom) { await update((d) => { d.learning.track.resources = resourcesFor(dom.id); return d; }); db = await load(); }
  }
  // დღის ქვიზი — პულიდან დღის seed-ით არჩეული subset (ყოველდღე სხვა)
  const dom = DOMAINS.find((d) => d.name === db.learning.monthly.domain);
  if (dom) db.learning.track.quiz.questions = dailyQuiz(quizPoolFor(dom.id, dom.quiz), hashSeed('quiz:' + dateKey()), 5);
  res.json({
    track: db.learning.track, monthly: db.learning.monthly, weekly: db.learning.weekly, daily: db.learning.daily,
    quizDoneToday: db.state.lastQuizKey === dateKey(),
  });
});

// ხელმისაწვდომი კურსები + კურსის ხელით არჩევა
api.get('/learning/domains', async (_req, res) => {
  res.json({ domains: listDomains() });
});
const courseSchema = z.object({ domainId: z.string() });
api.post('/learning/course', async (req, res) => {
  const parsed = courseSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const d = chooseDomainById(parsed.data.domainId);
  if (!d) return res.status(404).json({ error: 'domain not found' });
  await update((db) => {
    db.learning.monthly = { periodKey: monthKey(), domain: d.name, desc: d.desc, challenge: d.monthlyChallenge };
    db.learning.track = buildTrack(d, db.learning.track);
    db.learning.daily = { ...db.learning.daily, topic: d.dailyTopics[0] ?? db.learning.daily.topic };
    return db;
  });
  const db = await load();
  res.json({ track: db.learning.track, monthly: db.learning.monthly });
});

api.post('/learning/read/:id', async (req, res) => {
  const out = await update((db) => {
    const r = db.learning.track.reading.find((x) => x.id === req.params.id);
    if (!r) return { error: true as const };
    r.done = !r.done;
    const result = addXp(db, r.done ? 10 : -10, r.done ? 'მასალა წაკითხულია' : 'მასალა გაუქმდა');
    return { reading: r, result };
  });
  if ('error' in out) return res.status(404).json({ error: 'not found' });
  const db = await load();
  res.json({ ...out, ...snapshot(db) });
});

const quizSchema = z.object({ correct: z.number().min(0).max(20) });
api.post('/learning/quiz', async (req, res) => {
  const parsed = quizSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const out = await update((db) => {
    const tr = db.learning.track;
    // დღის ქვიზი ერთხელ — მეორედ XP აღარ მიეცემა
    if (db.state.lastQuizKey === dateKey()) {
      return { gained: 0, result: { xpDelta: 0, xp: db.state.xp, levelUp: null, reward: null }, track: tr, trackLevelUp: false, already: true };
    }
    db.state.lastQuizKey = dateKey();
    const gained = parsed.data.correct * tr.quiz.xpPerQ;
    const result = addXp(db, gained, 'ვიქტორინა დასრულდა');
    // advance track level
    tr.xpInLevel += gained;
    const levelNames = ['დამწყები', 'მოყვარული', 'მცოდნე', 'ექსპერტი', 'ოსტატი'];
    let trackLevelUp = false;
    while (tr.xpInLevel >= tr.xpForLevel && tr.level < 5) {
      tr.xpInLevel -= tr.xpForLevel;
      tr.level += 1;
      tr.levelName = levelNames[tr.level - 1] ?? 'ოსტატი';
      trackLevelUp = true;
    }
    tr.pct = Math.min(100, Math.round((tr.xpInLevel / tr.xpForLevel) * 100));
    return { gained, result, track: tr, trackLevelUp };
  });
  const db = await load();
  res.json({ ...out, ...snapshot(db) });
});

// ---------- ranks + rewards ----------
api.get('/ranks', async (_req, res) => {
  const db = await load();
  res.json({ rankInfo: currentRankInfo(db.state.xp), ranks: RANKS, rewards: db.rewards, xp: db.state.xp });
});

const rewardSchema = z.object({
  title: z.string().min(1),
  sub: z.string().optional(),
  emoji: z.string().optional(),
  tier: z.enum(RANK_IDS),
});
api.post('/rewards', async (req, res) => {
  const parsed = rewardSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const reward = await update((db) => {
    const r = {
      id: randomUUID(),
      title: parsed.data.title,
      sub: parsed.data.sub ?? '',
      emoji: parsed.data.emoji ?? '🎁',
      tier: parsed.data.tier as RankId,
      unlocked: currentRankInfo(db.state.xp).idx >= RANKS.findIndex((x) => x.id === parsed.data.tier),
      claimedAt: null,
    };
    db.rewards.push(r);
    return r;
  });
  res.json({ reward });
});

const rewardPatchSchema = rewardSchema.partial();
api.patch('/rewards/:id', async (req, res) => {
  const parsed = rewardPatchSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const out = await update((db) => {
    const r = db.rewards.find((x) => x.id === req.params.id);
    if (!r) return null;
    Object.assign(r, parsed.data);
    return r;
  });
  if (!out) return res.status(404).json({ error: 'not found' });
  res.json({ reward: out });
});

api.delete('/rewards/:id', async (req, res) => {
  await update((db) => { db.rewards = db.rewards.filter((r) => r.id !== req.params.id); return db; });
  res.json({ ok: true });
});

api.post('/rewards/:id/claim', async (req, res) => {
  const out = await update((db) => {
    const r = db.rewards.find((x) => x.id === req.params.id);
    if (!r || !r.unlocked) return null;
    r.claimedAt = new Date().toISOString();
    return r;
  });
  if (!out) return res.status(400).json({ error: 'not-unlocked' });
  res.json({ reward: out });
});

// ---------- stats ----------
api.get('/stats', async (_req, res) => {
  res.json(computeStats(await load()));
});

// ---------- calendar ----------
api.get('/calendar/status', async (_req, res) => {
  res.json(cal.calendarStatus(await load()));
});

api.get('/calendar/events', async (_req, res, next) => {
  try {
    const events = await update((db) => cal.listEvents(db));
    res.json({ events });
  } catch (e) { next(e); }
});

api.get('/calendar/auth', async (_req, res) => {
  const url = cal.authUrl();
  if (!url) return res.status(400).json({ error: 'google-not-configured' });
  res.redirect(url);
});

api.get('/calendar/callback', async (req, res, next) => {
  const code = req.query.code as string | undefined;
  if (!code) return res.redirect(`${CLIENT_URL}/?calendar=error`);
  try {
    await update((db) => cal.handleCallback(db, code));
    res.redirect(`${CLIENT_URL}/?calendar=connected`);
  } catch (e) { next(e); }
});

api.post('/calendar/disconnect', async (_req, res) => {
  await update((db) => { cal.disconnect(db); return db; });
  res.json({ ok: true });
});

api.post('/calendar/sync', async (_req, res, next) => {
  try {
    const pushed = await update((db) => cal.syncEventsToGoogle(db));
    res.json({ pushed });
  } catch (e) { next(e); }
});

// ---------- calendar events (user-owned blocks) ----------
const eventSchema = z.object({
  title: z.string().min(1),
  cat: z.enum(CATEGORIES).default('free'),
  date: z.string(),                 // YYYY-MM-DD
  start: z.number().min(0).max(24), // hours
  end: z.number().min(0).max(24),
  taskId: z.string().optional(),
  goalId: z.string().optional(),
});
api.post('/events', async (req, res, next) => {
  const parsed = eventSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const p = parsed.data;
  try {
    const ev = await update((db) => {
      const e = {
        id: randomUUID(), date: p.date, start: p.start, dur: Math.max(0.25, p.end - p.start),
        title: p.title, cat: p.cat, goalId: p.goalId, googleEventId: null as string | null,
      };
      db.events.push(e);
      return e;
    });
    await update((db) => cal.syncEventsToGoogle(db)); // push to Google if connected
    res.json({ event: ev });
  } catch (e) { next(e); }
});

const eventPatchSchema = z.object({
  title: z.string().optional(),
  cat: z.enum(CATEGORIES).optional(),
  date: z.string().optional(),
  start: z.number().optional(),
  end: z.number().optional(),
});
api.patch('/events/:id', async (req, res, next) => {
  const parsed = eventPatchSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const d = parsed.data;
  try {
    const out = await update((db) => {
      const e = db.events.find((x) => x.id === req.params.id);
      if (!e) return null;
      if (d.title !== undefined) e.title = d.title;
      if (d.cat !== undefined) e.cat = d.cat;
      if (d.date !== undefined) e.date = d.date;
      if (d.start !== undefined) e.start = d.start;
      if (d.end !== undefined) e.dur = Math.max(0.25, d.end - (d.start ?? e.start));
      return e;
    });
    if (!out) return res.status(404).json({ error: 'not found' });
    // re-sync to Google: drop old, re-push
    if (out.googleEventId) { await cal.deleteGoogleEvent(await load(), out.googleEventId); await update((db) => { const e = db.events.find((x) => x.id === out.id); if (e) e.googleEventId = null; return db; }); }
    await update((db) => cal.syncEventsToGoogle(db));
    res.json({ event: out });
  } catch (e) { next(e); }
});

api.delete('/events/:id', async (req, res, next) => {
  try {
    const gid = await update((db) => {
      const e = db.events.find((x) => x.id === req.params.id);
      const g = e?.googleEventId ?? null;
      db.events = db.events.filter((x) => x.id !== req.params.id);
      return g;
    });
    if (gid) await cal.deleteGoogleEvent(await load(), gid);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

api.get('/advice', async (_req, res) => {
  const db = await load();
  const advice = await generateCalendarAdvice(db.goals);
  res.json({ advice });
});

// ---------- admin / testing ----------
api.post('/admin/regenerate', async (_req, res) => {
  await regenerateCurrentPlans();
  res.json({ ok: true });
});
api.post('/admin/reset', async (_req, res) => {
  await reset();                 // wipe DB → empty defaults (no goals, xp 0, streak 0)
  await ensureCurrentPeriods();  // recreate today's challenge + learning only
  res.json({ ok: true });
});
// ერთჯერადი გასუფთავება: ძველი ავტო-events + თასქების ავტო-დროები
api.post('/admin/clear-calendar', async (_req, res) => {
  await update((db) => {
    db.events = [];
    db.tasks.forEach((t) => { t.time = undefined; t.end = undefined; });
    return db;
  });
  res.json({ ok: true });
});
api.post('/admin/penalties', async (_req, res) => {
  const lost = await runPenaltiesNow();
  const db = await load();
  res.json({ lost, ...snapshot(db) });
});
const grantSchema = z.object({ amount: z.number() });
api.post('/admin/grant-xp', async (req, res) => {
  const parsed = grantSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const result = await update((db) => addXp(db, parsed.data.amount, 'admin grant'));
  const db = await load();
  res.json({ ...result, ...snapshot(db) });
});
