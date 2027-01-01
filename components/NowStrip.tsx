'use client';
import { useState, useEffect } from 'react';

// Schedule blocks per day of week - activity blocks only, fasting is separate
const SCHEDULE: Record<number, { start: number; end: number; label: string }[]> = {
  0: [ // Sunday - Rest day
    { start: 5, end: 10, label: 'MORNING' },
    { start: 10, end: 14, label: 'CHURCH' },
    { start: 14, end: 18, label: 'MEAL PREP' },
    { start: 18, end: 21, label: 'EVENING' },
  ],
  1: [ // Monday
    { start: 5, end: 6, label: 'TRAINING' },
    { start: 6, end: 8, label: 'MORNING' },
    { start: 8, end: 12, label: 'DEEP WORK' },
    { start: 12, end: 14, label: 'MIDDAY' },
    { start: 14, end: 17, label: 'PROJECT' },
    { start: 17, end: 18, label: 'DINNER' },
    { start: 18, end: 21, label: 'EVENING' },
  ],
  2: [ // Tuesday
    { start: 5, end: 8, label: 'MORNING' },
    { start: 8, end: 12, label: 'DEEP WORK' },
    { start: 12, end: 14, label: 'MIDDAY' },
    { start: 14, end: 16, label: 'PROJECT' },
    { start: 16, end: 18, label: 'GYM' },
    { start: 18, end: 21, label: 'EVENING' },
  ],
  3: [ // Wednesday
    { start: 5, end: 7, label: 'GYM' },
    { start: 7, end: 8, label: 'MORNING' },
    { start: 8, end: 12, label: 'DEEP WORK' },
    { start: 12, end: 14, label: 'MIDDAY' },
    { start: 14, end: 18, label: 'PROJECT' },
    { start: 18, end: 20, label: 'RUN CLUB' },
    { start: 20, end: 21, label: 'EVENING' },
  ],
  4: [ // Thursday
    { start: 5, end: 6, label: 'TRAINING' },
    { start: 6, end: 8, label: 'MORNING' },
    { start: 8, end: 12, label: 'DEEP WORK' },
    { start: 12, end: 14, label: 'MIDDAY' },
    { start: 14, end: 17, label: 'PROJECT' },
    { start: 17, end: 18, label: 'DINNER' },
    { start: 18, end: 21, label: 'EVENING' },
  ],
  5: [ // Friday - 20:4 fast but still has activities
    { start: 5, end: 7, label: 'GYM' },
    { start: 7, end: 12, label: 'DEEP WORK' },
    { start: 12, end: 15, label: 'PROJECT' },
    { start: 15, end: 18, label: 'REVIEW' },
    { start: 18, end: 22, label: 'EVENING' },
  ],
  6: [ // Saturday - 20:4 fast but still has activities
    { start: 5, end: 10, label: 'MORNING' },
    { start: 10, end: 14, label: 'ERRANDS' },
    { start: 14, end: 16, label: 'FREE' },
    { start: 16, end: 18, label: 'TRAINING' },
    { start: 18, end: 22, label: 'EVENING' },
  ],
};

// Fasting days: Fri (5), Sat (6), Sun (0) - 20:4 fast until 18:00
const FASTING_DAYS = [0, 5, 6];

function formatDuration(minutes: number): string {
  if (minutes < 0) return '0m';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export default function NowStrip() {
  const [now, setNow] = useState(new Date());
  const [expanded, setExpanded] = useState(false);

  // Update every 30 seconds per spec (less stressful than real-time)
  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(interval);
  }, []);

  const hour = now.getHours();
  const minute = now.getMinutes();
  const currentMinutes = hour * 60 + minute;
  const dayOfWeek = now.getDay();
  const blocks = SCHEDULE[dayOfWeek] || [];

  // Check if currently fasting (Fri/Sat/Sun before 18:00)
  const isFastingDay = FASTING_DAYS.includes(dayOfWeek);
  const isFasting = isFastingDay && hour < 18;
  const fastingEndsAt = 18 * 60; // 18:00
  const minutesUntilFastEnds = isFasting ? fastingEndsAt - currentMinutes : 0;

  // Find current block
  const currentBlock = blocks.find(b => hour >= b.start && hour < b.end);

  // Find next block
  const nextBlockIdx = blocks.findIndex(b => b.start > hour);
  const nextBlock = nextBlockIdx >= 0 ? blocks[nextBlockIdx] : null;

  // Calculate minutes until next block
  const nextBlockMinutes = nextBlock ? (nextBlock.start * 60) - currentMinutes : 0;

  // Check if we're past the last block (overdue for sleep)
  const lastBlock = blocks[blocks.length - 1];
  const isPastSchedule = lastBlock && hour >= lastBlock.end;
  const minutesPastSchedule = isPastSchedule ? currentMinutes - (lastBlock.end * 60) : 0;

  // Determine urgency level per spec
  type Urgency = 'neutral' | 'warm' | 'hot' | 'overdue';
  let urgency: Urgency = 'neutral';
  if (isPastSchedule) {
    urgency = 'overdue';
  } else if (nextBlockMinutes <= 15 && nextBlockMinutes > 0) {
    urgency = 'hot';
  } else if (nextBlockMinutes <= 30 && nextBlockMinutes > 0) {
    urgency = 'warm';
  }

  // Colors per spec
  const colors: Record<Urgency, { bg: string; border: string; text: string; accent: string }> = {
    neutral: {
      bg: 'rgba(42,42,58,0.6)',
      border: 'rgba(106,106,138,0.3)',
      text: 'var(--ng-muted)',
      accent: 'var(--ng-text)',
    },
    warm: {
      bg: 'rgba(255,184,0,0.1)',
      border: 'rgba(255,184,0,0.3)',
      text: 'var(--ng-amber)',
      accent: 'var(--ng-amber)',
    },
    hot: {
      bg: 'rgba(255,71,87,0.12)',
      border: 'rgba(255,71,87,0.4)',
      text: 'var(--ng-red)',
      accent: 'var(--ng-red)',
    },
    overdue: {
      bg: 'var(--ng-red)',
      border: 'var(--ng-red)',
      text: '#fff',
      accent: '#fff',
    },
  };

  const c = colors[urgency];

  // Get next 3 blocks for expanded view
  const upcomingBlocks = nextBlockIdx >= 0 ? blocks.slice(nextBlockIdx, nextBlockIdx + 3) : [];

  // Build display strings per spec format: BLOCK → Xh Xm → NEXT
  const currentLabel = currentBlock?.label || (isPastSchedule ? 'LATE' : 'OPEN');
  const timeDisplay = isPastSchedule
    ? `+${formatDuration(minutesPastSchedule)}`
    : nextBlock
    ? formatDuration(nextBlockMinutes)
    : `${formatDuration((24 * 60) - currentMinutes)} left`;
  const nextLabel = isPastSchedule ? 'SLEEP' : nextBlock?.label || 'tomorrow';
  const statusLabel = urgency === 'hot' ? 'READY' : urgency === 'overdue' ? 'LATE' : '';

  return (
    <div style={{
      padding: '0 16px',
      marginBottom: 8,
      // Safe area for iPhone notch/Dynamic Island
      paddingTop: 'env(safe-area-inset-top, 0px)',
    }}>
      {/* Fasting indicator - separate from activity blocks */}
      {isFasting && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          padding: '6px 12px',
          marginBottom: 6,
          background: 'rgba(147,51,234,0.12)',
          border: '1px solid rgba(147,51,234,0.3)',
          borderRadius: 8,
        }}>
          <span style={{ fontSize: 12 }}>⏱️</span>
          <span className="font-orbitron" style={{ fontSize: 10, color: 'var(--ng-purple)', letterSpacing: '1px' }}>
            FASTING
          </span>
          <span className="font-mono" style={{ fontSize: 11, color: 'var(--ng-purple)', fontWeight: 600 }}>
            {formatDuration(minutesUntilFastEnds)} until 18:00
          </span>
        </div>
      )}

      {/* Main strip - tappable */}
      <button
        onClick={() => setExpanded(!expanded)}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 14px',
          background: c.bg,
          border: `1px solid ${c.border}`,
          borderRadius: expanded ? '10px 10px 0 0' : 10,
          cursor: 'pointer',
          transition: 'all 0.15s',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {/* Current block */}
          <span className="font-orbitron" style={{
            fontSize: 11,
            color: c.accent,
            letterSpacing: '1px',
          }}>
            {currentLabel}
          </span>

          {/* Arrow */}
          <span style={{ color: c.text, fontSize: 10 }}>→</span>

          {/* Time until next */}
          <span className="font-mono" style={{
            fontSize: 12,
            fontWeight: 600,
            color: c.accent,
          }}>
            {timeDisplay}
          </span>

          {/* Arrow */}
          <span style={{ color: c.text, fontSize: 10 }}>→</span>

          {/* Next block */}
          <span className="font-orbitron" style={{
            fontSize: 11,
            color: c.text,
            letterSpacing: '1px',
          }}>
            {nextLabel}
          </span>
        </div>

        {/* Status label (READY/LATE) or expand indicator */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {statusLabel && (
            <span className="font-orbitron" style={{
              fontSize: 9,
              padding: '2px 6px',
              borderRadius: 4,
              background: urgency === 'overdue' ? 'rgba(0,0,0,0.3)' : 'rgba(255,71,87,0.2)',
              color: c.accent,
              letterSpacing: '1px',
            }}>
              {statusLabel}
            </span>
          )}
          <span style={{ color: c.text, fontSize: 10 }}>
            {expanded ? '▲' : '▼'}
          </span>
        </div>
      </button>

      {/* Expanded view - next 3 blocks */}
      {expanded && (
        <div style={{
          background: 'var(--ng-surface)',
          border: `1px solid ${c.border}`,
          borderTop: 'none',
          borderRadius: '0 0 10px 10px',
          padding: '8px 14px',
        }}>
          {upcomingBlocks.length > 0 ? (
            upcomingBlocks.map((block, i) => {
              const blockStartMinutes = block.start * 60;
              const minutesUntil = blockStartMinutes - currentMinutes;
              return (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '6px 0',
                    borderBottom: i < upcomingBlocks.length - 1 ? '1px solid var(--ng-border)' : 'none',
                  }}
                >
                  <span className="font-orbitron" style={{
                    fontSize: 10,
                    color: i === 0 ? 'var(--ng-text)' : 'var(--ng-muted)',
                    letterSpacing: '1px',
                  }}>
                    {block.label}
                  </span>
                  <span className="font-mono" style={{
                    fontSize: 10,
                    color: 'var(--ng-muted)',
                  }}>
                    {`${block.start}:00`} · in {formatDuration(minutesUntil)}
                  </span>
                </div>
              );
            })
          ) : (
            <div className="font-mono" style={{
              fontSize: 10,
              color: 'var(--ng-muted)',
              textAlign: 'center',
              padding: '4px 0',
            }}>
              No more blocks today
            </div>
          )}
        </div>
      )}
    </div>
  );
}
