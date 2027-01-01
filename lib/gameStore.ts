// ============================================================
// GRID — Game Store & Data Models
// ============================================================
import { getTodayStr, getMondayStr } from './time';

export interface UserProfile {
  codename: string;
  xp: number;
  totalHabitsCompleted: number;
  longestStreak: number;
  focusMinutes: number;
  missionsCompleted: number;
  joinDate: string;
  onboarded: boolean;
}

export interface Habit {
  id: string;
  name: string;
  category: HabitCategory;
  icon: string;
  xpReward: number;
  streak: number;
  completedToday: boolean;
  lastCompleted: string | null;
  totalCompletions: number;
  createdAt: string;
  favorited?: boolean;
  weeklyTarget?: number;      // if set, habit is X-times-per-week (1–7)
  weeklyCompletions: number;  // completions this Mon–Sun week, reset each Monday
  reminderTime?: string;      // HH:MM format, if set shows bell icon and schedules notification
  // Atomic Habits features
  identity?: string;          // "I am the type of person who..." statement
  linkedHabits?: string[];    // IDs of habits that follow this one (habit stacking)
  stackOrder?: number;        // Order in a habit stack chain
}

export type TradingSession = 'LONDON' | 'ASIAN' | 'NEWYORK';
export type TradeDirection = 'BUY' | 'SELL';
export type TradeTimeline = 'SCALP' | 'INTRADAY' | 'SWING' | 'WEEKLY' | '2WEEKS' | 'MONTHLY';

export interface TradeSession {
  id: string;
  date: string;
  quality: 1 | 2 | 3 | 4 | 5;
  rulesFollowed: boolean;
  emotionalState: 'calm' | 'anxious' | 'confident' | 'fearful' | 'neutral';
  note: string;
  createdAt: string;
  // Extended fields for trading dashboard
  pnl?: number;              // profit/loss in dollars
  pair?: string;             // e.g. 'XAUUSD', 'GBPJPY'
  session?: TradingSession;  // trading session
  direction?: TradeDirection; // BUY or SELL
  images?: string[];         // URLs of trade screenshots
  timeline?: TradeTimeline;  // expected time to TP
  setupId?: string;          // links to weekly setup if executed from plan
}

// Weekly trading planner types
export interface WeeklySetup {
  id: string;
  pair: string;
  direction: TradeDirection;
  bias: string;              // reasoning for the setup
  entryZone?: string;        // e.g. "1.0850 - 1.0870"
  tp?: string;
  sl?: string;
  timeline: TradeTimeline;
  status: 'WATCHING' | 'PENDING' | 'ACTIVE' | 'EXECUTED' | 'CANCELLED' | 'MISSED';
  // WATCHING = structure forming, monitoring for completion
  // PENDING = structure complete, ready for entry
  // ACTIVE = position open
  // EXECUTED/CANCELLED/MISSED = final states
  createdAt: string;
  executedTradeId?: string;  // links to trade if executed
}

export interface WeeklyNews {
  id: string;
  date: string;              // YYYY-MM-DD
  time: string;              // HH:MM
  event: string;
  impact: 'HIGH' | 'MEDIUM' | 'LOW';
  pairs: string[];           // affected pairs
}

export interface WeeklyPlan {
  weekStart: string;         // Monday date YYYY-MM-DD
  goal: number;              // monetary goal for the week
  setups: WeeklySetup[];
  news: WeeklyNews[];
}

// ─── STORM MODE ──────────────────────────────────────────────
// Storm Mode activates when you're emotionally blocked and can't start

export type StormRung = 1 | 2 | 3 | 4;  // Ladder rungs

export interface StormAction {
  id: string;
  rung: StormRung;
  label: string;
  durationMin: number;
  type: 'reset' | 'task' | 'move' | 'work' | 'presentable' | 'outside' | 'meal' | 'reach';
}

export interface StormMoodEntry {
  timestamp: string;
  level: 1 | 2 | 3 | 4 | 5;  // 1=very low, 5=good
  afterAction?: string;      // action ID that preceded this mood check
}

export interface StormMeal {
  id: string;
  name: string;
  time: string;  // HH:MM
}

export interface StormSession {
  startedAt: string;
  currentRung: StormRung;
  actionsCompleted: string[];  // action IDs
  moodAtStart: 1 | 2 | 3 | 4 | 5;
}

export interface StormConfig {
  defaultMeals: StormMeal[];
  contactName?: string;
  contactPhone?: string;
}

// Default storm actions - one at a time, no choosing
export const STORM_ACTIONS: StormAction[] = [
  // Rung 1: Reset (2 min) - bare minimum to interrupt the freeze
  { id: 'reset_water', rung: 1, label: 'Drink a glass of water', durationMin: 1, type: 'reset' },
  { id: 'reset_face', rung: 1, label: 'Wash your face', durationMin: 1, type: 'reset' },
  { id: 'reset_curtains', rung: 1, label: 'Open the curtains', durationMin: 0, type: 'reset' },

  // Rung 2: 5-minute task - get one small thing done
  { id: 'task_5min', rung: 2, label: '5 minutes on one task', durationMin: 5, type: 'task' },

  // Rung 3: Indoor movement - get blood flowing without going outside
  { id: 'move_10min', rung: 3, label: '10 minutes of indoor movement', durationMin: 10, type: 'move' },

  // Rung 4: Work block - real output
  { id: 'work_25min', rung: 4, label: '25-minute work block', durationMin: 25, type: 'work' },

  // Presentable routine - optional, for when you feel seen
  { id: 'presentable', rung: 1, label: 'Get presentable (3 min)', durationMin: 3, type: 'presentable' },

  // Outside steps - gradual, optional
  { id: 'outside_doorstep', rung: 2, label: 'Stand at doorstep for 2 min', durationMin: 2, type: 'outside' },
  { id: 'outside_street', rung: 3, label: 'Walk to end of street (headphones + sunglasses)', durationMin: 5, type: 'outside' },

  // Reach out - low stakes
  { id: 'reach_out', rung: 1, label: 'Send a voice note to one person', durationMin: 2, type: 'reach' },
];

export type HabitCategory = 'body' | 'mind' | 'trade' | 'build' | 'spirit' | 'recovery';

export interface Mission {
  id: string;
  title: string;
  description: string;
  category: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD' | 'EXTREME';
  xpReward: number;
  completed: boolean;
  completedAt?: string;
  categoryGoal?: { category: HabitCategory; count: number };
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  xpReward: number;
  unlocked: boolean;
  unlockedAt?: string;
  condition: (profile: UserProfile, habits: Habit[]) => boolean;
}

// ─── XP LEVELS ───────────────────────────────────────────────
export const LEVELS = [
  { level: 1, title: 'RECRUIT', minXP: 0 },
  { level: 2, title: 'OPERATIVE', minXP: 100 },
  { level: 3, title: 'AGENT', minXP: 300 },
  { level: 4, title: 'SPECIALIST', minXP: 600 },
  { level: 5, title: 'TACTICIAN', minXP: 1000 },
  { level: 6, title: 'COMMANDER', minXP: 1600 },
  { level: 7, title: 'SENTINEL', minXP: 2400 },
  { level: 8, title: 'ELITE', minXP: 3500 },
  { level: 9, title: 'MASTER', minXP: 5000 },
  { level: 10, title: 'LEGEND', minXP: 7500 },
];

export function getLevel(xp: number) {
  let current = LEVELS[0];
  let next = LEVELS[1];
  for (let i = LEVELS.length - 1; i >= 0; i--) {
    if (xp >= LEVELS[i].minXP) {
      current = LEVELS[i];
      next = LEVELS[Math.min(i + 1, LEVELS.length - 1)];
      break;
    }
  }
  const progress = next.minXP > current.minXP
    ? Math.round(((xp - current.minXP) / (next.minXP - current.minXP)) * 100)
    : 100;
  return { ...current, next, progress, xpToNext: Math.max(0, next.minXP - xp) };
}

// ─── CATEGORY META ────────────────────────────────────────────
export const CATEGORY_COLORS: Record<HabitCategory, string> = {
  body: '#FF4757',
  mind: '#00D4FF',
  trade: '#00FF41',
  build: '#BF00FF',
  spirit: '#FFB800',
  recovery: '#FF6B9D',
};

export const CATEGORY_ICONS: Record<HabitCategory, string> = {
  body: '💪',
  mind: '🧠',
  trade: '📈',
  build: '🔧',
  spirit: '🌿',
  recovery: '🌙',
};

// ─── DEFAULT DATA ─────────────────────────────────────────────
// Habits aligned with 2027 goals: $60k saved, 155 lb, VO2 max 40, 24 books, 200 trades, podcast growth
const DEFAULT_HABITS: Habit[] = [
  // ═══ MORNING STACK (05:00 - 08:00) ═══
  { id: 'wake_5am', name: 'Wake at 5:00 AM', category: 'mind', icon: '⏰', xpReward: 30, streak: 0, completedToday: false, lastCompleted: null, totalCompletions: 0, createdAt: new Date().toISOString(), weeklyCompletions: 0, identity: 'wakes up early and owns my mornings' },
  { id: 'water_journal', name: 'Water + 5-min journal', category: 'mind', icon: '💧', xpReward: 20, streak: 0, completedToday: false, lastCompleted: null, totalCompletions: 0, createdAt: new Date().toISOString(), weeklyCompletions: 0, identity: 'hydrates first thing and reflects daily' },
  { id: 'training', name: 'Training session', category: 'body', icon: '🏋️', xpReward: 80, streak: 0, completedToday: false, lastCompleted: null, totalCompletions: 0, createdAt: new Date().toISOString(), weeklyCompletions: 0, weeklyTarget: 6, identity: 'never misses a workout' },
  { id: 'read_growth', name: 'Read growth book (30 min)', category: 'mind', icon: '📈', xpReward: 40, streak: 0, completedToday: false, lastCompleted: null, totalCompletions: 0, createdAt: new Date().toISOString(), weeklyCompletions: 0, identity: 'reads to grow every single day' },

  // ═══ WORK STACK (08:00 - 17:00) ═══
  { id: 'trading_session', name: 'Trading session (8:00)', category: 'trade', icon: '📊', xpReward: 50, streak: 0, completedToday: false, lastCompleted: null, totalCompletions: 0, createdAt: new Date().toISOString(), weeklyCompletions: 0, identity: 'shows up for the charts every day' },
  { id: 'meal_1', name: 'Meal 1 (800-1100 cal)', category: 'body', icon: '🥗', xpReward: 20, streak: 0, completedToday: false, lastCompleted: null, totalCompletions: 0, createdAt: new Date().toISOString(), weeklyCompletions: 0, weeklyTarget: 4, identity: 'fuels my body intentionally' },
  { id: 'job_applications', name: 'Job applications (Q1)', category: 'build', icon: '💼', xpReward: 60, streak: 0, completedToday: false, lastCompleted: null, totalCompletions: 0, createdAt: new Date().toISOString(), weeklyCompletions: 0, weeklyTarget: 5, identity: 'takes action toward my $45/hr goal' },
  { id: 'meal_2', name: 'Meal 2 (800-1100 cal)', category: 'body', icon: '🍽️', xpReward: 20, streak: 0, completedToday: false, lastCompleted: null, totalCompletions: 0, createdAt: new Date().toISOString(), weeklyCompletions: 0, weeklyTarget: 4, identity: 'maintains my calorie discipline' },
  { id: 'project_block', name: 'Project block (2 hrs)', category: 'build', icon: '🔧', xpReward: 50, streak: 0, completedToday: false, lastCompleted: null, totalCompletions: 0, createdAt: new Date().toISOString(), weeklyCompletions: 0, identity: 'does deep work on what matters' },

  // ═══ PODCAST (Goal: 500 → 5000 listeners) ═══
  { id: 'podcast_script', name: 'Podcast script writing', category: 'build', icon: '✍️', xpReward: 40, streak: 0, completedToday: false, lastCompleted: null, totalCompletions: 0, createdAt: new Date().toISOString(), weeklyCompletions: 0, weeklyTarget: 1, identity: 'creates content that helps others' },
  { id: 'podcast_record', name: 'Podcast record + edit', category: 'build', icon: '🎙️', xpReward: 60, streak: 0, completedToday: false, lastCompleted: null, totalCompletions: 0, createdAt: new Date().toISOString(), weeklyCompletions: 0, weeklyTarget: 1, identity: 'shows up and ships weekly' },
  { id: 'podcast_publish', name: 'Publish episode', category: 'build', icon: '🚀', xpReward: 50, streak: 0, completedToday: false, lastCompleted: null, totalCompletions: 0, createdAt: new Date().toISOString(), weeklyCompletions: 0, weeklyTarget: 1, identity: 'consistently delivers value' },

  // ═══ EVENING STACK (17:00 - 21:00) ═══
  { id: 'dinner', name: 'Dinner (800-1100 cal)', category: 'body', icon: '🍲', xpReward: 20, streak: 0, completedToday: false, lastCompleted: null, totalCompletions: 0, createdAt: new Date().toISOString(), weeklyCompletions: 0, identity: 'eats mindfully and stops when satisfied' },
  { id: 'family_time', name: 'Family/connection time', category: 'spirit', icon: '👨‍👩‍👧', xpReward: 30, streak: 0, completedToday: false, lastCompleted: null, totalCompletions: 0, createdAt: new Date().toISOString(), weeklyCompletions: 0, identity: 'prioritizes relationships' },
  { id: 'read_psychology', name: 'Read self-improvement (30 min)', category: 'mind', icon: '📚', xpReward: 40, streak: 0, completedToday: false, lastCompleted: null, totalCompletions: 0, createdAt: new Date().toISOString(), weeklyCompletions: 0, identity: 'invests in my mind daily' },
  { id: 'log_trades', name: 'Log trades in journal', category: 'trade', icon: '📝', xpReward: 30, streak: 0, completedToday: false, lastCompleted: null, totalCompletions: 0, createdAt: new Date().toISOString(), weeklyCompletions: 0, identity: 'tracks every trade for 200 this year' },
  { id: 'sleep_9pm', name: 'In bed by 21:00', category: 'recovery', icon: '😴', xpReward: 40, streak: 0, completedToday: false, lastCompleted: null, totalCompletions: 0, createdAt: new Date().toISOString(), weeklyCompletions: 0, identity: 'protects my sleep for performance' },

  // ═══ WEEKLY HABITS ═══
  { id: 'abuja_research', name: 'Abuja land research', category: 'build', icon: '🏗️', xpReward: 50, streak: 0, completedToday: false, lastCompleted: null, totalCompletions: 0, createdAt: new Date().toISOString(), weeklyCompletions: 0, weeklyTarget: 2, identity: 'builds long-term wealth in real estate' },
  { id: 'sibling_call', name: 'Sibling call', category: 'spirit', icon: '📞', xpReward: 30, streak: 0, completedToday: false, lastCompleted: null, totalCompletions: 0, createdAt: new Date().toISOString(), weeklyCompletions: 0, weeklyTarget: 1, identity: 'stays connected to family' },
  { id: 'weekly_review', name: 'Weekly review + chart prep', category: 'trade', icon: '📋', xpReward: 40, streak: 0, completedToday: false, lastCompleted: null, totalCompletions: 0, createdAt: new Date().toISOString(), weeklyCompletions: 0, weeklyTarget: 1, identity: 'plans my week like a professional' },
  { id: 'run_club', name: 'Run Club Abuja', category: 'body', icon: '🏃‍♀️', xpReward: 60, streak: 0, completedToday: false, lastCompleted: null, totalCompletions: 0, createdAt: new Date().toISOString(), weeklyCompletions: 0, weeklyTarget: 1, identity: 'shows up for community fitness' },
  { id: 'social_event', name: 'Social event/open mic', category: 'spirit', icon: '🎤', xpReward: 40, streak: 0, completedToday: false, lastCompleted: null, totalCompletions: 0, createdAt: new Date().toISOString(), weeklyCompletions: 0, weeklyTarget: 1, identity: 'puts myself out there and connects' },

  // ═══ RECOVERY ═══
  { id: 'water_4l', name: 'Drink 4L water', category: 'recovery', icon: '💧', xpReward: 20, streak: 0, completedToday: false, lastCompleted: null, totalCompletions: 0, createdAt: new Date().toISOString(), weeklyCompletions: 0, identity: 'stays fully hydrated' },
  { id: 'skincare', name: 'Skincare routine', category: 'recovery', icon: '🧴', xpReward: 15, streak: 0, completedToday: false, lastCompleted: null, totalCompletions: 0, createdAt: new Date().toISOString(), weeklyCompletions: 0, identity: 'takes care of my skin' },
  { id: 'supplements', name: 'Supplements taken', category: 'recovery', icon: '💊', xpReward: 15, streak: 0, completedToday: false, lastCompleted: null, totalCompletions: 0, createdAt: new Date().toISOString(), weeklyCompletions: 0, identity: 'optimizes my health' },
];

const DEFAULT_MISSIONS: Mission[] = [
  { id: 'm1', title: 'First Step', description: 'Complete any habit for the first time', category: 'body', difficulty: 'EASY', xpReward: 50, completed: false },
  { id: 'm2', title: '7-Day Streak', description: 'Maintain any single habit for 7 consecutive days', category: 'mind', difficulty: 'MEDIUM', xpReward: 150, completed: false },
  { id: 'm3', title: 'Foundation Builder', description: 'Complete all 6 starter habits in a single day', category: 'body', difficulty: 'HARD', xpReward: 300, completed: false },
  { id: 'm4', title: 'Morning Protocol', description: 'Complete morning sunlight walk 14 days in a row', category: 'spirit', difficulty: 'HARD', xpReward: 250, completed: false },
  { id: 'm5', title: 'Level 5 Ascension', description: 'Reach TACTICIAN rank (1,000 XP)', category: 'build', difficulty: 'EXTREME', xpReward: 500, completed: false },
  { id: 'm6', title: 'Supplement Discipline', description: 'Take evening supplement stack 21 days straight', category: 'body', difficulty: 'MEDIUM', xpReward: 200, completed: false },
  { id: 'm7', title: 'Deep Work', description: 'Log 10,000 total XP earned', category: 'build', difficulty: 'EXTREME', xpReward: 1000, completed: false },
  { id: 'm8', title: 'Cycle Tracker', description: 'Set cycle date and track for one full phase', category: 'body', difficulty: 'EASY', xpReward: 75, completed: false },
  // Category-based missions (auto-completed by habit completions)
  { id: 'm_cat_body', title: 'Body Warrior', description: 'Complete 50 BODY habits total', category: 'body', difficulty: 'MEDIUM', xpReward: 200, completed: false, categoryGoal: { category: 'body' as HabitCategory, count: 50 } },
  { id: 'm_cat_mind', title: 'Mind Sharpener', description: 'Complete 30 MIND habits total', category: 'mind', difficulty: 'MEDIUM', xpReward: 200, completed: false, categoryGoal: { category: 'mind' as HabitCategory, count: 30 } },
  { id: 'm_cat_trade', title: 'Market Mind', description: 'Complete 30 TRADE habits total', category: 'trade', difficulty: 'MEDIUM', xpReward: 200, completed: false, categoryGoal: { category: 'trade' as HabitCategory, count: 30 } },
  { id: 'm_cat_build', title: 'Builder Protocol', description: 'Complete 25 BUILD habits total', category: 'build', difficulty: 'EASY', xpReward: 150, completed: false, categoryGoal: { category: 'build' as HabitCategory, count: 25 } },
  { id: 'm_cat_spirit', title: 'Grounded', description: 'Complete 25 SPIRIT habits total', category: 'spirit', difficulty: 'EASY', xpReward: 150, completed: false, categoryGoal: { category: 'spirit' as HabitCategory, count: 25 } },
  { id: 'm_cat_recovery', title: 'Rest Mastery', description: 'Complete 20 RECOVERY habits total', category: 'recovery', difficulty: 'EASY', xpReward: 150, completed: false, categoryGoal: { category: 'recovery' as HabitCategory, count: 20 } },
];

const DEFAULT_ACHIEVEMENTS: Achievement[] = [
  {
    id: 'first_habit', title: 'First Rep', description: 'Complete your first habit', icon: '⚡', xpReward: 25, unlocked: false,
    condition: (p) => p.totalHabitsCompleted >= 1,
  },
  {
    id: 'streak_7', title: 'IRON WEEK', description: '7-day streak on any habit', icon: '🔥', xpReward: 100, unlocked: false,
    condition: (_, h) => h.some(habit => habit.streak >= 7),
  },
  {
    id: 'streak_30', title: 'SOVEREIGN MONTH', description: '30-day streak on any habit', icon: '👑', xpReward: 500, unlocked: false,
    condition: (_, h) => h.some(habit => habit.streak >= 30),
  },
  {
    id: 'habits_5', title: 'PROTOCOL ACTIVE', description: 'Build 5 active habits', icon: '◆', xpReward: 75, unlocked: false,
    condition: (_, h) => h.length >= 5,
  },
  {
    id: 'xp_1000', title: 'LEVEL SURGE', description: 'Earn 1,000 XP', icon: '💎', xpReward: 150, unlocked: false,
    condition: (p) => p.xp >= 1000,
  },
  {
    id: 'xp_5000', title: 'ELITE STATUS', description: 'Earn 5,000 XP', icon: '🏆', xpReward: 500, unlocked: false,
    condition: (p) => p.xp >= 5000,
  },
  {
    id: 'missions_5', title: 'MISSION SPECIALIST', description: 'Complete 5 missions', icon: '🎯', xpReward: 200, unlocked: false,
    condition: (p) => p.missionsCompleted >= 5,
  },
];

// ─── STORAGE KEYS ─────────────────────────────────────────────
const KEY_PROFILE = 'grid_profile';
const KEY_HABITS = 'grid_habits';
const KEY_MISSIONS = 'grid_missions';
const KEY_ACHIEVEMENTS = 'grid_achievements';

// ─── LOAD / SAVE ──────────────────────────────────────────────
export function loadProfile(): UserProfile {
  if (typeof window === 'undefined') return defaultProfile();
  try {
    const raw = localStorage.getItem(KEY_PROFILE);
    if (!raw) return defaultProfile();
    const parsed = JSON.parse(raw);
    // Migration: profiles saved before the onboarded flag was added
    if (parsed.onboarded === undefined) {
      parsed.onboarded = parsed.codename !== 'OPERATIVE';
    }
    return parsed;
  } catch { return defaultProfile(); }
}
export function saveProfile(p: UserProfile) {
  localStorage.setItem(KEY_PROFILE, JSON.stringify(p));
}

export function loadHabits(): Habit[] {
  if (typeof window === 'undefined') return [...DEFAULT_HABITS];
  try {
    const raw = localStorage.getItem(KEY_HABITS);
    if (!raw) return resetHabitsForNewDay([...DEFAULT_HABITS]);
    const stored: Habit[] = JSON.parse(raw);
    return resetHabitsForNewDay(stored);
  } catch { return [...DEFAULT_HABITS]; }
}
export function saveHabits(h: Habit[]) {
  localStorage.setItem(KEY_HABITS, JSON.stringify(h));
}

export function loadMissions(): Mission[] {
  if (typeof window === 'undefined') return [...DEFAULT_MISSIONS];
  try {
    const raw = localStorage.getItem(KEY_MISSIONS);
    if (!raw) return [...DEFAULT_MISSIONS];
    const stored: Mission[] = JSON.parse(raw);
    // Merge stored completion state with defaults so new missions appear automatically
    return DEFAULT_MISSIONS.map(def => {
      const found = stored.find(s => s.id === def.id);
      return found ? { ...def, completed: found.completed, completedAt: found.completedAt } : def;
    });
  } catch { return [...DEFAULT_MISSIONS]; }
}
export function saveMissions(m: Mission[]) {
  localStorage.setItem(KEY_MISSIONS, JSON.stringify(m));
}

export function loadAchievements(): Achievement[] {
  if (typeof window === 'undefined') return DEFAULT_ACHIEVEMENTS.map(a => ({ ...a }));
  try {
    const raw = localStorage.getItem(KEY_ACHIEVEMENTS);
    if (!raw) return DEFAULT_ACHIEVEMENTS.map(a => ({ ...a }));
    const stored = JSON.parse(raw);
    // Merge stored unlock state with default definitions (so new achievements appear)
    return DEFAULT_ACHIEVEMENTS.map(def => {
      const found = stored.find((s: any) => s.id === def.id);
      return found ? { ...def, unlocked: found.unlocked, unlockedAt: found.unlockedAt } : def;
    });
  } catch { return DEFAULT_ACHIEVEMENTS.map(a => ({ ...a })); }
}
export function saveAchievements(a: Achievement[]) {
  localStorage.setItem(KEY_ACHIEVEMENTS, JSON.stringify(a.map(({ condition: _, ...rest }) => rest)));
}

function defaultProfile(): UserProfile {
  return {
    codename: 'OPERATIVE',
    xp: 0,
    totalHabitsCompleted: 0,
    longestStreak: 0,
    focusMinutes: 0,
    missionsCompleted: 0,
    joinDate: new Date().toISOString(),
    onboarded: false,
  };
}

// Reset completedToday if it's a new day; reset weeklyCompletions on Monday
function resetHabitsForNewDay(habits: Habit[]): Habit[] {
  const today    = getTodayStr();
  const mondayStr = getMondayStr();

  return habits.map(h => {
    const resetWeekly = h.weeklyTarget !== undefined &&
      (h.lastCompleted === null || h.lastCompleted < mondayStr);
    return {
      ...h,
      weeklyCompletions: resetWeekly ? 0 : (h.weeklyCompletions ?? 0),
      completedToday: h.lastCompleted === today,
    };
  });
}

const KEY_TRADE_JOURNAL = 'grid_trade_journal';

export function loadTradeJournal(): TradeSession[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(KEY_TRADE_JOURNAL);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

export function saveTradeJournal(sessions: TradeSession[]) {
  try {
    localStorage.setItem(KEY_TRADE_JOURNAL, JSON.stringify(sessions));
  } catch (e) {
    if ((e as Error).name === 'QuotaExceededError' || (e as Error).message?.includes('quota')) {
      throw new Error('Storage full. Your data is synced to cloud - clear local storage in browser settings to free space.');
    }
    throw e;
  }
}

// ─── ACHIEVEMENT CHECK ────────────────────────────────────────
export function checkAchievements(
  profile: UserProfile,
  habits: Habit[],
  current: Achievement[]
): { updated: Achievement[]; newlyUnlocked: Achievement[] } {
  const newlyUnlocked: Achievement[] = [];
  const updated = current.map(a => {
    if (a.unlocked) return a;
    if (a.condition(profile, habits)) {
      newlyUnlocked.push({ ...a, unlocked: true, unlockedAt: new Date().toISOString() });
      return { ...a, unlocked: true, unlockedAt: new Date().toISOString() };
    }
    return a;
  });
  return { updated, newlyUnlocked };
}
