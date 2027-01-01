'use client';
import { useState, useEffect, useMemo } from 'react';

const WEIGHT_KEY = 'grid_weight_journey_v2';

interface WeightEntry {
  date: string;
  weight: number;
  note?: string;
}

interface WeightGoal {
  // Biometrics
  age: number;
  sex: 'male' | 'female';
  heightFt: number;
  heightIn: number;
  activityLevel: 'sedentary' | 'light' | 'moderate' | 'active' | 'veryActive';

  // Goals
  startWeight: number;
  currentWeight: number;
  goalWeight: number;
  startDate: string;
  targetDate: string;
  weeklyRate: number; // lbs per week (negative for loss)
  dailyCalTarget: number;

  // History
  entries: WeightEntry[];
}

const DEFAULT_GOAL: WeightGoal = {
  age: 25,
  sex: 'female',
  heightFt: 5,
  heightIn: 6,
  activityLevel: 'moderate',
  startWeight: 0,
  currentWeight: 0,
  goalWeight: 0,
  startDate: '',
  targetDate: '',
  weeklyRate: -1.0,
  dailyCalTarget: 1500,
  entries: [],
};

const ACTIVITY_LABELS: Record<string, { label: string; mult: number; desc: string }> = {
  sedentary: { label: 'SEDENTARY', mult: 1.2, desc: 'Desk job, little exercise' },
  light: { label: 'LIGHT', mult: 1.375, desc: '1-3 days/week exercise' },
  moderate: { label: 'MODERATE', mult: 1.55, desc: '3-5 days/week exercise' },
  active: { label: 'ACTIVE', mult: 1.725, desc: '6-7 days/week exercise' },
  veryActive: { label: 'VERY ACTIVE', mult: 1.9, desc: 'Athlete/physical job' },
};

function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T12:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatDateLong(dateStr: string): string {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T12:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function daysBetween(d1: string, d2: string): number {
  if (!d1 || !d2) return 0;
  const date1 = new Date(d1 + 'T12:00:00');
  const date2 = new Date(d2 + 'T12:00:00');
  return Math.round((date2.getTime() - date1.getTime()) / (1000 * 60 * 60 * 24));
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr + 'T12:00:00');
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

// Calculate BMR using Mifflin-St Jeor
function calculateBMR(weight: number, heightFt: number, heightIn: number, age: number, sex: 'male' | 'female'): number {
  const heightCm = (heightFt * 12 + heightIn) * 2.54;
  const weightKg = weight * 0.453592;
  const bmr = 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'male' ? 5 : -161);
  return Math.round(bmr);
}

// Calculate 7-day moving average
function calculate7DayAverage(entries: WeightEntry[], asOfDate: string): number | null {
  const sevenDaysAgo = addDays(asOfDate, -6);
  const relevantEntries = entries.filter(e => e.date >= sevenDaysAgo && e.date <= asOfDate);
  if (relevantEntries.length < 3) return null; // Need at least 3 entries for meaningful average
  const sum = relevantEntries.reduce((s, e) => s + e.weight, 0);
  return Math.round((sum / relevantEntries.length) * 10) / 10;
}

type ViewMode = 'dashboard' | 'log' | 'setup' | 'insights';

export default function WeightJourney() {
  const [goal, setGoal] = useState<WeightGoal>(DEFAULT_GOAL);
  const [view, setView] = useState<ViewMode>('dashboard');
  const [newWeight, setNewWeight] = useState('');
  const [logDate, setLogDate] = useState(new Date().toISOString().split('T')[0]);
  const [expandedMilestone, setExpandedMilestone] = useState<number | null>(null);

  // Setup form state
  const [formData, setFormData] = useState<Partial<WeightGoal>>({});

  useEffect(() => {
    try {
      const saved = localStorage.getItem(WEIGHT_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        setGoal(parsed);
        if (!parsed.startWeight || parsed.startWeight === 0) {
          setView('setup');
        }
      } else {
        setView('setup');
      }
    } catch {
      setView('setup');
    }
  }, []);

  const save = (newGoal: WeightGoal) => {
    setGoal(newGoal);
    localStorage.setItem(WEIGHT_KEY, JSON.stringify(newGoal));
  };

  // Calculations
  const bmr = useMemo(() => {
    if (!goal.currentWeight || !goal.age) return 0;
    return calculateBMR(goal.currentWeight, goal.heightFt, goal.heightIn, goal.age, goal.sex);
  }, [goal.currentWeight, goal.heightFt, goal.heightIn, goal.age, goal.sex]);

  const tdee = useMemo(() => {
    if (!bmr) return 0;
    return Math.round(bmr * ACTIVITY_LABELS[goal.activityLevel].mult);
  }, [bmr, goal.activityLevel]);

  const dailyDeficit = useMemo(() => {
    // 3500 cal = 1 lb
    // Weekly rate in lbs → daily deficit
    return Math.round((Math.abs(goal.weeklyRate) * 3500) / 7);
  }, [goal.weeklyRate]);

  const recommendedCalories = useMemo(() => {
    if (!tdee) return 0;
    const isLoss = goal.weeklyRate < 0;
    return isLoss ? tdee - dailyDeficit : tdee + dailyDeficit;
  }, [tdee, dailyDeficit, goal.weeklyRate]);

  const today = new Date().toISOString().split('T')[0];

  // Progress calculations
  const hasValidGoal = goal.startWeight > 0 && goal.goalWeight > 0 && goal.startDate;
  const totalToLose = hasValidGoal ? Math.abs(goal.startWeight - goal.goalWeight) : 0;
  const lost = hasValidGoal ? Math.abs(goal.startWeight - goal.currentWeight) : 0;
  const progressPct = totalToLose > 0 ? Math.min(100, Math.round((lost / totalToLose) * 100)) : 0;
  const remaining = hasValidGoal ? Math.abs(goal.currentWeight - goal.goalWeight) : 0;
  const isLoss = goal.goalWeight < goal.startWeight;

  const daysElapsed = hasValidGoal ? daysBetween(goal.startDate, today) : 0;
  const weeksElapsed = daysElapsed / 7;

  // Actual rate of loss (based on real data)
  const actualWeeklyRate = weeksElapsed > 0 ? lost / weeksElapsed : 0;

  // Expected weight based on target rate
  const expectedWeight = hasValidGoal ? goal.startWeight + (goal.weeklyRate * weeksElapsed) : 0;
  const diff = hasValidGoal ? goal.currentWeight - expectedWeight : 0;

  // Projected completion based on ACTUAL rate
  const projectedWeeksRemaining = actualWeeklyRate > 0 ? remaining / actualWeeklyRate : 0;
  const projectedEndDate = actualWeeklyRate > 0 ? addDays(today, Math.round(projectedWeeksRemaining * 7)) : goal.targetDate;

  // 7-day average
  const sevenDayAvg = calculate7DayAverage(goal.entries, today);

  // Status
  const status = Math.abs(diff) < 1 ? 'on-track' : (isLoss ? (diff < 0 ? 'ahead' : 'behind') : (diff > 0 ? 'ahead' : 'behind'));
  const goalReached = progressPct >= 100;

  // Weekly milestones
  const milestones = useMemo(() => {
    if (!hasValidGoal) return [];
    const ms: { week: number; date: string; projected: number; actual?: number }[] = [];
    let currentDate = goal.startDate;
    let projectedWeight = goal.startWeight;
    let week = 0;

    while ((isLoss ? projectedWeight > goal.goalWeight : projectedWeight < goal.goalWeight) && week < 52) {
      const entryOnDate = goal.entries.find(e => {
        const entryDate = new Date(e.date + 'T12:00:00');
        const milestoneDate = new Date(currentDate + 'T12:00:00');
        return Math.abs(entryDate.getTime() - milestoneDate.getTime()) < 3 * 24 * 60 * 60 * 1000; // within 3 days
      });

      ms.push({
        week,
        date: currentDate,
        projected: Math.round(projectedWeight * 10) / 10,
        actual: entryOnDate?.weight,
      });

      week++;
      currentDate = addDays(currentDate, 7);
      projectedWeight += goal.weeklyRate;
    }

    // Add goal
    ms.push({
      week,
      date: goal.targetDate,
      projected: goal.goalWeight,
      actual: goal.entries.find(e => e.date === goal.targetDate)?.weight,
    });

    return ms;
  }, [goal, hasValidGoal, isLoss]);

  // Handle setup submit
  const handleSetupSubmit = () => {
    const data = formData;
    if (!data.startWeight || !data.goalWeight || !data.age) return;

    const startDate = data.startDate || today;
    const rate = data.weeklyRate || -1.0;
    const weightDiff = Math.abs((data.goalWeight || 0) - (data.startWeight || 0));
    const weeksNeeded = weightDiff / Math.abs(rate);
    const targetDate = addDays(startDate, Math.round(weeksNeeded * 7));

    const newGoal: WeightGoal = {
      age: data.age || 25,
      sex: data.sex || 'female',
      heightFt: data.heightFt || 5,
      heightIn: data.heightIn || 6,
      activityLevel: data.activityLevel || 'moderate',
      startWeight: data.startWeight || 0,
      currentWeight: data.startWeight || 0,
      goalWeight: data.goalWeight || 0,
      startDate,
      targetDate,
      weeklyRate: rate,
      dailyCalTarget: data.dailyCalTarget || recommendedCalories || 1500,
      entries: [{ date: startDate, weight: data.startWeight || 0 }],
    };

    save(newGoal);
    setView('dashboard');
  };

  // Handle weight log
  const handleLogWeight = () => {
    const weight = parseFloat(newWeight);
    if (isNaN(weight) || weight <= 0) return;

    const newEntries = [...goal.entries.filter(e => e.date !== logDate), { date: logDate, weight }];
    newEntries.sort((a, b) => a.date.localeCompare(b.date));

    save({
      ...goal,
      currentWeight: logDate === today ? weight : goal.currentWeight,
      entries: newEntries,
    });
    setNewWeight('');
  };

  // Delete entry
  const deleteEntry = (date: string) => {
    const newEntries = goal.entries.filter(e => e.date !== date);
    const latestEntry = newEntries[newEntries.length - 1];
    save({
      ...goal,
      currentWeight: latestEntry?.weight || goal.startWeight,
      entries: newEntries,
    });
  };

  // Open setup with current values
  const openSetup = () => {
    setFormData({ ...goal });
    setView('setup');
  };

  // SETUP VIEW
  if (view === 'setup') {
    const setupBmr = formData.startWeight && formData.age
      ? calculateBMR(
          formData.startWeight,
          formData.heightFt || 5,
          formData.heightIn || 6,
          formData.age,
          formData.sex || 'female'
        )
      : 0;
    const setupTdee = setupBmr ? Math.round(setupBmr * ACTIVITY_LABELS[formData.activityLevel || 'moderate'].mult) : 0;
    const setupDeficit = Math.round((Math.abs(formData.weeklyRate || -1) * 3500) / 7);
    const setupCalories = setupTdee ? setupTdee - setupDeficit : 0;
    const isAggressiveRate = Math.abs(formData.weeklyRate || -1) > 2;

    return (
      <div>
        <div className="font-orbitron" style={{ fontSize: 10, color: 'var(--ng-cyan)', letterSpacing: '3px', marginBottom: 20 }}>
          {goal.startWeight ? 'EDIT JOURNEY' : 'CONFIGURE YOUR JOURNEY'}
        </div>

        {/* BIOMETRICS */}
        <div style={{ marginBottom: 24, padding: 16, background: 'var(--ng-surface)', border: '1px solid var(--ng-border)', borderRadius: 14 }}>
          <div className="font-orbitron" style={{ fontSize: 8, color: 'var(--ng-amber)', letterSpacing: '2px', marginBottom: 14 }}>
            BIOMETRICS
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
            <div>
              <label className="font-mono" style={{ fontSize: 9, color: 'var(--ng-muted)', display: 'block', marginBottom: 4 }}>AGE</label>
              <input
                type="number"
                className="ng-input"
                value={formData.age || ''}
                onChange={e => setFormData({ ...formData, age: parseInt(e.target.value) || 0 })}
                placeholder="25"
                style={{ width: '100%' }}
              />
            </div>
            <div>
              <label className="font-mono" style={{ fontSize: 9, color: 'var(--ng-muted)', display: 'block', marginBottom: 4 }}>SEX</label>
              <div style={{ display: 'flex', gap: 6 }}>
                {(['female', 'male'] as const).map(s => (
                  <button
                    key={s}
                    onClick={() => setFormData({ ...formData, sex: s })}
                    style={{
                      flex: 1, padding: '8px', fontSize: 10, fontWeight: 600,
                      border: `1px solid ${formData.sex === s ? 'var(--ng-cyan)' : 'var(--ng-border)'}`,
                      background: formData.sex === s ? 'rgba(0,212,255,0.12)' : 'transparent',
                      color: formData.sex === s ? 'var(--ng-cyan)' : 'var(--ng-muted)',
                      borderRadius: 6, cursor: 'pointer',
                    }}
                  >
                    {s.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 12 }}>
            <div>
              <label className="font-mono" style={{ fontSize: 9, color: 'var(--ng-muted)', display: 'block', marginBottom: 4 }}>HEIGHT (FT)</label>
              <input
                type="number"
                className="ng-input"
                value={formData.heightFt || ''}
                onChange={e => setFormData({ ...formData, heightFt: parseInt(e.target.value) || 0 })}
                placeholder="5"
                style={{ width: '100%' }}
              />
            </div>
            <div>
              <label className="font-mono" style={{ fontSize: 9, color: 'var(--ng-muted)', display: 'block', marginBottom: 4 }}>HEIGHT (IN)</label>
              <input
                type="number"
                className="ng-input"
                value={formData.heightIn || ''}
                onChange={e => setFormData({ ...formData, heightIn: parseInt(e.target.value) || 0 })}
                placeholder="6"
                style={{ width: '100%' }}
              />
            </div>
            <div>
              <label className="font-mono" style={{ fontSize: 9, color: 'var(--ng-muted)', display: 'block', marginBottom: 4 }}>CURRENT (LBS)</label>
              <input
                type="number"
                className="ng-input"
                value={formData.startWeight || ''}
                onChange={e => setFormData({ ...formData, startWeight: parseFloat(e.target.value) || 0 })}
                placeholder="165"
                style={{ width: '100%' }}
              />
            </div>
          </div>

          <div>
            <label className="font-mono" style={{ fontSize: 9, color: 'var(--ng-muted)', display: 'block', marginBottom: 6 }}>ACTIVITY LEVEL</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {Object.entries(ACTIVITY_LABELS).map(([key, val]) => (
                <button
                  key={key}
                  onClick={() => setFormData({ ...formData, activityLevel: key as any })}
                  style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: '10px 12px', fontSize: 10,
                    border: `1px solid ${formData.activityLevel === key ? 'var(--ng-cyan)' : 'var(--ng-border)'}`,
                    background: formData.activityLevel === key ? 'rgba(0,212,255,0.08)' : 'transparent',
                    color: formData.activityLevel === key ? 'var(--ng-cyan)' : 'var(--ng-muted)',
                    borderRadius: 8, cursor: 'pointer', textAlign: 'left',
                  }}
                >
                  <span className="font-orbitron">{val.label}</span>
                  <span className="font-mono" style={{ fontSize: 9, color: 'var(--ng-dimmer)' }}>{val.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* BMR/TDEE Preview */}
          {setupBmr > 0 && (
            <div style={{ marginTop: 14, padding: 12, background: 'var(--ng-bg)', borderRadius: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-around', textAlign: 'center' }}>
                <div>
                  <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)' }}>BMR</div>
                  <div className="font-orbitron" style={{ fontSize: 16, color: 'var(--ng-text)' }}>{setupBmr}</div>
                </div>
                <div>
                  <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)' }}>TDEE</div>
                  <div className="font-orbitron" style={{ fontSize: 16, color: 'var(--ng-cyan)' }}>{setupTdee}</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* WEIGHT GOAL */}
        <div style={{ marginBottom: 24, padding: 16, background: 'var(--ng-surface)', border: '1px solid var(--ng-border)', borderRadius: 14 }}>
          <div className="font-orbitron" style={{ fontSize: 8, color: 'var(--ng-green)', letterSpacing: '2px', marginBottom: 14 }}>
            WEIGHT GOAL
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
            <div>
              <label className="font-mono" style={{ fontSize: 9, color: 'var(--ng-muted)', display: 'block', marginBottom: 4 }}>GOAL WEIGHT (LBS)</label>
              <input
                type="number"
                className="ng-input"
                value={formData.goalWeight || ''}
                onChange={e => setFormData({ ...formData, goalWeight: parseFloat(e.target.value) || 0 })}
                placeholder="145"
                style={{ width: '100%' }}
              />
            </div>
            <div>
              <label className="font-mono" style={{ fontSize: 9, color: 'var(--ng-muted)', display: 'block', marginBottom: 4 }}>START DATE</label>
              <input
                type="date"
                className="ng-input"
                value={formData.startDate || today}
                onChange={e => setFormData({ ...formData, startDate: e.target.value })}
                style={{ width: '100%' }}
              />
            </div>
          </div>

          <div>
            <label className="font-mono" style={{ fontSize: 9, color: 'var(--ng-muted)', display: 'block', marginBottom: 6 }}>
              WEEKLY RATE (LBS/WEEK)
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <input
                type="range"
                min="-3"
                max="-0.5"
                step="0.25"
                value={formData.weeklyRate || -1}
                onChange={e => setFormData({ ...formData, weeklyRate: parseFloat(e.target.value) })}
                style={{ flex: 1, accentColor: isAggressiveRate ? '#FF453A' : 'var(--ng-cyan)' }}
              />
              <div className="font-orbitron" style={{
                fontSize: 14,
                color: isAggressiveRate ? 'var(--ng-red)' : 'var(--ng-cyan)',
                minWidth: 60,
                textAlign: 'right',
              }}>
                {formData.weeklyRate || -1} lb
              </div>
            </div>
            {isAggressiveRate && (
              <div className="font-mono" style={{ fontSize: 9, color: 'var(--ng-red)', marginTop: 6 }}>
                ⚠️ Aggressive rate. May cause muscle loss. Consider 1-1.5 lbs/week for sustainability.
              </div>
            )}
          </div>

          {/* Calorie calculation */}
          {setupCalories > 0 && formData.goalWeight && formData.startWeight && (
            <div style={{ marginTop: 16, padding: 14, background: 'linear-gradient(135deg, rgba(0,212,255,0.08), rgba(48,209,88,0.05))', border: '1px solid rgba(0,212,255,0.2)', borderRadius: 12 }}>
              <div className="font-orbitron" style={{ fontSize: 8, color: 'var(--ng-cyan)', letterSpacing: '2px', marginBottom: 10 }}>
                YOUR PLAN
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 12 }}>
                <div style={{ textAlign: 'center' }}>
                  <div className="font-orbitron" style={{ fontSize: 20, color: 'var(--ng-green)' }}>{setupCalories}</div>
                  <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)' }}>DAILY CAL</div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div className="font-orbitron" style={{ fontSize: 20, color: 'var(--ng-amber)' }}>{setupDeficit}</div>
                  <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)' }}>DEFICIT</div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div className="font-orbitron" style={{ fontSize: 20, color: 'var(--ng-text)' }}>
                    {Math.ceil(Math.abs(formData.goalWeight - formData.startWeight) / Math.abs(formData.weeklyRate || 1))}
                  </div>
                  <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)' }}>WEEKS</div>
                </div>
              </div>

              <div className="font-mono" style={{ fontSize: 10, color: 'var(--ng-muted)', textAlign: 'center' }}>
                TDEE ({setupTdee}) - Deficit ({setupDeficit}) = <strong style={{ color: 'var(--ng-green)' }}>{setupCalories} cal/day</strong>
              </div>
            </div>
          )}
        </div>

        {/* CUSTOM CALORIE TARGET */}
        <div style={{ marginBottom: 24, padding: 16, background: 'var(--ng-surface)', border: '1px solid var(--ng-border)', borderRadius: 14 }}>
          <div className="font-orbitron" style={{ fontSize: 8, color: '#BF5AF2', letterSpacing: '2px', marginBottom: 10 }}>
            OVERRIDE DAILY CALORIES (OPTIONAL)
          </div>
          <div className="font-mono" style={{ fontSize: 9, color: 'var(--ng-muted)', marginBottom: 10 }}>
            Calculated: {setupCalories} cal/day. Override if you have a specific target.
          </div>
          <input
            type="number"
            className="ng-input"
            value={formData.dailyCalTarget || ''}
            onChange={e => setFormData({ ...formData, dailyCalTarget: parseInt(e.target.value) || 0 })}
            placeholder={String(setupCalories || 1500)}
            style={{ width: '100%' }}
          />
        </div>

        {/* SUBMIT */}
        <div style={{ display: 'flex', gap: 10 }}>
          {goal.startWeight > 0 && (
            <button
              onClick={() => setView('dashboard')}
              style={{
                flex: 1, padding: '14px', fontSize: 11, fontWeight: 600,
                background: 'transparent', color: 'var(--ng-muted)',
                border: '1px solid var(--ng-border)', borderRadius: 10, cursor: 'pointer',
              }}
            >
              CANCEL
            </button>
          )}
          <button
            onClick={handleSetupSubmit}
            disabled={!formData.startWeight || !formData.goalWeight || !formData.age}
            style={{
              flex: 1, padding: '14px', fontSize: 11, fontWeight: 600,
              background: 'var(--ng-green)', color: '#000',
              border: 'none', borderRadius: 10, cursor: 'pointer',
              opacity: (!formData.startWeight || !formData.goalWeight || !formData.age) ? 0.5 : 1,
            }}
          >
            {goal.startWeight ? 'UPDATE JOURNEY' : 'START JOURNEY'}
          </button>
        </div>
      </div>
    );
  }

  // MAIN DASHBOARD
  return (
    <div>
      {/* View Toggle */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 16 }}>
        {[
          { id: 'dashboard', label: '📊 DASHBOARD' },
          { id: 'log', label: '📝 LOG' },
          { id: 'insights', label: '💡 INSIGHTS' },
        ].map(v => (
          <button
            key={v.id}
            onClick={() => setView(v.id as ViewMode)}
            className="font-orbitron"
            style={{
              flex: 1, padding: '10px', fontSize: 9, letterSpacing: '1px',
              border: `1px solid ${view === v.id ? 'var(--ng-cyan)' : 'var(--ng-border)'}`,
              color: view === v.id ? 'var(--ng-cyan)' : 'var(--ng-muted)',
              background: view === v.id ? 'rgba(0,212,255,0.08)' : 'transparent',
              borderRadius: 8, cursor: 'pointer',
            }}
          >
            {v.label}
          </button>
        ))}
        <button
          onClick={openSetup}
          style={{
            padding: '10px 12px', fontSize: 12,
            border: '1px solid var(--ng-border)', color: 'var(--ng-muted)',
            background: 'transparent', borderRadius: 8, cursor: 'pointer',
          }}
        >
          ⚙️
        </button>
      </div>

      {view === 'dashboard' && (
        <>
          {/* Hero Stats */}
          <div style={{
            padding: 20,
            background: 'linear-gradient(135deg, rgba(0,212,255,0.08), rgba(48,209,88,0.05))',
            border: '1px solid rgba(0,212,255,0.2)',
            borderRadius: 16,
            marginBottom: 16,
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
              <div>
                <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)', marginBottom: 2 }}>CURRENT</div>
                <div className="font-orbitron" style={{ fontSize: 32, color: 'var(--ng-text)', fontWeight: 900 }}>
                  {goal.currentWeight.toFixed(1)}
                  <span style={{ fontSize: 14, color: 'var(--ng-muted)', marginLeft: 4 }}>lbs</span>
                </div>
                {sevenDayAvg && (
                  <div className="font-mono" style={{ fontSize: 9, color: 'var(--ng-cyan)' }}>
                    7-day avg: {sevenDayAvg} lbs
                  </div>
                )}
              </div>
              <div style={{ textAlign: 'right' }}>
                <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)', marginBottom: 2 }}>GOAL</div>
                <div className="font-orbitron" style={{ fontSize: 20, color: 'var(--ng-green)', fontWeight: 700 }}>
                  {goal.goalWeight} lbs
                </div>
                <div className="font-mono" style={{ fontSize: 9, color: 'var(--ng-muted)' }}>
                  {remaining.toFixed(1)} to go
                </div>
              </div>
            </div>

            {/* Progress bar */}
            <div style={{ marginBottom: 12 }}>
              <div style={{ height: 10, background: 'var(--ng-border)', borderRadius: 5, overflow: 'hidden' }}>
                <div style={{
                  height: '100%',
                  width: `${progressPct}%`,
                  background: progressPct >= 100 ? 'var(--ng-green)' : 'linear-gradient(90deg, var(--ng-cyan), var(--ng-green))',
                  borderRadius: 5,
                  transition: 'width 0.5s ease',
                }} />
              </div>
              <div className="flex justify-between mt-2">
                <span className="font-mono" style={{ fontSize: 9, color: 'var(--ng-muted)' }}>{goal.startWeight} lbs</span>
                <span className="font-orbitron" style={{ fontSize: 11, color: progressPct >= 100 ? 'var(--ng-green)' : 'var(--ng-cyan)', fontWeight: 700 }}>
                  {progressPct}% · {isLoss ? '-' : '+'}{lost.toFixed(1)} lbs
                </span>
                <span className="font-mono" style={{ fontSize: 9, color: 'var(--ng-green)' }}>{goal.goalWeight} lbs</span>
              </div>
            </div>

            {/* Stats Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
              {[
                { label: 'DAILY CAL', value: goal.dailyCalTarget || recommendedCalories, color: 'var(--ng-green)' },
                { label: 'DEFICIT', value: dailyDeficit, color: 'var(--ng-amber)' },
                { label: 'ACTUAL/WK', value: `${actualWeeklyRate.toFixed(1)}`, color: actualWeeklyRate >= Math.abs(goal.weeklyRate) ? 'var(--ng-green)' : 'var(--ng-red)' },
                { label: 'TARGET/WK', value: `${Math.abs(goal.weeklyRate)}`, color: 'var(--ng-cyan)' },
              ].map(stat => (
                <div key={stat.label} style={{ textAlign: 'center', padding: '8px 4px', background: 'var(--ng-bg)', borderRadius: 8 }}>
                  <div className="font-orbitron" style={{ fontSize: 14, color: stat.color, fontWeight: 700 }}>{stat.value}</div>
                  <div className="font-mono" style={{ fontSize: 7, color: 'var(--ng-muted)' }}>{stat.label}</div>
                </div>
              ))}
            </div>

            {/* Status */}
            {!goalReached && (
              <div style={{
                marginTop: 12, padding: '8px 12px',
                background: status === 'on-track' ? 'rgba(48,209,88,0.1)' : status === 'ahead' ? 'rgba(0,212,255,0.1)' : 'rgba(255,71,87,0.1)',
                border: `1px solid ${status === 'on-track' ? 'rgba(48,209,88,0.3)' : status === 'ahead' ? 'rgba(0,212,255,0.3)' : 'rgba(255,71,87,0.3)'}`,
                borderRadius: 8, textAlign: 'center',
              }}>
                <span className="font-orbitron" style={{ fontSize: 10, color: status === 'on-track' ? 'var(--ng-green)' : status === 'ahead' ? 'var(--ng-cyan)' : 'var(--ng-red)', letterSpacing: '1px' }}>
                  {status === 'on-track' ? '✓ ON TRACK' : status === 'ahead' ? '🚀 AHEAD' : '⚡ BEHIND'}
                </span>
                <span className="font-mono" style={{ fontSize: 9, color: 'var(--ng-muted)', marginLeft: 8 }}>
                  Expected: {expectedWeight.toFixed(1)} lbs · Projected finish: {formatDate(projectedEndDate)}
                </span>
              </div>
            )}
          </div>

          {/* TDEE Breakdown */}
          <div style={{ padding: 16, background: 'var(--ng-surface)', border: '1px solid var(--ng-border)', borderRadius: 14, marginBottom: 16 }}>
            <div className="font-orbitron" style={{ fontSize: 8, color: '#BF5AF2', letterSpacing: '2px', marginBottom: 12 }}>
              CALORIE MATH
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, flexWrap: 'wrap' }}>
              <div style={{ textAlign: 'center', padding: '8px 12px', background: 'var(--ng-bg)', borderRadius: 8 }}>
                <div className="font-orbitron" style={{ fontSize: 14, color: 'var(--ng-text)' }}>{bmr}</div>
                <div className="font-mono" style={{ fontSize: 7, color: 'var(--ng-muted)' }}>BMR</div>
              </div>
              <span style={{ color: 'var(--ng-muted)' }}>×</span>
              <div style={{ textAlign: 'center', padding: '8px 12px', background: 'var(--ng-bg)', borderRadius: 8 }}>
                <div className="font-orbitron" style={{ fontSize: 14, color: 'var(--ng-text)' }}>{ACTIVITY_LABELS[goal.activityLevel].mult}</div>
                <div className="font-mono" style={{ fontSize: 7, color: 'var(--ng-muted)' }}>ACTIVITY</div>
              </div>
              <span style={{ color: 'var(--ng-muted)' }}>=</span>
              <div style={{ textAlign: 'center', padding: '8px 12px', background: 'var(--ng-bg)', borderRadius: 8 }}>
                <div className="font-orbitron" style={{ fontSize: 14, color: 'var(--ng-cyan)' }}>{tdee}</div>
                <div className="font-mono" style={{ fontSize: 7, color: 'var(--ng-muted)' }}>TDEE</div>
              </div>
              <span style={{ color: 'var(--ng-muted)' }}>−</span>
              <div style={{ textAlign: 'center', padding: '8px 12px', background: 'var(--ng-bg)', borderRadius: 8 }}>
                <div className="font-orbitron" style={{ fontSize: 14, color: 'var(--ng-amber)' }}>{dailyDeficit}</div>
                <div className="font-mono" style={{ fontSize: 7, color: 'var(--ng-muted)' }}>DEFICIT</div>
              </div>
              <span style={{ color: 'var(--ng-muted)' }}>=</span>
              <div style={{ textAlign: 'center', padding: '8px 12px', background: 'rgba(48,209,88,0.1)', border: '1px solid rgba(48,209,88,0.3)', borderRadius: 8 }}>
                <div className="font-orbitron" style={{ fontSize: 14, color: 'var(--ng-green)' }}>{goal.dailyCalTarget || recommendedCalories}</div>
                <div className="font-mono" style={{ fontSize: 7, color: 'var(--ng-muted)' }}>EAT</div>
              </div>
            </div>
          </div>

          {/* Timeline */}
          <div style={{ padding: 16, background: 'var(--ng-surface)', border: '1px solid var(--ng-border)', borderRadius: 14 }}>
            <div className="font-orbitron" style={{ fontSize: 8, color: 'var(--ng-amber)', letterSpacing: '2px', marginBottom: 12 }}>
              MILESTONES
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {milestones.slice(0, 8).map((m, i) => {
                const isPast = m.date <= today;
                const isGoalMilestone = i === milestones.length - 1;
                const isExpanded = expandedMilestone === i;

                return (
                  <button
                    key={i}
                    onClick={() => setExpandedMilestone(isExpanded ? null : i)}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '10px 12px', textAlign: 'left',
                      background: isGoalMilestone ? 'rgba(48,209,88,0.08)' : isPast ? 'var(--ng-bg)' : 'transparent',
                      border: `1px solid ${isGoalMilestone ? 'var(--ng-green)' : 'var(--ng-border)'}`,
                      borderRadius: 10, opacity: isPast ? 1 : 0.5, cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{
                        width: 8, height: 8, borderRadius: '50%',
                        background: isGoalMilestone ? 'var(--ng-green)' : m.actual ? 'var(--ng-cyan)' : 'var(--ng-border)',
                      }} />
                      <div>
                        <div className="font-mono" style={{ fontSize: 10, color: isGoalMilestone ? 'var(--ng-green)' : 'var(--ng-text)' }}>
                          {formatDate(m.date)} {isGoalMilestone && '🎯'}
                        </div>
                        <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-dimmer)' }}>Week {m.week}</div>
                      </div>
                    </div>
                    <div className="font-orbitron" style={{ fontSize: 11, color: m.actual ? (m.actual <= m.projected ? 'var(--ng-green)' : 'var(--ng-amber)') : 'var(--ng-muted)' }}>
                      {m.actual ? `${m.actual} lbs` : `${m.projected} lbs`}
                    </div>
                  </button>
                );
              })}
              {milestones.length > 8 && (
                <div className="font-mono" style={{ fontSize: 9, color: 'var(--ng-dimmer)', textAlign: 'center', padding: 8 }}>
                  + {milestones.length - 8} more weeks
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {view === 'log' && (
        <>
          {/* Log Weight */}
          <div style={{ padding: 16, background: 'var(--ng-surface)', border: '1px solid var(--ng-cyan)', borderRadius: 14, marginBottom: 16 }}>
            <div className="font-orbitron" style={{ fontSize: 8, color: 'var(--ng-cyan)', letterSpacing: '2px', marginBottom: 12 }}>
              LOG WEIGHT
            </div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
              <input
                type="date"
                className="ng-input"
                value={logDate}
                onChange={e => setLogDate(e.target.value)}
                max={today}
                style={{ flex: 1 }}
              />
              <input
                type="number"
                step="0.1"
                className="ng-input"
                value={newWeight}
                onChange={e => setNewWeight(e.target.value)}
                placeholder="Weight in lbs"
                style={{ flex: 1, textAlign: 'center' }}
              />
              <button
                onClick={handleLogWeight}
                disabled={!newWeight}
                style={{
                  padding: '10px 16px', fontSize: 11, fontWeight: 600,
                  background: newWeight ? 'var(--ng-green)' : 'var(--ng-border)',
                  color: newWeight ? '#000' : 'var(--ng-muted)',
                  border: 'none', borderRadius: 8, cursor: newWeight ? 'pointer' : 'default',
                }}
              >
                LOG
              </button>
            </div>
          </div>

          {/* History */}
          <div style={{ padding: 16, background: 'var(--ng-surface)', border: '1px solid var(--ng-border)', borderRadius: 14 }}>
            <div className="font-orbitron" style={{ fontSize: 8, color: 'var(--ng-amber)', letterSpacing: '2px', marginBottom: 12 }}>
              HISTORY ({goal.entries.length} entries)
            </div>
            {goal.entries.length === 0 ? (
              <div className="font-mono" style={{ fontSize: 10, color: 'var(--ng-dimmer)', textAlign: 'center', padding: 20 }}>
                No entries yet. Log your first weigh-in above.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {[...goal.entries].reverse().slice(0, 20).map((entry, i, arr) => {
                  const prev = arr[i + 1];
                  const diff = prev ? entry.weight - prev.weight : 0;
                  const isToday = entry.date === today;

                  return (
                    <div
                      key={entry.date}
                      style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        padding: '10px 12px',
                        background: isToday ? 'rgba(0,212,255,0.08)' : 'var(--ng-bg)',
                        border: `1px solid ${isToday ? 'var(--ng-cyan)' : 'var(--ng-border)'}`,
                        borderRadius: 10,
                      }}
                    >
                      <div className="font-mono" style={{ fontSize: 10, color: isToday ? 'var(--ng-cyan)' : 'var(--ng-text)' }}>
                        {formatDate(entry.date)} {isToday && <span style={{ fontSize: 8 }}>TODAY</span>}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        {diff !== 0 && (
                          <span className="font-mono" style={{ fontSize: 9, color: diff < 0 ? 'var(--ng-green)' : 'var(--ng-red)' }}>
                            {diff > 0 ? '+' : ''}{diff.toFixed(1)}
                          </span>
                        )}
                        <span className="font-orbitron" style={{ fontSize: 12, color: 'var(--ng-text)' }}>{entry.weight} lbs</span>
                        <button
                          onClick={() => deleteEntry(entry.date)}
                          style={{ background: 'none', border: 'none', color: 'var(--ng-dimmer)', cursor: 'pointer', fontSize: 12 }}
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {view === 'insights' && (
        <>
          {/* Weekly Stats */}
          <div style={{ padding: 16, background: 'var(--ng-surface)', border: '1px solid var(--ng-border)', borderRadius: 14, marginBottom: 16 }}>
            <div className="font-orbitron" style={{ fontSize: 8, color: 'var(--ng-purple)', letterSpacing: '2px', marginBottom: 12 }}>
              PROGRESS STATS
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
              <div style={{ padding: 12, background: 'var(--ng-bg)', borderRadius: 10, textAlign: 'center' }}>
                <div className="font-orbitron" style={{ fontSize: 22, color: 'var(--ng-green)' }}>{daysElapsed}</div>
                <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)' }}>DAYS IN</div>
              </div>
              <div style={{ padding: 12, background: 'var(--ng-bg)', borderRadius: 10, textAlign: 'center' }}>
                <div className="font-orbitron" style={{ fontSize: 22, color: 'var(--ng-cyan)' }}>{goal.entries.length}</div>
                <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)' }}>WEIGH-INS</div>
              </div>
              <div style={{ padding: 12, background: 'var(--ng-bg)', borderRadius: 10, textAlign: 'center' }}>
                <div className="font-orbitron" style={{ fontSize: 22, color: 'var(--ng-amber)' }}>{actualWeeklyRate.toFixed(2)}</div>
                <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)' }}>AVG LBS/WEEK</div>
              </div>
              <div style={{ padding: 12, background: 'var(--ng-bg)', borderRadius: 10, textAlign: 'center' }}>
                <div className="font-orbitron" style={{ fontSize: 22, color: 'var(--ng-text)' }}>{Math.round(projectedWeeksRemaining)}</div>
                <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)' }}>WEEKS TO GO</div>
              </div>
            </div>
          </div>

          {/* Calorie Guide */}
          <div style={{ padding: 16, background: 'var(--ng-surface)', border: '1px solid var(--ng-border)', borderRadius: 14, marginBottom: 16 }}>
            <div className="font-orbitron" style={{ fontSize: 8, color: 'var(--ng-green)', letterSpacing: '2px', marginBottom: 12 }}>
              CALORIE GUIDE
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                { label: 'To maintain weight', cal: tdee, color: 'var(--ng-text)' },
                { label: 'Your current target', cal: goal.dailyCalTarget || recommendedCalories, color: 'var(--ng-green)', highlight: true },
                { label: 'Lose 1 lb/week', cal: tdee - 500, color: 'var(--ng-cyan)' },
                { label: 'Lose 1.5 lb/week', cal: tdee - 750, color: 'var(--ng-amber)' },
                { label: 'Lose 2 lb/week', cal: tdee - 1000, color: 'var(--ng-red)' },
              ].map(row => (
                <div
                  key={row.label}
                  style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: '10px 12px',
                    background: row.highlight ? 'rgba(48,209,88,0.08)' : 'var(--ng-bg)',
                    border: row.highlight ? '1px solid rgba(48,209,88,0.3)' : '1px solid transparent',
                    borderRadius: 8,
                  }}
                >
                  <span className="font-mono" style={{ fontSize: 10, color: 'var(--ng-muted)' }}>{row.label}</span>
                  <span className="font-orbitron" style={{ fontSize: 12, color: row.color }}>{row.cal} cal</span>
                </div>
              ))}
            </div>
          </div>

          {/* Protein Guide */}
          <div style={{ padding: 16, background: 'var(--ng-surface)', border: '1px solid var(--ng-border)', borderRadius: 14 }}>
            <div className="font-orbitron" style={{ fontSize: 8, color: '#FF6B9D', letterSpacing: '2px', marginBottom: 12 }}>
              PROTEIN TARGET
            </div>
            <div className="font-mono" style={{ fontSize: 10, color: 'var(--ng-muted)', marginBottom: 10 }}>
              To preserve muscle while losing fat, aim for:
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
              <div style={{ padding: 12, background: 'var(--ng-bg)', borderRadius: 10, textAlign: 'center' }}>
                <div className="font-orbitron" style={{ fontSize: 20, color: 'var(--ng-text)' }}>{Math.round(goal.currentWeight * 0.8)}-{Math.round(goal.currentWeight * 1)}</div>
                <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)' }}>GRAMS/DAY (0.8-1g/lb)</div>
              </div>
              <div style={{ padding: 12, background: 'var(--ng-bg)', borderRadius: 10, textAlign: 'center' }}>
                <div className="font-orbitron" style={{ fontSize: 20, color: 'var(--ng-cyan)' }}>{Math.round(goal.currentWeight * 1.2)}</div>
                <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)' }}>AGGRESSIVE (1.2g/lb)</div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Goal Reached */}
      {goalReached && view === 'dashboard' && (
        <div style={{
          marginTop: 16, padding: 20,
          background: 'linear-gradient(135deg, rgba(48,209,88,0.12), rgba(255,184,0,0.08))',
          border: '1px solid rgba(48,209,88,0.3)',
          borderRadius: 16,
        }}>
          <div style={{ textAlign: 'center', marginBottom: 16 }}>
            <div style={{ fontSize: 40, marginBottom: 8 }}>🏆</div>
            <div className="font-orbitron" style={{ fontSize: 14, color: 'var(--ng-green)', letterSpacing: '2px' }}>GOAL ACHIEVED</div>
          </div>
          <button
            onClick={openSetup}
            style={{
              width: '100%', padding: '14px', fontSize: 12, fontWeight: 600,
              background: 'var(--ng-green)', color: '#000',
              border: 'none', borderRadius: 10, cursor: 'pointer',
            }}
          >
            SET NEW GOAL
          </button>
        </div>
      )}
    </div>
  );
}
