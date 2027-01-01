'use client';
import { useState, useMemo } from 'react';
import { Habit, CATEGORY_COLORS } from '../lib/gameStore';

interface Props {
  habits: Habit[];
  onCompleteHabit: (id: string) => void;
  dayOfWeek: number; // 0 = Sunday
}

// Day-specific training schedules from your 2027 plan
// Interval schedule: Tues 16:30 gym (1 min hard, 2 min easy x6), Sat 16:45 steady (intervals on Jan 30, Feb 6, Feb 13)
const DAY_SCHEDULES: Record<number, {
  training: string;
  trainingTime: string;
  trainingDetail?: string;
  focus: string;
  meals: string[];
  evening: string;
}> = {
  0: { // Sunday
    training: 'Rest day',
    trainingTime: '',
    focus: 'Church, meal prep, sibling call',
    meals: ['Fast until 18:00', 'Family meal'],
    evening: 'Weekly check-in, chart prep',
  },
  1: { // Monday
    training: 'Home strength + 35 min steady cardio',
    trainingTime: '05:30',
    trainingDetail: 'Full body strength circuit + zone 2 cardio',
    focus: 'Podcast script writing',
    meals: ['10:00 Meal 1 (800-1100 cal)', '14:00 Meal 2 (800-1100 cal)', '17:45 Dinner'],
    evening: 'Read, log trades',
  },
  2: { // Tuesday
    training: 'Gym intervals',
    trainingTime: '16:30',
    trainingDetail: '1 min HARD + 2 min easy x6 reps (VO2 max builder)',
    focus: 'Career skills / job applications',
    meals: ['10:00 Meal 1 (800-1100 cal)', '14:00 Meal 2 (800-1100 cal)', '17:45 Dinner'],
    evening: 'Read, log trades',
  },
  3: { // Wednesday
    training: 'Gym lower body + Run Club 5K',
    trainingTime: '06:00 + 18:30',
    trainingDetail: 'Squats, deadlifts, lunges + evening 5K with Run Club Abuja',
    focus: 'Podcast record and edit',
    meals: ['10:00 Meal 1 (800-1100 cal)', '14:00 Meal 2 (800-1100 cal)', '20:00 Dinner'],
    evening: 'Run Club Abuja',
  },
  4: { // Thursday
    training: 'Steady 35 min + core',
    trainingTime: '05:30',
    trainingDetail: 'Zone 2 cardio + ab circuit',
    focus: 'Abuja land research / real estate',
    meals: ['10:00 Meal 1 (800-1100 cal)', '14:00 Meal 2 (800-1100 cal)', '17:45 Dinner'],
    evening: 'Family call',
  },
  5: { // Friday
    training: 'Gym upper body',
    trainingTime: '06:00',
    trainingDetail: 'Push/pull strength - bench, rows, overhead',
    focus: 'Publish podcast, review trades',
    meals: ['Fast until 18:00', '18:00 Break fast (800-1100 cal)'],
    evening: 'Open mic, sleep by 22:30',
  },
  6: { // Saturday
    training: 'Long steady 45 min',
    trainingTime: '16:45',
    trainingDetail: 'Zone 2 steady state (intervals on Jan 30, Feb 6, Feb 13)',
    focus: 'Prayer, clean house, site visit/event',
    meals: ['Fast until 18:00', '18:00 Break fast (800-1100 cal)'],
    evening: 'Free',
  },
};

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// Morning stack template (habits to do in order)
const MORNING_STACK = [
  'wake_5am',
  'water_journal',
  'training', // varies by day
  'read_growth',
];

const WORK_STACK = [
  'trading_session',
  'meal_1',
  'job_applications',
  'meal_2',
  'project_block',
];

const EVENING_STACK = [
  'dinner',
  'family_time',
  'read_psychology',
  'log_trades',
  'sleep_9pm',
];

export default function DailyStack({ habits, onCompleteHabit, dayOfWeek }: Props) {
  const [expandedStack, setExpandedStack] = useState<'morning' | 'work' | 'evening' | null>('morning');
  const schedule = DAY_SCHEDULES[dayOfWeek];
  const dayName = DAY_NAMES[dayOfWeek];
  const isFastingDay = dayOfWeek === 0 || dayOfWeek === 5 || dayOfWeek === 6;
  const isRestDay = dayOfWeek === 0;

  // Group habits by stack
  const stackedHabits = useMemo(() => {
    const morning: Habit[] = [];
    const work: Habit[] = [];
    const evening: Habit[] = [];

    for (const h of habits) {
      // Categorize by habit name/id patterns
      const name = h.name.toLowerCase();
      const id = h.id;

      if (name.includes('wake') || name.includes('water') || name.includes('journal') ||
          name.includes('train') || name.includes('gym') || name.includes('cardio') ||
          name.includes('strength') || name.includes('read') && name.includes('growth') ||
          name.includes('morning')) {
        morning.push(h);
      } else if (name.includes('trading') || name.includes('meal 1') || name.includes('meal 2') ||
                 name.includes('application') || name.includes('job') || name.includes('project') ||
                 name.includes('podcast') || name.includes('abuja')) {
        work.push(h);
      } else {
        evening.push(h);
      }
    }

    return { morning, work, evening };
  }, [habits]);

  const completedCount = habits.filter(h => h.completedToday).length;
  const totalCount = habits.length;
  const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const renderStack = (
    title: string,
    stackHabits: Habit[],
    stackKey: 'morning' | 'work' | 'evening',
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
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '10px 12px',
                      background: habit.completedToday ? 'rgba(48,209,88,0.06)' : 'var(--ng-bg)',
                      border: `1px solid ${habit.completedToday ? 'rgba(48,209,88,0.3)' : 'var(--ng-border)'}`,
                      borderRadius: 10,
                    }}
                  >
                    {/* Checkbox */}
                    <button
                      onClick={() => onCompleteHabit(habit.id)}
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

        {/* Meal schedule */}
        <div className="font-mono mt-2" style={{ fontSize: 9, color: 'var(--ng-muted)' }}>
          {isFastingDay ? '🕐 Fasting day' : '🍽️'} {schedule.meals.join(' → ')}
        </div>
      </div>

      {/* Stacks */}
      {renderStack('MORNING STACK', stackedHabits.morning, 'morning', '05:00 - 08:00', '🌅')}
      {renderStack('WORK STACK', stackedHabits.work, 'work', '08:00 - 17:00', '💼')}
      {renderStack('EVENING STACK', stackedHabits.evening, 'evening', '17:00 - 21:00', '🌙')}
    </div>
  );
}
