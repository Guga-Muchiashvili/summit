// ============================================================
// Domain types — მწვერვალი (Summit) v2
// ============================================================

export type Category =
  | 'lesson' | 'physical' | 'work' | 'study'
  | 'reading' | 'skill' | 'challenge' | 'free';

export type Scope = 'monthly' | 'weekly' | 'daily';
export type Kind = 'task' | 'challenge' | 'learning';
export type RankId = 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';

/** მიზნის ტიპი — განსაზღვრავს როგორ იზომება პროგრესი. */
export type GoalType = 'metric' | 'daily' | 'simple';

export interface Prefs {
  dayStartHour: number;
  focusBlocks: number;
  autoPush: boolean;
  penalties: boolean;
  hardMode: boolean;
}

export interface Profile {
  name: string;
  initials: string;
  title: string;
  joined: string;
  prefs: Prefs;
}

export interface AppState {
  xp: number;
  streak: number;
  bestStreak: number;
  lastActiveDate: string | null;
  lastDailyKey: string | null;
  lastWeeklyKey: string | null;
  lastMonthlyKey: string | null;
  lastQuizKey: string | null; // YYYY-MM-DD — დღის ქვიზი ერთხელ
}

export interface Milestone { title: string; pct: number; }
export interface GoalMilestone { title: string; done: boolean; }

export interface GoalBreakdown {
  months: Milestone[];
  weeks: Milestone[];
  advice: string;
}

export interface Goal {
  id: string;
  title: string;
  desc: string;
  cat: Category;
  icon: string;
  type: GoalType;
  horizon: 'month' | 'quarter';
  // metric
  targetAmount: number;   // e.g. 50
  unit: string;           // e.g. "კმ" | "ნაბიჯი"
  current: number;        // accumulated
  dailyAmount: number;    // suggested daily portion (metric/daily)
  // daily-recurring
  daysTarget: number;     // days in horizon
  daysDone: number;
  // simple
  milestones: GoalMilestone[];
  createdAt: string;
  breakdown: GoalBreakdown;
}

export interface Task {
  id: string;
  scope: Scope;
  kind: Kind;
  title: string;
  sub: string;
  cat: Category;
  xp: number;
  done: boolean;
  periodKey: string;
  goalId?: string;
  rerollsUsed: number;
  amount: number;        // contribution to a metric goal on completion (0 if n/a)
  time?: string;
  end?: string;
}

/** კალენდრის დაგეგმილი ბლოკი (DB-ში; შესაძლოა Google-შიც). */
export interface ScheduledEvent {
  id: string;
  date: string;          // YYYY-MM-DD
  start: number;         // hours, e.g. 7.5
  dur: number;           // hours
  title: string;
  cat: Category;
  goalId?: string;
  googleEventId?: string | null;
}

/** კალენდრის რენდერის ფორმატი (კვირის ბადისთვის). */
export interface CalEvent {
  id: string;
  day: number;           // 0=Mon..6=Sun (relative to viewed week)
  start: number;
  dur: number;
  title: string;
  cat: Category;
  done: boolean;
  source?: 'app' | 'google';
}

export interface QuizQuestion { q: string; options: string[]; answer: number; explain: string; }
export interface ReadingItem { id: string; title: string; sub: string; type: 'reading' | 'video'; done: boolean; }

export interface CurriculumModule { title: string; focus: string; }

export interface ResourceItem { title: string; by?: string; url?: string; }
export interface CourseResources { books: ResourceItem[]; videos: ResourceItem[]; courses: ResourceItem[]; }

export interface LearningTrack {
  name: string;
  level: number;
  levelName: string;
  pct: number;
  xpInLevel: number;
  xpForLevel: number;
  desc: string;
  reading: ReadingItem[];
  quiz: { topic: string; xpPerQ: number; questions: QuizQuestion[] };
  curriculum: CurriculumModule[];   // ordered study program for the domain
  actionPlan: string[];             // day-by-day / weekly plan
  resources: CourseResources;       // books / videos / online courses
}

export interface Learning {
  monthly: { periodKey: string; domain: string; desc: string; challenge: string };
  weekly: { periodKey: string; topic: string; challenge: string };
  daily: { periodKey: string; topic: string; challenge: string };
  track: LearningTrack;
}

export interface Reward {
  id: string;
  title: string;
  sub: string;
  emoji: string;
  tier: RankId;
  unlocked: boolean;
  claimedAt?: string | null;
}

export interface CalendarConn {
  connected: boolean;
  mode: 'demo' | 'google';
  email?: string;
  tokens?: { access_token: string; refresh_token?: string; expiry: number } | null;
}

export interface XpLogEntry { date: string; delta: number; reason: string; }
export interface DailyStat { date: string; completed: number; skipped: number; }
export interface ProgressEntry { goalId: string; date: string; amount: number; note: string; }

export interface DB {
  profile: Profile;
  state: AppState;
  goals: Goal[];
  tasks: Task[];
  events: ScheduledEvent[];
  learning: Learning;
  rewards: Reward[];
  calendarConn: CalendarConn;
  xpLog: XpLogEntry[];
  dailyStats: DailyStat[];
  progressLog: ProgressEntry[];
}
