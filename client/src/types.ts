// Shared client types (mirror server domain v2)
export type Category =
  | 'lesson' | 'physical' | 'work' | 'study'
  | 'reading' | 'skill' | 'challenge' | 'free';
export type RankId = 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';
export type GoalType = 'metric' | 'daily' | 'simple';

export interface Rank { id: RankId; name: string; min: number; color: string; icon: 'shield' | 'diamond'; }
export interface RankInfo {
  cur: Rank; next: Rank | null; idx: number; pct: number; floor: number; ceil: number; toNext: number;
}
export interface Prefs {
  dayStartHour: number; focusBlocks: number; autoPush: boolean; penalties: boolean; hardMode: boolean;
}
export interface Profile { name: string; initials: string; title: string; joined: string; prefs: Prefs; }
export interface AppState {
  xp: number; streak: number; bestStreak: number;
  lastActiveDate: string | null; lastDailyKey: string | null; lastWeeklyKey: string | null; lastMonthlyKey: string | null;
}
export interface Snapshot { profile: Profile; state: AppState; rankInfo: RankInfo; ranks: Rank[]; }

export interface Task {
  id: string; scope: 'monthly' | 'weekly' | 'daily'; kind: 'task' | 'challenge' | 'learning';
  title: string; sub: string; cat: Category; xp: number; done: boolean;
  periodKey: string; goalId?: string; rerollsUsed: number; rerollsLeft?: number;
  amount?: number; time?: string; end?: string; goalTitle?: string;
}
export interface Milestone { title: string; pct: number; }
export interface GoalMilestone { title: string; done: boolean; }
export interface Goal {
  id: string; title: string; desc: string; cat: Category; icon: string;
  type: GoalType; horizon: 'month' | 'quarter';
  targetAmount: number; unit: string; current: number; dailyAmount: number;
  daysTarget: number; daysDone: number; milestones: GoalMilestone[];
  createdAt: string;
  breakdown: { months: Milestone[]; weeks: Milestone[]; advice: string };
  pct?: number;
}
export interface Reward {
  id: string; title: string; sub: string; emoji: string; tier: RankId; unlocked: boolean; claimedAt?: string | null;
}
export interface CalEvent { id: string; day: number; start: number; dur: number; title: string; cat: Category; done: boolean; source?: 'app' | 'google'; }
export interface ReadingItem { id: string; title: string; sub: string; type: 'reading' | 'video'; done: boolean; }
export interface QuizQuestion { q: string; options: string[]; answer: number; explain: string; }
export interface CurriculumModule { title: string; focus: string; }
export interface ResourceItem { title: string; by?: string; url?: string; }
export interface CourseResources { books: ResourceItem[]; videos: ResourceItem[]; courses: ResourceItem[]; }
export interface LearningTrack {
  name: string; level: number; levelName: string; pct: number; xpInLevel: number; xpForLevel: number;
  desc: string; reading: ReadingItem[]; quiz: { topic: string; xpPerQ: number; questions: QuizQuestion[] };
  curriculum: CurriculumModule[]; actionPlan: string[]; resources: CourseResources;
}
export interface Learning {
  monthly: { periodKey: string; domain: string; desc: string; challenge: string };
  weekly: { periodKey: string; topic: string; challenge: string };
  daily: { periodKey: string; topic: string; challenge: string };
  track: LearningTrack;
}
export interface XpResult { xpDelta: number; xp: number; levelUp: Rank | null; reward: Reward | null; }
