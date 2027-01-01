'use client';
import { useState, useEffect, useMemo } from 'react';

const WEIGHT_KEY = 'grid_weight_journey';

interface WeightEntry {
  date: string; // ISO date
  weight: number; // lbs
}

interface WeightGoal {
  startWeight: number;
  currentWeight: number;
  goalWeight: number;
  startDate: string;
  targetDate: string;
  weeklyRate: number; // lbs per week (negative for loss)
  entries: WeightEntry[];
}

const DEFAULT_GOAL: WeightGoal = {
  startWeight: 0,
  currentWeight: 0,
  goalWeight: 0,
  startDate: new Date().toISOString().split('T')[0],
  targetDate: '',
  weeklyRate: -1.0,
  entries: [],
};

function formatDate(dateStr: string): string {
  const d = new Date(dateStr + 'T12:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatDateLong(dateStr: string): string {
  const d = new Date(dateStr + 'T12:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function daysBetween(d1: string, d2: string): number {
  const date1 = new Date(d1 + 'T12:00:00');
  const date2 = new Date(d2 + 'T12:00:00');
  return Math.round((date2.getTime() - date1.getTime()) / (1000 * 60 * 60 * 24));
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr + 'T12:00:00');
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

export default function WeightJourney() {
  const [goal, setGoal] = useState<WeightGoal>(DEFAULT_GOAL);
  const [view, setView] = useState<'setup' | 'timeline' | 'log'>('timeline');
  const [newWeight, setNewWeight] = useState('');
  const [editingSetup, setEditingSetup] = useState(false);

  // Form state for setup
  const [formStart, setFormStart] = useState('');
  const [formGoal, setFormGoal] = useState('');
  const [formRate, setFormRate] = useState('-1.0');
  const [formStartDate, setFormStartDate] = useState('');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(WEIGHT_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        setGoal(parsed);
        if (!parsed.startWeight) {
          setView('setup');
        }
      } else {
        setView('setup');
      }
    } catch {}
  }, []);

  const save = (newGoal: WeightGoal) => {
    setGoal(newGoal);
    localStorage.setItem(WEIGHT_KEY, JSON.stringify(newGoal));
  };

  const handleSetup = () => {
    const start = parseFloat(formStart);
    const goalW = parseFloat(formGoal);
    const rate = parseFloat(formRate);
    if (isNaN(start) || isNaN(goalW) || isNaN(rate) || !formStartDate) return;

    const weightDiff = goalW - start;
    const weeksNeeded = Math.abs(weightDiff / rate);
    const daysNeeded = Math.round(weeksNeeded * 7);
    const targetDate = addDays(formStartDate, daysNeeded);

    save({
      startWeight: start,
      currentWeight: start,
      goalWeight: goalW,
      startDate: formStartDate,
      targetDate,
      weeklyRate: rate,
      entries: [{ date: formStartDate, weight: start }],
    });
    setEditingSetup(false);
    setView('timeline');
  };

  const handleLogWeight = () => {
    const weight = parseFloat(newWeight);
    if (isNaN(weight)) return;

    const today = new Date().toISOString().split('T')[0];
    const newEntries = [...goal.entries.filter(e => e.date !== today), { date: today, weight }];
    newEntries.sort((a, b) => a.date.localeCompare(b.date));

    save({
      ...goal,
      currentWeight: weight,
      entries: newEntries,
    });
    setNewWeight('');
  };

  const openSetup = () => {
    setFormStart(goal.startWeight ? goal.startWeight.toString() : '');
    setFormGoal(goal.goalWeight ? goal.goalWeight.toString() : '');
    setFormRate(goal.weeklyRate ? goal.weeklyRate.toString() : '-1.0');
    setFormStartDate(goal.startDate || new Date().toISOString().split('T')[0]);
    setEditingSetup(true);
    setView('setup');
  };

  // Calculate projections
  const projections = useMemo(() => {
    if (!goal.startWeight || !goal.goalWeight) return [];

    const today = new Date().toISOString().split('T')[0];
    const points: { date: string; projected: number; actual?: number }[] = [];

    // Generate weekly projections
    let currentDate = goal.startDate;
    let projectedWeight = goal.startWeight;
    const isLoss = goal.weeklyRate < 0;

    while (isLoss ? projectedWeight > goal.goalWeight : projectedWeight < goal.goalWeight) {
      const entry = goal.entries.find(e => e.date === currentDate);
      points.push({
        date: currentDate,
        projected: Math.round(projectedWeight * 10) / 10,
        actual: entry?.weight,
      });
      currentDate = addDays(currentDate, 7);
      projectedWeight += goal.weeklyRate;
      if (points.length > 52) break; // Max 1 year
    }

    // Add goal point
    points.push({
      date: goal.targetDate,
      projected: goal.goalWeight,
      actual: goal.entries.find(e => e.date === goal.targetDate)?.weight,
    });

    return points;
  }, [goal]);

  // Progress calculations - only calculate if we have valid data
  const hasValidGoal = goal.startWeight > 0 && goal.goalWeight > 0 && goal.targetDate;
  const totalToLose = hasValidGoal ? Math.abs(goal.startWeight - goal.goalWeight) : 0;
  const lost = hasValidGoal ? Math.abs(goal.startWeight - goal.currentWeight) : 0;
  const progressPct = totalToLose > 0 ? Math.min(100, Math.round((lost / totalToLose) * 100)) : 0;
  const remaining = hasValidGoal ? Math.abs(goal.currentWeight - goal.goalWeight) : 0;
  const isLoss = goal.goalWeight < goal.startWeight;

  const today = new Date().toISOString().split('T')[0];
  const daysElapsed = hasValidGoal ? daysBetween(goal.startDate, today) : 0;
  const daysTotal = hasValidGoal ? daysBetween(goal.startDate, goal.targetDate) : 0;
  const daysRemaining = Math.max(0, daysTotal - daysElapsed);
  const weeksRemaining = Math.round(daysRemaining / 7 * 10) / 10;

  // Check if ahead/behind schedule
  const expectedWeight = hasValidGoal ? goal.startWeight + (goal.weeklyRate * (daysElapsed / 7)) : 0;
  const diff = hasValidGoal ? goal.currentWeight - expectedWeight : 0;
  const status = Math.abs(diff) < 0.7 ? 'on-track' : (isLoss ? (diff < 0 ? 'ahead' : 'behind') : (diff > 0 ? 'ahead' : 'behind'));

  // Check if goal reached
  const goalReached = progressPct >= 100;

  // Next phase options (Atomic Habits: identity-based goals continue)
  const NEXT_PHASES = [
    {
      id: 'maintain',
      title: 'MAINTAIN',
      icon: '⚖️',
      color: 'var(--ng-green)',
      identity: 'I am someone who maintains a healthy weight',
      calories: 'Eat at maintenance (~0 cal adjustment)',
      focus: 'Consistency, sustainable habits, enjoying your new body',
      protein: '0.8-1g per lb bodyweight',
    },
    {
      id: 'strength',
      title: 'BUILD STRENGTH',
      icon: '💪',
      color: 'var(--ng-cyan)',
      identity: 'I am someone who builds strength and muscle',
      calories: 'Slight surplus (+200-300 cal/day)',
      focus: 'Progressive overload, compound lifts, recovery',
      protein: '1-1.2g per lb bodyweight',
    },
    {
      id: 'cut',
      title: 'CUT MORE',
      icon: '🔥',
      color: 'var(--ng-amber)',
      identity: 'I am someone who pushes to their ideal physique',
      calories: 'Continue deficit (-300-500 cal/day)',
      focus: 'Preserve muscle, increase cardio, patience',
      protein: '1-1.2g per lb bodyweight (critical)',
    },
    {
      id: 'cardio',
      title: 'CARDIO FOCUS',
      icon: '🫀',
      color: '#FF6B9D',
      identity: 'I am someone who prioritizes heart health',
      calories: 'Eat at maintenance or slight deficit',
      focus: 'Zone 2 cardio, VO2 max, endurance',
      protein: '0.7-0.9g per lb bodyweight',
    },
  ];

  // Show setup if no valid goal data
  if (view === 'setup' || editingSetup || !hasValidGoal) {
    return (
      <div>
        <div className="font-orbitron" style={{ fontSize: 8, color: 'var(--ng-cyan)', letterSpacing: '3px', marginBottom: 16 }}>
          {goal.startWeight ? 'EDIT JOURNEY' : 'START YOUR JOURNEY'}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label className="font-mono" style={{ fontSize: 10, color: 'var(--ng-muted)', display: 'block', marginBottom: 6 }}>
              Starting Weight (lbs)
            </label>
            <input
              type="number"
              step="0.1"
              className="ng-input"
              value={formStart}
              onChange={e => setFormStart(e.target.value)}
              placeholder="e.g. 165"
              style={{ width: '100%' }}
            />
          </div>

          <div>
            <label className="font-mono" style={{ fontSize: 10, color: 'var(--ng-muted)', display: 'block', marginBottom: 6 }}>
              Goal Weight (lbs)
            </label>
            <input
              type="number"
              step="0.1"
              className="ng-input"
              value={formGoal}
              onChange={e => setFormGoal(e.target.value)}
              placeholder="e.g. 145"
              style={{ width: '100%' }}
            />
          </div>

          <div>
            <label className="font-mono" style={{ fontSize: 10, color: 'var(--ng-muted)', display: 'block', marginBottom: 6 }}>
              Weekly Rate (lbs/week)
            </label>
            <div style={{ display: 'flex', gap: 8 }}>
              {['-0.5', '-1.0', '-1.5', '-2.0'].map(r => (
                <button
                  key={r}
                  onClick={() => setFormRate(r)}
                  style={{
                    flex: 1,
                    padding: '10px 8px',
                    fontSize: 11,
                    fontWeight: 600,
                    border: `1px solid ${formRate === r ? 'var(--ng-cyan)' : 'var(--ng-border)'}`,
                    background: formRate === r ? 'rgba(0,212,255,0.12)' : 'transparent',
                    color: formRate === r ? 'var(--ng-cyan)' : 'var(--ng-muted)',
                    borderRadius: 8,
                    cursor: 'pointer',
                  }}
                >
                  {r} lb
                </button>
              ))}
            </div>
            <div className="font-mono" style={{ fontSize: 9, color: 'var(--ng-dimmer)', marginTop: 6 }}>
              -1 lb/week is sustainable. -2 lbs/week is aggressive.
            </div>
          </div>

          <div>
            <label className="font-mono" style={{ fontSize: 10, color: 'var(--ng-muted)', display: 'block', marginBottom: 6 }}>
              Start Date
            </label>
            <input
              type="date"
              className="ng-input"
              value={formStartDate}
              onChange={e => setFormStartDate(e.target.value)}
              style={{ width: '100%' }}
            />
          </div>

          {formStart && formGoal && formRate && formStartDate && (
            <div style={{
              padding: 14,
              background: 'rgba(0,212,255,0.08)',
              border: '1px solid rgba(0,212,255,0.2)',
              borderRadius: 12,
            }}>
              <div className="font-orbitron" style={{ fontSize: 8, color: 'var(--ng-cyan)', letterSpacing: '2px', marginBottom: 8 }}>
                PROJECTED TIMELINE
              </div>
              <div className="font-mono" style={{ fontSize: 12, color: 'var(--ng-text)' }}>
                {(() => {
                  const diff = Math.abs(parseFloat(formGoal) - parseFloat(formStart));
                  const weeks = Math.ceil(diff / Math.abs(parseFloat(formRate)));
                  const target = addDays(formStartDate, weeks * 7);
                  return (
                    <>
                      <strong style={{ color: 'var(--ng-green)' }}>{weeks} weeks</strong> to reach {formGoal} lbs
                      <br />
                      <span style={{ color: 'var(--ng-muted)', fontSize: 11 }}>
                        Target date: {formatDateLong(target)}
                      </span>
                    </>
                  );
                })()}
              </div>
            </div>
          )}

          <div style={{ display: 'flex', gap: 10 }}>
            {goal.startWeight > 0 && (
              <button
                onClick={() => { setEditingSetup(false); setView('timeline'); }}
                style={{
                  flex: 1,
                  padding: '12px',
                  fontSize: 11,
                  fontWeight: 600,
                  background: 'transparent',
                  color: 'var(--ng-muted)',
                  border: '1px solid var(--ng-border)',
                  borderRadius: 10,
                  cursor: 'pointer',
                }}
              >
                CANCEL
              </button>
            )}
            <button
              onClick={handleSetup}
              disabled={!formStart || !formGoal || !formRate || !formStartDate}
              style={{
                flex: 1,
                padding: '12px',
                fontSize: 11,
                fontWeight: 600,
                background: 'var(--ng-green)',
                color: '#000',
                border: 'none',
                borderRadius: 10,
                cursor: 'pointer',
                opacity: (!formStart || !formGoal || !formRate || !formStartDate) ? 0.5 : 1,
              }}
            >
              {goal.startWeight ? 'UPDATE GOAL' : 'START JOURNEY'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* View Toggle */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 20 }}>
        {[
          { id: 'timeline', label: '📈 TIMELINE' },
          { id: 'log', label: '📝 LOG' },
        ].map(v => (
          <button
            key={v.id}
            onClick={() => setView(v.id as 'timeline' | 'log')}
            className="font-orbitron"
            style={{
              flex: 1,
              padding: '10px',
              fontSize: 10,
              letterSpacing: '1px',
              border: `1px solid ${view === v.id ? 'var(--ng-cyan)' : 'var(--ng-border)'}`,
              color: view === v.id ? 'var(--ng-cyan)' : 'var(--ng-muted)',
              background: view === v.id ? 'rgba(0,212,255,0.08)' : 'transparent',
              borderRadius: 8,
              cursor: 'pointer',
            }}
          >
            {v.label}
          </button>
        ))}
        <button
          onClick={openSetup}
          className="font-orbitron"
          style={{
            padding: '10px 14px',
            fontSize: 10,
            letterSpacing: '1px',
            border: '1px solid var(--ng-border)',
            color: 'var(--ng-muted)',
            background: 'transparent',
            borderRadius: 8,
            cursor: 'pointer',
          }}
        >
          ⚙️
        </button>
      </div>

      {/* Hero Stats */}
      <div style={{
        padding: 20,
        background: 'linear-gradient(135deg, rgba(0,212,255,0.08), rgba(48,209,88,0.05))',
        border: '1px solid rgba(0,212,255,0.2)',
        borderRadius: 16,
        marginBottom: 20,
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
          <div>
            <div className="font-orbitron" style={{ fontSize: 8, color: 'var(--ng-muted)', letterSpacing: '2px', marginBottom: 4 }}>CURRENT</div>
            <div className="font-orbitron" style={{ fontSize: 32, color: 'var(--ng-text)', fontWeight: 900, lineHeight: 1 }}>
              {goal.currentWeight.toFixed(1)}
              <span style={{ fontSize: 14, color: 'var(--ng-muted)', marginLeft: 4 }}>lbs</span>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="font-orbitron" style={{ fontSize: 8, color: 'var(--ng-muted)', letterSpacing: '2px', marginBottom: 4 }}>GOAL</div>
            <div className="font-orbitron" style={{ fontSize: 20, color: 'var(--ng-green)', fontWeight: 700 }}>
              {goal.goalWeight.toFixed(1)} lbs
            </div>
          </div>
        </div>

        {/* Progress bar */}
        <div style={{ marginBottom: 12 }}>
          <div style={{ height: 8, background: 'var(--ng-border)', borderRadius: 4, overflow: 'hidden' }}>
            <div style={{
              height: '100%',
              width: `${progressPct}%`,
              background: 'linear-gradient(90deg, var(--ng-cyan), var(--ng-green))',
              borderRadius: 4,
              transition: 'width 0.5s ease',
            }} />
          </div>
          <div className="flex justify-between mt-2">
            <span className="font-mono" style={{ fontSize: 10, color: 'var(--ng-muted)' }}>
              {goal.startWeight.toFixed(1)} lbs
            </span>
            <span className="font-orbitron" style={{ fontSize: 11, color: progressPct >= 100 ? 'var(--ng-green)' : 'var(--ng-cyan)', fontWeight: 700 }}>
              {progressPct}%
            </span>
            <span className="font-mono" style={{ fontSize: 10, color: 'var(--ng-green)' }}>
              {goal.goalWeight.toFixed(1)} lbs
            </span>
          </div>
        </div>

        {/* Stats row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
          <div style={{ textAlign: 'center', padding: '10px 6px', background: 'var(--ng-bg)', borderRadius: 10 }}>
            <div className="font-orbitron" style={{ fontSize: 16, color: 'var(--ng-green)', fontWeight: 700 }}>
              {isLoss ? '-' : '+'}{lost.toFixed(1)}
            </div>
            <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)', marginTop: 2 }}>LBS {isLoss ? 'LOST' : 'GAINED'}</div>
          </div>
          <div style={{ textAlign: 'center', padding: '10px 6px', background: 'var(--ng-bg)', borderRadius: 10 }}>
            <div className="font-orbitron" style={{ fontSize: 16, color: 'var(--ng-amber)', fontWeight: 700 }}>
              {remaining.toFixed(1)}
            </div>
            <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)', marginTop: 2 }}>LBS TO GO</div>
          </div>
          <div style={{ textAlign: 'center', padding: '10px 6px', background: 'var(--ng-bg)', borderRadius: 10 }}>
            <div className="font-orbitron" style={{ fontSize: 16, color: 'var(--ng-cyan)', fontWeight: 700 }}>
              {weeksRemaining}
            </div>
            <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)', marginTop: 2 }}>WEEKS LEFT</div>
          </div>
        </div>

        {/* Status badge */}
        <div style={{
          marginTop: 12,
          padding: '8px 12px',
          background: status === 'on-track' ? 'rgba(48,209,88,0.1)' : status === 'ahead' ? 'rgba(0,212,255,0.1)' : 'rgba(255,184,0,0.1)',
          border: `1px solid ${status === 'on-track' ? 'rgba(48,209,88,0.3)' : status === 'ahead' ? 'rgba(0,212,255,0.3)' : 'rgba(255,184,0,0.3)'}`,
          borderRadius: 8,
          textAlign: 'center',
        }}>
          <span className="font-orbitron" style={{
            fontSize: 10,
            color: status === 'on-track' ? 'var(--ng-green)' : status === 'ahead' ? 'var(--ng-cyan)' : 'var(--ng-amber)',
            letterSpacing: '1px',
          }}>
            {status === 'on-track' ? '✓ ON TRACK' : status === 'ahead' ? '🚀 AHEAD OF SCHEDULE' : '⚡ PUSH HARDER'}
          </span>
          <span className="font-mono" style={{ fontSize: 9, color: 'var(--ng-muted)', marginLeft: 8 }}>
            Expected: {expectedWeight.toFixed(1)} lbs
          </span>
        </div>
      </div>

      {/* Goal Reached - What's Next (Atomic Habits: the journey continues) */}
      {goalReached && (
        <div style={{
          padding: 20,
          background: 'linear-gradient(135deg, rgba(48,209,88,0.12), rgba(255,184,0,0.08))',
          border: '1px solid rgba(48,209,88,0.3)',
          borderRadius: 16,
          marginBottom: 20,
        }}>
          {/* Celebration */}
          <div style={{ textAlign: 'center', marginBottom: 20 }}>
            <div style={{ fontSize: 40, marginBottom: 8 }}>🏆</div>
            <div className="font-orbitron" style={{ fontSize: 14, color: 'var(--ng-green)', letterSpacing: '2px', marginBottom: 4 }}>
              GOAL ACHIEVED
            </div>
            <div className="font-mono" style={{ fontSize: 11, color: 'var(--ng-muted)' }}>
              You've proven you can transform. The question now is: who do you want to become next?
            </div>
          </div>

          {/* Atomic Habits Quote */}
          <div style={{
            padding: 12,
            background: 'rgba(0,0,0,0.2)',
            borderRadius: 10,
            marginBottom: 20,
            borderLeft: '3px solid var(--ng-amber)',
          }}>
            <div className="font-mono" style={{ fontSize: 10, color: 'var(--ng-text)', fontStyle: 'italic', lineHeight: 1.6 }}>
              "The goal is not to lose weight. The goal is to become the type of person who maintains a healthy lifestyle."
            </div>
            <div className="font-mono" style={{ fontSize: 9, color: 'var(--ng-amber)', marginTop: 6 }}>
              — Atomic Habits
            </div>
          </div>

          {/* Next Phase Options */}
          <div className="font-orbitron" style={{ fontSize: 8, color: 'var(--ng-cyan)', letterSpacing: '3px', marginBottom: 12 }}>
            WHAT'S NEXT?
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {NEXT_PHASES.map(phase => (
              <div
                key={phase.id}
                style={{
                  padding: 14,
                  background: 'var(--ng-bg)',
                  border: `1px solid ${phase.color}44`,
                  borderLeft: `3px solid ${phase.color}`,
                  borderRadius: 10,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                  <span style={{ fontSize: 20 }}>{phase.icon}</span>
                  <div className="font-orbitron" style={{ fontSize: 12, color: phase.color, letterSpacing: '1px' }}>
                    {phase.title}
                  </div>
                </div>

                <div className="font-mono" style={{ fontSize: 10, color: 'var(--ng-purple)', fontStyle: 'italic', marginBottom: 8 }}>
                  "{phase.identity}"
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div className="font-mono" style={{ fontSize: 9, color: 'var(--ng-muted)' }}>
                    <strong style={{ color: 'var(--ng-text)' }}>Calories:</strong> {phase.calories}
                  </div>
                  <div className="font-mono" style={{ fontSize: 9, color: 'var(--ng-muted)' }}>
                    <strong style={{ color: 'var(--ng-text)' }}>Protein:</strong> {phase.protein}
                  </div>
                  <div className="font-mono" style={{ fontSize: 9, color: 'var(--ng-muted)' }}>
                    <strong style={{ color: 'var(--ng-text)' }}>Focus:</strong> {phase.focus}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* New Goal Button */}
          <button
            onClick={openSetup}
            style={{
              width: '100%',
              marginTop: 16,
              padding: '14px',
              fontSize: 12,
              fontWeight: 600,
              background: 'var(--ng-green)',
              color: '#000',
              border: 'none',
              borderRadius: 10,
              cursor: 'pointer',
            }}
          >
            SET NEW GOAL
          </button>
        </div>
      )}

      {view === 'timeline' && (
        <>
          {/* Timeline projection */}
          <div style={{
            padding: 16,
            background: 'var(--ng-surface)',
            border: '1px solid var(--ng-border)',
            borderRadius: 14,
            marginBottom: 20,
          }}>
            <div className="font-orbitron" style={{ fontSize: 8, color: 'var(--ng-amber)', letterSpacing: '3px', marginBottom: 16 }}>
              PROJECTED MILESTONES
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {projections.map((p, i) => {
                const isPast = p.date <= today;
                const isGoal = i === projections.length - 1;
                const hasActual = p.actual !== undefined;

                return (
                  <div
                    key={p.date}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      padding: '10px 12px',
                      background: isGoal ? 'rgba(48,209,88,0.08)' : isPast ? 'var(--ng-bg)' : 'transparent',
                      border: `1px solid ${isGoal ? 'var(--ng-green)' : isPast ? 'var(--ng-border)' : 'var(--ng-border)'}`,
                      borderRadius: 10,
                      opacity: isPast ? 1 : 0.6,
                    }}
                  >
                    {/* Timeline dot */}
                    <div style={{
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      background: isGoal ? 'var(--ng-green)' : hasActual ? 'var(--ng-cyan)' : 'var(--ng-border)',
                      boxShadow: isGoal ? '0 0 8px var(--ng-green)' : 'none',
                      flexShrink: 0,
                    }} />

                    {/* Date */}
                    <div style={{ flex: 1 }}>
                      <div className="font-mono" style={{ fontSize: 11, color: isGoal ? 'var(--ng-green)' : 'var(--ng-text)' }}>
                        {formatDate(p.date)}
                        {isGoal && <span style={{ marginLeft: 8, color: 'var(--ng-green)', fontWeight: 600 }}>🎯 GOAL</span>}
                      </div>
                    </div>

                    {/* Weights */}
                    <div style={{ textAlign: 'right' }}>
                      <div className="font-orbitron" style={{
                        fontSize: 12,
                        color: hasActual
                          ? (p.actual! <= p.projected ? 'var(--ng-green)' : 'var(--ng-amber)')
                          : 'var(--ng-muted)',
                        fontWeight: 600,
                      }}>
                        {hasActual ? p.actual!.toFixed(1) : p.projected.toFixed(1)} lbs
                      </div>
                      {hasActual && (
                        <div className="font-mono" style={{ fontSize: 9, color: 'var(--ng-dimmer)' }}>
                          target: {p.projected.toFixed(1)}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Target date */}
          <div style={{
            padding: 16,
            background: 'rgba(48,209,88,0.06)',
            border: '1px solid rgba(48,209,88,0.2)',
            borderRadius: 14,
            textAlign: 'center',
          }}>
            <div className="font-orbitron" style={{ fontSize: 8, color: 'var(--ng-green)', letterSpacing: '2px', marginBottom: 6 }}>
              TARGET DATE
            </div>
            <div className="font-orbitron" style={{ fontSize: 18, color: 'var(--ng-text)', fontWeight: 700 }}>
              {formatDateLong(goal.targetDate)}
            </div>
            <div className="font-mono" style={{ fontSize: 11, color: 'var(--ng-muted)', marginTop: 4 }}>
              {daysRemaining} days remaining
            </div>
          </div>
        </>
      )}

      {view === 'log' && (
        <>
          {/* Log new weight */}
          <div style={{
            padding: 16,
            background: 'var(--ng-surface)',
            border: '1px solid var(--ng-cyan)',
            borderRadius: 14,
            marginBottom: 20,
          }}>
            <div className="font-orbitron" style={{ fontSize: 8, color: 'var(--ng-cyan)', letterSpacing: '2px', marginBottom: 12 }}>
              LOG TODAY'S WEIGHT
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <input
                type="number"
                step="0.1"
                className="ng-input"
                value={newWeight}
                onChange={e => setNewWeight(e.target.value)}
                placeholder="e.g. 158.5"
                style={{ flex: 1, fontSize: 16, textAlign: 'center' }}
              />
              <button
                onClick={handleLogWeight}
                disabled={!newWeight}
                style={{
                  padding: '12px 20px',
                  fontSize: 12,
                  fontWeight: 600,
                  background: newWeight ? 'var(--ng-green)' : 'var(--ng-border)',
                  color: newWeight ? '#000' : 'var(--ng-muted)',
                  border: 'none',
                  borderRadius: 10,
                  cursor: newWeight ? 'pointer' : 'default',
                }}
              >
                LOG
              </button>
            </div>
          </div>

          {/* Weight history */}
          <div style={{
            padding: 16,
            background: 'var(--ng-surface)',
            border: '1px solid var(--ng-border)',
            borderRadius: 14,
          }}>
            <div className="font-orbitron" style={{ fontSize: 8, color: 'var(--ng-amber)', letterSpacing: '3px', marginBottom: 16 }}>
              WEIGHT HISTORY
            </div>

            {goal.entries.length === 0 ? (
              <div className="font-mono" style={{ fontSize: 11, color: 'var(--ng-dimmer)', textAlign: 'center', padding: '20px 0' }}>
                No entries yet. Log your first weigh-in above.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {[...goal.entries].reverse().map((entry, i, arr) => {
                  const prev = arr[i + 1];
                  const diff = prev ? entry.weight - prev.weight : 0;
                  const isToday = entry.date === today;

                  return (
                    <div
                      key={entry.date}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '10px 12px',
                        background: isToday ? 'rgba(0,212,255,0.08)' : 'var(--ng-bg)',
                        border: `1px solid ${isToday ? 'var(--ng-cyan)' : 'var(--ng-border)'}`,
                        borderRadius: 10,
                      }}
                    >
                      <div>
                        <div className="font-mono" style={{ fontSize: 11, color: isToday ? 'var(--ng-cyan)' : 'var(--ng-text)' }}>
                          {formatDate(entry.date)}
                          {isToday && <span style={{ marginLeft: 6, fontSize: 9, color: 'var(--ng-cyan)' }}>TODAY</span>}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        {diff !== 0 && (
                          <span className="font-mono" style={{
                            fontSize: 10,
                            color: diff < 0 ? 'var(--ng-green)' : 'var(--ng-red)',
                          }}>
                            {diff > 0 ? '+' : ''}{diff.toFixed(1)}
                          </span>
                        )}
                        <span className="font-orbitron" style={{ fontSize: 13, color: 'var(--ng-text)', fontWeight: 600 }}>
                          {entry.weight.toFixed(1)} lbs
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
