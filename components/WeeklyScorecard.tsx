'use client';
import { useMemo } from 'react';
import { Habit, CATEGORY_COLORS, HabitCategory } from '../lib/gameStore';
import { Storage } from '../lib/storage';

interface Props {
  habits: Habit[];
}

// Get the Monday of the current week
function getWeekStart(): Date {
  const now = new Date();
  const day = now.getDay();
  const diff = now.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(now.setDate(diff));
  monday.setHours(0, 0, 0, 0);
  return monday;
}

// Get array of dates for current week
function getWeekDates(): string[] {
  const monday = getWeekStart();
  const dates: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(d.getDate() + i);
    dates.push(d.toISOString().split('T')[0]);
  }
  return dates;
}

export default function WeeklyScorecard({ habits }: Props) {
  const weekDates = useMemo(() => getWeekDates(), []);
  const today = new Date().toISOString().split('T')[0];
  const dayLabels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  // Get habit completion data for the week
  const weekData = useMemo(() => {
    const habitTimes = Storage.getHabitTimes();
    const habitLog = Storage.getHabitLog();

    // Per-habit completion for the week
    const habitCompletions: Record<string, boolean[]> = {};
    for (const habit of habits) {
      habitCompletions[habit.id] = weekDates.map(date => {
        const dayTimes = habitTimes[date] || {};
        return !!dayTimes[habit.id];
      });
    }

    // Overall daily stats
    const dailyStats = weekDates.map(date => {
      const log = habitLog[date];
      return {
        date,
        completed: log?.completed || 0,
        total: log?.total || habits.length,
      };
    });

    // Category breakdown
    const categoryStats: Record<HabitCategory, { completed: number; total: number }> = {
      body: { completed: 0, total: 0 },
      mind: { completed: 0, total: 0 },
      trade: { completed: 0, total: 0 },
      build: { completed: 0, total: 0 },
      spirit: { completed: 0, total: 0 },
      recovery: { completed: 0, total: 0 },
    };

    for (const habit of habits) {
      const completions = habitCompletions[habit.id];
      const completedDays = completions.filter(Boolean).length;
      const target = habit.weeklyTarget || 7; // Daily habits have 7-day target
      categoryStats[habit.category].total += target;
      categoryStats[habit.category].completed += Math.min(completedDays, target);
    }

    // Overall week stats
    const totalPossible = dailyStats.reduce((sum, d) => sum + d.total, 0);
    const totalCompleted = dailyStats.reduce((sum, d) => sum + d.completed, 0);

    return {
      habitCompletions,
      dailyStats,
      categoryStats,
      weekRate: totalPossible > 0 ? totalCompleted / totalPossible : 0,
      totalCompleted,
      totalPossible,
    };
  }, [habits, weekDates]);

  // Get top performers and needs attention
  const { topPerformers, needsAttention } = useMemo(() => {
    const habitStats = habits.map(h => {
      const completions = weekData.habitCompletions[h.id] || [];
      const completedDays = completions.filter(Boolean).length;
      const target = h.weeklyTarget || 7;
      const rate = completedDays / target;
      return { habit: h, completedDays, target, rate };
    });

    const sorted = [...habitStats].sort((a, b) => b.rate - a.rate);

    return {
      topPerformers: sorted.filter(s => s.rate >= 0.7).slice(0, 3),
      needsAttention: sorted.filter(s => s.rate < 0.5).slice(-3).reverse(),
    };
  }, [habits, weekData]);

  const weekRatePct = Math.round(weekData.weekRate * 100);

  return (
    <div className="card" style={{ borderColor: 'rgba(0,212,255,0.2)' }}>
      <div className="font-orbitron mb-4" style={{ fontSize: 9, color: 'var(--ng-cyan)', letterSpacing: '2px' }}>
        WEEKLY SCORECARD
      </div>

      {/* Overall Progress */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className="font-mono" style={{ fontSize: 11, color: 'var(--ng-text)' }}>Week Progress</span>
          <span className="font-orbitron" style={{
            fontSize: 16,
            color: weekRatePct >= 70 ? 'var(--ng-green)' : weekRatePct >= 40 ? 'var(--ng-amber)' : 'var(--ng-red)'
          }}>
            {weekRatePct}%
          </span>
        </div>
        <div style={{ height: 8, background: 'var(--ng-border)', borderRadius: 4, overflow: 'hidden' }}>
          <div
            style={{
              height: '100%',
              width: `${weekRatePct}%`,
              background: weekRatePct >= 70 ? 'linear-gradient(90deg, #00FF41, #00D4FF)' :
                         weekRatePct >= 40 ? 'linear-gradient(90deg, #FFB800, #FF8C00)' :
                         'linear-gradient(90deg, #FF4757, #FF6B81)',
              borderRadius: 4,
              transition: 'width 0.3s',
            }}
          />
        </div>
        <div className="font-mono mt-1" style={{ fontSize: 9, color: 'var(--ng-muted)' }}>
          {weekData.totalCompleted} / {weekData.totalPossible} completions
        </div>
      </div>

      {/* Daily Breakdown */}
      <div className="mb-4">
        <div className="font-orbitron mb-2" style={{ fontSize: 8, color: 'var(--ng-muted)', letterSpacing: '1px' }}>
          DAILY BREAKDOWN
        </div>
        <div className="flex gap-2">
          {weekDates.map((date, i) => {
            const stat = weekData.dailyStats[i];
            const rate = stat.total > 0 ? stat.completed / stat.total : 0;
            const isToday = date === today;
            const isFuture = date > today;

            return (
              <div key={date} className="flex-1 text-center">
                <div className="font-mono mb-1" style={{
                  fontSize: 9,
                  color: isToday ? 'var(--ng-cyan)' : 'var(--ng-muted)',
                  fontWeight: isToday ? 700 : 400,
                }}>
                  {dayLabels[i]}
                </div>
                <div style={{
                  height: 32,
                  borderRadius: 4,
                  background: isFuture ? 'var(--ng-border)' :
                             rate >= 0.8 ? 'rgba(0,255,65,0.3)' :
                             rate >= 0.5 ? 'rgba(255,184,0,0.3)' :
                             rate > 0 ? 'rgba(255,71,87,0.2)' : 'var(--ng-border)',
                  border: isToday ? '2px solid var(--ng-cyan)' : '1px solid transparent',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  {!isFuture && (
                    <span className="font-orbitron" style={{
                      fontSize: 10,
                      color: rate >= 0.8 ? 'var(--ng-green)' :
                             rate >= 0.5 ? 'var(--ng-amber)' :
                             rate > 0 ? 'var(--ng-red)' : 'var(--ng-dimmer)',
                    }}>
                      {Math.round(rate * 100)}%
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Category Performance */}
      <div className="mb-4">
        <div className="font-orbitron mb-2" style={{ fontSize: 8, color: 'var(--ng-muted)', letterSpacing: '1px' }}>
          CATEGORY PERFORMANCE
        </div>
        <div className="flex flex-wrap gap-2">
          {(Object.entries(weekData.categoryStats) as [HabitCategory, { completed: number; total: number }][])
            .filter(([_, stats]) => stats.total > 0)
            .map(([cat, stats]) => {
              const rate = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;
              return (
                <div key={cat} style={{
                  padding: '6px 10px',
                  background: `${CATEGORY_COLORS[cat]}15`,
                  border: `1px solid ${CATEGORY_COLORS[cat]}33`,
                  borderRadius: 6,
                }}>
                  <div className="font-orbitron" style={{ fontSize: 8, color: CATEGORY_COLORS[cat], letterSpacing: '1px' }}>
                    {cat.toUpperCase()}
                  </div>
                  <div className="font-orbitron" style={{ fontSize: 14, color: CATEGORY_COLORS[cat] }}>
                    {rate}%
                  </div>
                </div>
              );
            })}
        </div>
      </div>

      {/* Top Performers */}
      {topPerformers.length > 0 && (
        <div className="mb-4">
          <div className="font-orbitron mb-2" style={{ fontSize: 8, color: 'var(--ng-green)', letterSpacing: '1px' }}>
            TOP PERFORMERS
          </div>
          {topPerformers.map(({ habit, completedDays, target }) => (
            <div key={habit.id} className="flex items-center gap-2 mb-1">
              <span style={{ fontSize: 14 }}>{habit.icon}</span>
              <span className="font-mono flex-1" style={{ fontSize: 10, color: 'var(--ng-text)' }}>
                {habit.name}
              </span>
              <span className="font-orbitron" style={{ fontSize: 10, color: 'var(--ng-green)' }}>
                {completedDays}/{target}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Needs Attention */}
      {needsAttention.length > 0 && (
        <div>
          <div className="font-orbitron mb-2" style={{ fontSize: 8, color: 'var(--ng-amber)', letterSpacing: '1px' }}>
            NEEDS ATTENTION
          </div>
          {needsAttention.map(({ habit, completedDays, target }) => (
            <div key={habit.id} className="flex items-center gap-2 mb-1">
              <span style={{ fontSize: 14 }}>{habit.icon}</span>
              <span className="font-mono flex-1" style={{ fontSize: 10, color: 'var(--ng-text)' }}>
                {habit.name}
              </span>
              <span className="font-orbitron" style={{ fontSize: 10, color: 'var(--ng-amber)' }}>
                {completedDays}/{target}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
