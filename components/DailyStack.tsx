'use client';
import { useState, useMemo, useRef, useCallback } from 'react';
import { Habit, CATEGORY_COLORS } from '../lib/gameStore';

interface Props {
  habits: Habit[];
  onCompleteHabit: (id: string) => void;
  onEditHabit?: (habit: Habit) => void;
  dayOfWeek: number; // 0 = Sunday
}

// Long press hook
function useLongPress(callback: () => void, ms = 500) {
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  const start = useCallback(() => {
    timerRef.current = setTimeout(() => {
      callbackRef.current();
    }, ms);
  }, [ms]);

  const stop = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  return {
    onTouchStart: start,
    onTouchEnd: stop,
    onTouchMove: stop,
    onMouseDown: start,
    onMouseUp: stop,
    onMouseLeave: stop,
  };
}

// Habit row with long-press to edit
function HabitRow({ habit, onComplete, onEdit }: { habit: Habit; onComplete: (id: string) => void; onEdit?: (habit: Habit) => void }) {
  const [pressing, setPressing] = useState(false);

  const longPressHandlers = useLongPress(() => {
    if (onEdit) {
      setPressing(false);
      onEdit(habit);
    }
  }, 500);

  const handleTouchStart = () => {
    setPressing(true);
    longPressHandlers.onTouchStart();
  };

  const handleTouchEnd = () => {
    setPressing(false);
    longPressHandlers.onTouchEnd();
  };

  const handleTouchMove = () => {
    setPressing(false);
    longPressHandlers.onTouchMove();
  };

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onTouchMove={handleTouchMove}
      onMouseDown={() => { setPressing(true); longPressHandlers.onMouseDown(); }}
      onMouseUp={() => { setPressing(false); longPressHandlers.onMouseUp(); }}
      onMouseLeave={() => { setPressing(false); longPressHandlers.onMouseLeave(); }}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '10px 12px',
        background: pressing ? 'rgba(0,212,255,0.08)' : (habit.completedToday ? 'rgba(48,209,88,0.06)' : 'var(--ng-bg)'),
        border: `1px solid ${pressing ? 'var(--ng-cyan)' : (habit.completedToday ? 'rgba(48,209,88,0.3)' : 'var(--ng-border)')}`,
        borderRadius: 10,
        transition: 'all 0.15s',
        cursor: onEdit ? 'pointer' : 'default',
      }}
    >
      {/* Checkbox */}
      <button
        onClick={(e) => { e.stopPropagation(); onComplete(habit.id); }}
        style={{
          width: 24,
          height: 24,
          border: `2px solid ${habit.completedToday ? 'var(--ng-green)' : 'var(--ng-border)'}`,
          borderRadius: 6,
          background: habit.completedToday ? 'var(--ng-green)' : 'transparent',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          flexShrink: 0,
        }}
      >
        {habit.completedToday && <span style={{ color: '#000', fontWeight: 700, fontSize: 12 }}>✓</span>}
      </button>

      {/* Icon */}
      <span style={{ fontSize: 16, flexShrink: 0 }}>{habit.icon}</span>

      {/* Scheduled time */}
      {habit.scheduledTime && (
        <span className="font-mono" style={{
          fontSize: 10,
          color: 'var(--ng-cyan)',
          fontWeight: 600,
          flexShrink: 0,
          minWidth: 45,
        }}>
          {habit.scheduledTime}
        </span>
      )}

      {/* Name and identity */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="font-mono" style={{
          fontSize: 11,
          color: habit.completedToday ? 'var(--ng-muted)' : 'var(--ng-text)',
          textDecoration: habit.completedToday ? 'line-through' : 'none',
        }}>
          {habit.name}
        </div>
        {habit.identity && (
          <div className="font-mono" style={{
            fontSize: 9,
            color: 'var(--ng-purple)',
            fontStyle: 'italic',
            marginTop: 2,
          }}>
            I am someone who {habit.identity}
          </div>
        )}
      </div>

      {/* XP */}
      <span className="font-orbitron" style={{
        fontSize: 9,
        color: 'var(--ng-amber)',
        flexShrink: 0,
      }}>
        +{habit.xpReward}
      </span>
    </div>
  );
}

// Day-specific training schedules from your 2027 plan
// Interval schedule: Tues 16:30 gym (1 min hard, 2 min easy x6), Sat 16:45 steady (intervals on Jan 30, Feb 6, Feb 13)
const DAY_SCHEDULES: Record<number, {
  training: string;
  trainingTime: string;
  trainingDetail?: string;
  focus: string;
  meals: { time: string; label: string; cal?: string }[];
  fastingWindow?: string;
  evening: string;
  weeklyHabits?: string[];
}> = {
  0: { // Sunday
    training: 'Rest day',
    trainingTime: '',
    focus: 'Church, meal prep, weekly review',
    meals: [
      { time: '18:00', label: 'Break fast', cal: '800-1100' },
    ],
    fastingWindow: '20:4',
    evening: 'Weekly review, chart prep',
    weeklyHabits: ['church', 'meal_prep', 'weekly_review', 'fasting_complete'],
  },
  1: { // Monday
    training: 'Home strength + cardio',
    trainingTime: '05:30',
    trainingDetail: 'Full body strength + zone 2 cardio',
    focus: 'Podcast script, job apps',
    meals: [
      { time: '10:00', label: 'Meal 1', cal: '800-1100' },
      { time: '14:00', label: 'Meal 2', cal: '800-1100' },
      { time: '17:45', label: 'Dinner', cal: '800-1100' },
    ],
    evening: 'Log trades',
    weeklyHabits: ['podcast_script', 'job_applications'],
  },
  2: { // Tuesday
    training: 'Gym intervals',
    trainingTime: '05:30',
    trainingDetail: '1 min HARD + 2 min easy x6 (VO2 max)',
    focus: 'Job applications',
    meals: [
      { time: '10:00', label: 'Meal 1', cal: '800-1100' },
      { time: '14:00', label: 'Meal 2', cal: '800-1100' },
      { time: '17:45', label: 'Dinner', cal: '800-1100' },
    ],
    evening: 'Log trades',
    weeklyHabits: ['job_applications'],
  },
  3: { // Wednesday
    training: 'Gym lower + Run Club',
    trainingTime: '05:30 + 18:30',
    trainingDetail: 'Squats, deadlifts + evening 5K Run Club',
    focus: 'Podcast record, job apps',
    meals: [
      { time: '10:00', label: 'Meal 1', cal: '800-1100' },
      { time: '14:00', label: 'Meal 2', cal: '800-1100' },
      { time: '20:00', label: 'Dinner (post-run)', cal: '800-1100' },
    ],
    evening: 'Run Club Abuja',
    weeklyHabits: ['podcast_record', 'job_applications', 'run_club'],
  },
  4: { // Thursday
    training: 'Cardio + core',
    trainingTime: '05:30',
    trainingDetail: 'Zone 2 cardio + ab circuit',
    focus: 'Abuja research, job apps',
    meals: [
      { time: '10:00', label: 'Meal 1', cal: '800-1100' },
      { time: '14:00', label: 'Meal 2', cal: '800-1100' },
      { time: '17:45', label: 'Dinner', cal: '800-1100' },
    ],
    evening: 'Log trades',
    weeklyHabits: ['abuja_research', 'job_applications'],
  },
  5: { // Friday
    training: 'Gym upper body',
    trainingTime: '05:30',
    trainingDetail: 'Push/pull - bench, rows, overhead',
    focus: 'Publish podcast, trade review',
    meals: [
      { time: '18:00', label: 'Break fast', cal: '800-1100' },
    ],
    fastingWindow: '20:4',
    evening: 'Free',
    weeklyHabits: ['podcast_publish', 'fasting_complete'],
  },
  6: { // Saturday
    training: 'Steady cardio',
    trainingTime: '16:00',
    trainingDetail: 'Zone 2 steady state 45 min',
    focus: 'Site visit, Abuja research',
    meals: [
      { time: '18:00', label: 'Break fast', cal: '800-1100' },
    ],
    fastingWindow: '20:4',
    evening: 'Free',
    weeklyHabits: ['site_visit', 'abuja_research', 'fasting_complete'],
  },
};

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// Priority order for habits - lower number = do first
const HABIT_PRIORITY: Record<string, number> = {
  // MORNING (05:00-08:00) - daily routine
  'wake_5am': 1,
  'training': 2,
  'reading': 3,

  // WORK (08:00-17:00) - daily
  'trading_session': 10,

  // EVENING (17:00-21:00) - daily routine
  'log_trades': 20,
  'supplements': 21,
  'sleep_9pm': 22,

  // WEEKLY - shown on specific days, ordered by typical time of day
  'church': 30,           // Sun morning
  'meal_prep': 31,        // Sun afternoon
  'job_applications': 32, // Mon-Thu work hours
  'podcast_script': 33,   // Mon work hours
  'podcast_record': 34,   // Wed work hours
  'podcast_publish': 35,  // Fri work hours
  'abuja_research': 36,   // Thu/Sat work hours
  'weekly_review': 37,    // Sun evening
  'run_club': 38,         // Wed evening
  'site_visit': 39,       // Sat daytime
  'fasting_complete': 40, // Fri/Sat/Sun - end of day
};

export default function DailyStack({ habits, onCompleteHabit, onEditHabit, dayOfWeek }: Props) {
  const [expandedStack, setExpandedStack] = useState<'morning' | 'work' | 'evening' | 'weekly' | 'reserve' | null>('morning');
  const schedule = DAY_SCHEDULES[dayOfWeek];
  const dayName = DAY_NAMES[dayOfWeek];
  const isFastingDay = dayOfWeek === 0 || dayOfWeek === 5 || dayOfWeek === 6;
  const isRestDay = dayOfWeek === 0;

  // Group habits by stack and sort by priority
  // Only habits with inProtocol !== false appear in stacks (defaults to true)
  const stackedHabits = useMemo(() => {
    const morning: Habit[] = [];
    const work: Habit[] = [];
    const evening: Habit[] = [];
    const weekly: Habit[] = [];
    const reserve: Habit[] = [];

    // Get today's weekly habit IDs
    const todayWeeklyIds = schedule.weeklyHabits || [];

    // Known habit IDs for each stack
    // MORNING: Daily morning routine (05:00-08:00)
    const morningIds = ['wake_5am', 'training', 'reading'];
    // WORK: Daily work habit (08:00-17:00) - only trading is truly daily
    const workIds = ['trading_session'];
    // EVENING: Daily evening routine (17:00-21:00)
    const eveningIds = ['log_trades', 'supplements', 'sleep_9pm'];
    // WEEKLY: Habits with specific days (shown when due)
    const weeklyIds = [
      'job_applications',   // 4x/week (Mon-Thu)
      'podcast_script',     // 1x/week (Mon)
      'podcast_record',     // 1x/week (Wed)
      'podcast_publish',    // 1x/week (Fri)
      'abuja_research',     // 2x/week (Thu, Sat)
      'weekly_review',      // 1x/week (Sun)
      'run_club',           // 1x/week (Wed)
      'fasting_complete',   // 3x/week (Fri/Sat/Sun)
      'church',             // 1x/week (Sun)
      'meal_prep',          // 1x/week (Sun)
      'site_visit',         // 1x/week (Sat)
    ];

    for (const h of habits) {
      const id = h.id;

      // If habit is explicitly marked as reserve (inProtocol === false), put in reserve
      if (h.inProtocol === false) {
        reserve.push(h);
        continue;
      }

      // If habit has explicit stack set, use that
      if (h.stack) {
        if (h.stack === 'weekly' && todayWeeklyIds.includes(id)) {
          // Weekly habit due today
          weekly.push(h);
        } else if (h.stack === 'morning') {
          morning.push(h);
        } else if (h.stack === 'work') {
          work.push(h);
        } else if (h.stack === 'evening') {
          evening.push(h);
        } else if (h.stack === 'weekly') {
          weekly.push(h);
        }
        continue;
      }

      // Fallback: use hardcoded IDs for default habits
      if (todayWeeklyIds.includes(id)) {
        weekly.push(h);
      } else if (morningIds.includes(id)) {
        morning.push(h);
      } else if (workIds.includes(id)) {
        work.push(h);
      } else if (eveningIds.includes(id)) {
        evening.push(h);
      } else if (weeklyIds.includes(id)) {
        weekly.push(h);
      } else {
        // Unknown habits - categorize by category
        if (h.category === 'body' || h.category === 'recovery') {
          morning.push(h);
        } else if (h.category === 'trade' || h.category === 'build') {
          work.push(h);
        } else if (h.category === 'mind' || h.category === 'spirit') {
          evening.push(h);
        } else {
          // Default to morning for uncategorized
          morning.push(h);
        }
      }
    }

    // Sort by: 1) scheduledTime first (protocol), 2) then by priority, 3) then by name
    const sortByTimeAndPriority = (a: Habit, b: Habit) => {
      // Habits with scheduled time come first
      const aHasTime = !!a.scheduledTime;
      const bHasTime = !!b.scheduledTime;
      if (aHasTime && !bHasTime) return -1;
      if (!aHasTime && bHasTime) return 1;

      // If both have time, sort by time
      if (aHasTime && bHasTime) {
        return a.scheduledTime!.localeCompare(b.scheduledTime!);
      }

      // Otherwise sort by priority then name
      const pa = HABIT_PRIORITY[a.id] ?? 50;
      const pb = HABIT_PRIORITY[b.id] ?? 50;
      if (pa !== pb) return pa - pb;
      return a.name.localeCompare(b.name);
    };

    morning.sort(sortByTimeAndPriority);
    work.sort(sortByTimeAndPriority);
    evening.sort(sortByTimeAndPriority);
    weekly.sort(sortByTimeAndPriority);
    reserve.sort((a, b) => a.name.localeCompare(b.name));

    return { morning, work, evening, weekly, reserve };
  }, [habits, schedule.weeklyHabits]);

  const completedCount = habits.filter(h => h.completedToday).length;
  const totalCount = habits.length;
  const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const renderStack = (
    title: string,
    stackHabits: Habit[],
    stackKey: 'morning' | 'work' | 'evening' | 'weekly' | 'reserve',
    timeRange: string,
    icon: string
  ) => {
    const isExpanded = expandedStack === stackKey;
    const completed = stackHabits.filter(h => h.completedToday).length;
    const total = stackHabits.length;
    const allDone = completed === total && total > 0;

    return (
      <div style={{
        background: 'var(--ng-surface)',
        border: `1px solid ${allDone ? 'var(--ng-green)' : 'var(--ng-border)'}`,
        borderRadius: 16,
        overflow: 'hidden',
        marginBottom: 12,
      }}>
        {/* Stack Header */}
        <button
          onClick={() => setExpandedStack(isExpanded ? null : stackKey)}
          style={{
            width: '100%',
            padding: '14px 16px',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            background: allDone ? 'rgba(48,209,88,0.08)' : 'transparent',
            border: 'none',
            cursor: 'pointer',
            textAlign: 'left',
          }}
        >
          <span style={{ fontSize: 20 }}>{icon}</span>
          <div style={{ flex: 1 }}>
            <div className="font-orbitron" style={{
              fontSize: 11,
              color: allDone ? 'var(--ng-green)' : 'var(--ng-text)',
              letterSpacing: '1px',
            }}>
              {title}
            </div>
            <div className="font-mono" style={{ fontSize: 10, color: 'var(--ng-muted)' }}>
              {timeRange}
            </div>
          </div>
          <div className="font-orbitron" style={{
            fontSize: 12,
            color: allDone ? 'var(--ng-green)' : completed > 0 ? 'var(--ng-amber)' : 'var(--ng-muted)',
          }}>
            {completed}/{total}
          </div>
          <span style={{ color: 'var(--ng-muted)', fontSize: 12 }}>
            {isExpanded ? '▲' : '▼'}
          </span>
        </button>

        {/* Stack Habits */}
        {isExpanded && (
          <div style={{ padding: '0 12px 12px' }}>
            {stackHabits.length === 0 ? (
              <div className="font-mono" style={{ fontSize: 10, color: 'var(--ng-dimmer)', padding: 12, textAlign: 'center' }}>
                No habits in this stack
              </div>
            ) : (
              stackHabits.map((habit, idx) => (
                <div key={habit.id}>
                  {/* Connection line */}
                  {idx > 0 && (
                    <div style={{
                      width: 2,
                      height: 8,
                      background: 'var(--ng-border)',
                      marginLeft: 19,
                    }} />
                  )}
                  <HabitRow habit={habit} onComplete={onCompleteHabit} onEdit={onEditHabit} />
                </div>
              ))
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div>
      {/* Today's Overview */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(0,212,255,0.1), rgba(0,255,65,0.05))',
        border: '1px solid rgba(0,212,255,0.2)',
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
      }}>
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="font-orbitron" style={{ fontSize: 14, color: 'var(--ng-cyan)', letterSpacing: '1px' }}>
              {dayName.toUpperCase()}
            </div>
            <div className="font-mono" style={{ fontSize: 10, color: 'var(--ng-muted)' }}>
              {schedule.training}
              {schedule.trainingTime && ` @ ${schedule.trainingTime}`}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="font-orbitron" style={{ fontSize: 24, color: progressPct === 100 ? 'var(--ng-green)' : 'var(--ng-text)' }}>
              {progressPct}%
            </div>
            <div className="font-mono" style={{ fontSize: 9, color: 'var(--ng-muted)' }}>
              {completedCount}/{totalCount} done
            </div>
          </div>
        </div>

        {/* Progress bar */}
        <div style={{ height: 6, background: 'var(--ng-border)', borderRadius: 3, overflow: 'hidden' }}>
          <div style={{
            height: '100%',
            width: `${progressPct}%`,
            background: progressPct === 100 ? 'var(--ng-green)' : 'linear-gradient(90deg, var(--ng-cyan), var(--ng-green))',
            borderRadius: 3,
            transition: 'width 0.3s',
          }} />
        </div>

        {/* Training detail */}
        {schedule.trainingDetail && !isRestDay && (
          <div style={{
            marginTop: 12,
            padding: '10px 12px',
            background: 'rgba(255,71,87,0.08)',
            border: '1px solid rgba(255,71,87,0.2)',
            borderRadius: 8,
          }}>
            <div className="font-orbitron" style={{ fontSize: 8, color: 'var(--ng-red)', letterSpacing: '1px', marginBottom: 4 }}>
              TODAY'S WORKOUT
            </div>
            <div className="font-mono" style={{ fontSize: 11, color: 'var(--ng-text)' }}>
              {schedule.trainingDetail}
            </div>
          </div>
        )}

        {/* Today's focus */}
        <div className="font-mono mt-3" style={{ fontSize: 10, color: 'var(--ng-text)' }}>
          <strong style={{ color: 'var(--ng-amber)' }}>Focus:</strong> {schedule.focus}
        </div>

        {/* Meal schedule - clearer format */}
        <div style={{
          marginTop: 12,
          padding: '10px 12px',
          background: isFastingDay ? 'rgba(255,184,0,0.08)' : 'rgba(48,209,88,0.06)',
          border: `1px solid ${isFastingDay ? 'rgba(255,184,0,0.2)' : 'rgba(48,209,88,0.2)'}`,
          borderRadius: 8,
        }}>
          <div className="font-orbitron" style={{
            fontSize: 8,
            color: isFastingDay ? 'var(--ng-amber)' : 'var(--ng-green)',
            letterSpacing: '1px',
            marginBottom: 6
          }}>
            {isFastingDay ? `🕐 ${schedule.fastingWindow} INTERMITTENT FAST` : '🍽️ MEAL SCHEDULE'}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {schedule.meals.map((meal, idx) => (
              <div key={idx} className="font-mono" style={{ fontSize: 10, color: 'var(--ng-text)', display: 'flex', justifyContent: 'space-between' }}>
                <span><strong style={{ color: 'var(--ng-cyan)' }}>{meal.time}</strong> {meal.label}</span>
                {meal.cal && <span style={{ color: 'var(--ng-green)', fontWeight: 600 }}>{meal.cal} cal</span>}
              </div>
            ))}
          </div>
          {isFastingDay && (
            <div className="font-mono" style={{ fontSize: 9, color: 'var(--ng-muted)', marginTop: 6, fontStyle: 'italic' }}>
              {schedule.fastingWindow === '20:4' ? 'Fast 20h, eat window 18:00-22:00' : 'Intermittent fasting'}
            </div>
          )}
        </div>
      </div>

      {/* Stacks */}
      {renderStack('MORNING STACK', stackedHabits.morning, 'morning', '05:00 - 08:00', '🌅')}
      {renderStack('WORK STACK', stackedHabits.work, 'work', '08:00 - 17:00', '💼')}
      {renderStack('EVENING STACK', stackedHabits.evening, 'evening', '17:00 - 21:00', '🌙')}

      {/* Weekly Stack - only show if there are weekly habits */}
      {stackedHabits.weekly.length > 0 && (
        renderStack('WEEKLY', stackedHabits.weekly, 'weekly', 'Complete this week', '📅')
      )}

      {/* Reserve Stack - habits not in today's protocol */}
      {stackedHabits.reserve.length > 0 && (
        renderStack('RESERVE', stackedHabits.reserve, 'reserve', 'Available but not scheduled', '📦')
      )}
    </div>
  );
}
