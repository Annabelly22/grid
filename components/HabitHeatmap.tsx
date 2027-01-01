'use client';
import { useMemo } from 'react';
import { Storage } from '../lib/storage';

interface Props {
  habitId?: string;  // If provided, show heatmap for single habit; otherwise show overall
}

// Generate last 365 days
function getLast365Days(): string[] {
  const days: string[] = [];
  const today = new Date();
  for (let i = 364; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    days.push(d.toISOString().split('T')[0]);
  }
  return days;
}

// Get color based on completion rate
function getColor(rate: number): string {
  if (rate === 0) return 'var(--ng-border)';
  if (rate < 0.25) return '#0e4429';
  if (rate < 0.5) return '#006d32';
  if (rate < 0.75) return '#26a641';
  return '#39d353';
}

// Group days by week (7 days per column)
function groupByWeek(days: string[]): string[][] {
  const weeks: string[][] = [];
  let currentWeek: string[] = [];

  // Find the first day's day of week (0 = Sunday)
  const firstDay = new Date(days[0]);
  const startPadding = firstDay.getDay();

  // Add empty padding for first week
  for (let i = 0; i < startPadding; i++) {
    currentWeek.push('');
  }

  for (const day of days) {
    currentWeek.push(day);
    if (currentWeek.length === 7) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
  }

  // Add remaining days
  if (currentWeek.length > 0) {
    weeks.push(currentWeek);
  }

  return weeks;
}

export default function HabitHeatmap({ habitId }: Props) {
  const days = useMemo(() => getLast365Days(), []);
  const weeks = useMemo(() => groupByWeek(days), [days]);

  // Get completion data
  const completionData = useMemo(() => {
    const habitLog = Storage.getHabitLog();
    const habitTimes = Storage.getHabitTimes();

    const data: Record<string, number> = {};

    for (const day of days) {
      if (habitId) {
        // Single habit mode - check if this habit was completed on this day
        const dayTimes = habitTimes[day] || {};
        data[day] = dayTimes[habitId] ? 1 : 0;
      } else {
        // Overall mode - use habit log completion rate
        const log = habitLog[day];
        if (log && log.total > 0) {
          data[day] = log.completed / log.total;
        } else {
          data[day] = 0;
        }
      }
    }

    return data;
  }, [days, habitId]);

  // Calculate stats
  const stats = useMemo(() => {
    const completedDays = Object.values(completionData).filter(v => v > 0).length;
    const last30Days = days.slice(-30);
    const last30Completed = last30Days.filter(d => completionData[d] > 0).length;

    // Current streak
    let streak = 0;
    for (let i = days.length - 1; i >= 0; i--) {
      if (completionData[days[i]] > 0) {
        streak++;
      } else {
        break;
      }
    }

    // Longest streak
    let longestStreak = 0;
    let currentStreak = 0;
    for (const day of days) {
      if (completionData[day] > 0) {
        currentStreak++;
        longestStreak = Math.max(longestStreak, currentStreak);
      } else {
        currentStreak = 0;
      }
    }

    return {
      totalDays: completedDays,
      last30Days: last30Completed,
      currentStreak: streak,
      longestStreak,
    };
  }, [completionData, days]);

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  // Get month labels for display
  const monthLabels = useMemo(() => {
    const labels: { month: string; weekIndex: number }[] = [];
    let lastMonth = -1;

    weeks.forEach((week, weekIndex) => {
      for (const day of week) {
        if (!day) continue;
        const month = new Date(day).getMonth();
        if (month !== lastMonth) {
          labels.push({ month: months[month], weekIndex });
          lastMonth = month;
        }
        break;
      }
    });

    return labels;
  }, [weeks]);

  return (
    <div className="card" style={{ borderColor: 'rgba(0,212,255,0.2)' }}>
      <div className="font-orbitron mb-3" style={{ fontSize: 9, color: 'var(--ng-cyan)', letterSpacing: '2px' }}>
        {habitId ? 'HABIT CONSISTENCY' : 'OVERALL CONSISTENCY'}
      </div>

      {/* Stats row */}
      <div className="flex gap-4 mb-4" style={{ flexWrap: 'wrap' }}>
        <div>
          <div className="font-orbitron" style={{ fontSize: 20, color: 'var(--ng-green)' }}>{stats.currentStreak}</div>
          <div className="font-mono" style={{ fontSize: 9, color: 'var(--ng-muted)' }}>Current streak</div>
        </div>
        <div>
          <div className="font-orbitron" style={{ fontSize: 20, color: 'var(--ng-amber)' }}>{stats.longestStreak}</div>
          <div className="font-mono" style={{ fontSize: 9, color: 'var(--ng-muted)' }}>Longest streak</div>
        </div>
        <div>
          <div className="font-orbitron" style={{ fontSize: 20, color: 'var(--ng-cyan)' }}>{stats.last30Days}</div>
          <div className="font-mono" style={{ fontSize: 9, color: 'var(--ng-muted)' }}>Last 30 days</div>
        </div>
        <div>
          <div className="font-orbitron" style={{ fontSize: 20, color: 'var(--ng-text)' }}>{stats.totalDays}</div>
          <div className="font-mono" style={{ fontSize: 9, color: 'var(--ng-muted)' }}>Total days</div>
        </div>
      </div>

      {/* Month labels */}
      <div style={{ position: 'relative', marginLeft: 20, marginBottom: 2, height: 12 }}>
        {monthLabels.map((label, i) => (
          <span
            key={i}
            className="font-mono"
            style={{
              position: 'absolute',
              left: label.weekIndex * 11,
              fontSize: 8,
              color: 'var(--ng-muted)',
            }}
          >
            {label.month}
          </span>
        ))}
      </div>

      {/* Heatmap grid */}
      <div style={{ display: 'flex', gap: 2, overflowX: 'auto', paddingBottom: 8 }}>
        {/* Day labels */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginRight: 4 }}>
          {['', 'M', '', 'W', '', 'F', ''].map((d, i) => (
            <div key={i} className="font-mono" style={{ height: 9, fontSize: 7, color: 'var(--ng-dimmer)', lineHeight: '9px' }}>
              {d}
            </div>
          ))}
        </div>

        {/* Weeks */}
        {weeks.map((week, weekIndex) => (
          <div key={weekIndex} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {week.map((day, dayIndex) => (
              <div
                key={dayIndex}
                title={day ? `${day}: ${habitId ? (completionData[day] > 0 ? 'Completed' : 'Not completed') : `${Math.round(completionData[day] * 100)}% complete`}` : ''}
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: 2,
                  background: day ? getColor(completionData[day]) : 'transparent',
                }}
              />
            ))}
          </div>
        ))}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-2 mt-2">
        <span className="font-mono" style={{ fontSize: 8, color: 'var(--ng-dimmer)' }}>Less</span>
        {[0, 0.25, 0.5, 0.75, 1].map((rate, i) => (
          <div
            key={i}
            style={{
              width: 9,
              height: 9,
              borderRadius: 2,
              background: getColor(rate),
            }}
          />
        ))}
        <span className="font-mono" style={{ fontSize: 8, color: 'var(--ng-dimmer)' }}>More</span>
      </div>
    </div>
  );
}
