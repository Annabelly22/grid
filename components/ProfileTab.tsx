'use client';
import { useState, useEffect, useMemo } from 'react';
import { getHomeTimezone, setHomeTimezone, getSupportedTimezones, getNowTimeParts, getTodayStr } from '../lib/time';
import { UserProfile, Habit, Achievement, Mission, getLevel, CATEGORY_COLORS, CATEGORY_ICONS } from '../lib/gameStore';
import { requestNotificationPermission, getNotificationStatus, scheduleGridNotifications } from '../lib/notifications';
import { Storage } from '../lib/storage';
import { useGridContext } from '../contexts/GridContext';

const DIFFICULTY_CONFIG = {
  EASY:    { color: 'var(--ng-green)',  bg: 'rgba(0,255,65,0.08)'   },
  MEDIUM:  { color: 'var(--ng-cyan)',   bg: 'rgba(0,212,255,0.08)'  },
  HARD:    { color: 'var(--ng-amber)',  bg: 'rgba(255,184,0,0.08)'  },
  EXTREME: { color: 'var(--ng-red)',    bg: 'rgba(255,71,87,0.08)'  },
};

interface MissionProgress { current: number; max: number; label: string; }

function getMissionProgress(mission: Mission, profile: UserProfile, habits: Habit[]): MissionProgress | null {
  if (mission.completed) return null;
  const bestStreak = habits.length > 0 ? Math.max(...habits.map(h => h.streak)) : 0;
  switch (mission.id) {
    case 'm1': return profile.totalHabitsCompleted === 0 ? { current: 0, max: 1, label: '0/1 completions' } : null;
    case 'm2': return { current: Math.min(bestStreak, 7), max: 7, label: `${bestStreak}/7 days` };
    case 'm3': { const done = habits.filter(h => h.completedToday).length; return { current: Math.min(done, 6), max: 6, label: `${done}/6 today` }; }
    case 'm4': { const h = habits.find(h => h.name === 'Morning sunlight walk'); const s = h?.streak || 0; return { current: Math.min(s, 14), max: 14, label: `${s}/14 days` }; }
    case 'm5': return { current: Math.min(profile.xp, 1000), max: 1000, label: `${profile.xp.toLocaleString()}/1,000 XP` };
    case 'm6': { const h = habits.find(h => h.name === 'Evening supplement stack'); const s = h?.streak || 0; return { current: Math.min(s, 21), max: 21, label: `${s}/21 days` }; }
    case 'm7': return { current: Math.min(profile.xp, 10000), max: 10000, label: `${profile.xp.toLocaleString()}/10,000 XP` };
    default: return null;
  }
}

function MissionCard({ mission, progress, onComplete }: { mission: Mission; progress: MissionProgress | null; onComplete: (id: string) => void }) {
  const cfg = DIFFICULTY_CONFIG[mission.difficulty];
  const pct = progress ? Math.round((progress.current / progress.max) * 100) : 0;
  return (
    <div className="mb-3" style={{ background: mission.completed ? 'var(--ng-bg)' : cfg.bg, border: `0.5px solid ${mission.completed ? 'var(--ng-border)' : cfg.color + '33'}`, borderLeft: `3px solid ${mission.completed ? 'var(--ng-border)' : cfg.color}`, borderRadius: 10, opacity: mission.completed ? 0.5 : 1 }}>
      <div className="p-3">
        <div className="flex items-start justify-between gap-2 mb-1">
          <div className="font-orbitron font-bold" style={{ fontSize: 11, color: mission.completed ? 'var(--ng-muted)' : 'var(--ng-text)', textDecoration: mission.completed ? 'line-through' : 'none' }}>{mission.title}</div>
          <span className="font-orbitron flex-shrink-0" style={{ fontSize: 9, color: cfg.color, background: `${cfg.color}15`, padding: '2px 6px', borderRadius: 5 }}>{mission.difficulty}</span>
        </div>
        <div className="font-mono mb-2" style={{ fontSize: 9, color: 'var(--ng-muted)', lineHeight: 1.5 }}>{mission.description}</div>
        {progress && (
          <div className="mb-2">
            <div className="flex justify-between mb-1">
              <span className="font-orbitron" style={{ fontSize: 7, color: 'var(--ng-muted)', letterSpacing: '1px' }}>PROGRESS</span>
              <span className="font-mono" style={{ fontSize: 8, color: cfg.color }}>{progress.label}</span>
            </div>
            <div style={{ height: 2, background: 'var(--ng-border)', borderRadius: 1, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${pct}%`, background: cfg.color, borderRadius: 1, transition: 'width 0.5s ease' }} />
            </div>
          </div>
        )}
        <div className="flex items-center justify-between">
          <span className="font-orbitron" style={{ fontSize: 9, color: 'var(--ng-amber)' }}>+{mission.xpReward} XP</span>
          {!mission.completed && (
            <button onClick={() => onComplete(mission.id)} className="font-orbitron" style={{ fontSize: 11, color: cfg.color, border: `1px solid ${cfg.color}`, padding: '4px 10px', background: 'transparent', cursor: 'pointer', borderRadius: 7 }}>COMPLETE ✓</button>
          )}
          {mission.completed && mission.completedAt && (
            <span className="font-mono" style={{ fontSize: 8, color: 'var(--ng-dimmer)' }}>{new Date(mission.completedAt).toLocaleDateString()}</span>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Notification Settings Component ──────────────────────────────────────────
function NotificationSettings({ habits }: { habits: Habit[] }) {
  const [status, setStatus] = useState<{ supported: boolean; permission: string }>({ supported: false, permission: 'default' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setStatus(getNotificationStatus());
  }, []);

  const handleEnable = async () => {
    setLoading(true);
    const granted = await requestNotificationPermission();
    setStatus(getNotificationStatus());
    if (granted) {
      scheduleGridNotifications(habits);
    }
    setLoading(false);
  };

  const statusColor = status.permission === 'granted' ? 'var(--ng-green)' :
                      status.permission === 'denied' ? 'var(--ng-red)' : 'var(--ng-amber)';
  const statusLabel = status.permission === 'granted' ? 'ENABLED' :
                      status.permission === 'denied' ? 'BLOCKED' :
                      !status.supported ? 'NOT SUPPORTED' : 'DISABLED';

  const notificationSlots = [
    { time: '07:30', label: 'Morning mindset quote' },
    { time: '08:00', label: 'Morning stack reminder' },
    { time: '09:00', label: 'Gym day announcement' },
    { time: '10:00', label: 'Breakfast reminder' },
    { time: '13:30', label: 'Lunch reminder' },
    { time: '14:00', label: 'Afternoon mindset quote' },
    { time: '16:00', label: 'Gym check-in' },
    { time: '18:00', label: 'Habit streak warning' },
    { time: '18:30', label: 'Dinner reminder' },
    { time: '19:00', label: 'Evening mindset quote' },
    { time: '20:00', label: 'Fasting window start' },
    { time: '21:00', label: 'Evening stack reminder' },
    { time: '21:30', label: 'Final habit check' },
  ];

  return (
    <div className="card mb-4" style={{ borderColor: 'rgba(255,184,0,0.2)' }}>
      <div className="flex items-center justify-between mb-3">
        <div className="font-orbitron" style={{ fontSize: 9, color: 'var(--ng-amber)', letterSpacing: '2px' }}>🔔 NOTIFICATIONS</div>
        <span className="font-orbitron" style={{ fontSize: 8, color: statusColor, letterSpacing: '1px', padding: '2px 8px', background: `${statusColor}15`, borderRadius: 4 }}>
          {statusLabel}
        </span>
      </div>

      <div className="font-mono mb-3" style={{ fontSize: 10, color: 'var(--ng-muted)', lineHeight: 1.6 }}>
        Get reminders for habits, meals, gym days, and motivational quotes. Notifications work best when GRID is added to your home screen.
      </div>

      {!status.supported && (
        <div className="p-3 mb-3" style={{ background: 'rgba(255,71,87,0.1)', border: '1px solid rgba(255,71,87,0.2)', borderRadius: 8 }}>
          <div className="font-mono" style={{ fontSize: 10, color: 'var(--ng-red)' }}>
            Your browser doesn't support notifications. For iPhone, add GRID to your Home Screen (requires iOS 16.4+).
          </div>
        </div>
      )}

      {status.supported && status.permission === 'denied' && (
        <div className="p-3 mb-3" style={{ background: 'rgba(255,71,87,0.1)', border: '1px solid rgba(255,71,87,0.2)', borderRadius: 8 }}>
          <div className="font-mono" style={{ fontSize: 10, color: 'var(--ng-red)' }}>
            Notifications are blocked. Go to your browser/device settings to enable them for GRID.
          </div>
        </div>
      )}

      {status.supported && status.permission === 'default' && (
        <button
          onClick={handleEnable}
          disabled={loading}
          className="font-orbitron w-full mb-3"
          style={{
            padding: '12px',
            fontSize: 11,
            letterSpacing: '2px',
            background: 'rgba(255,184,0,0.1)',
            border: '1px solid var(--ng-amber)',
            color: 'var(--ng-amber)',
            borderRadius: 8,
            cursor: loading ? 'wait' : 'pointer',
            opacity: loading ? 0.6 : 1,
          }}
        >
          {loading ? 'REQUESTING...' : 'ENABLE NOTIFICATIONS'}
        </button>
      )}

      {status.permission === 'granted' && (
        <>
          <div className="font-orbitron mb-2" style={{ fontSize: 8, color: 'var(--ng-muted)', letterSpacing: '1px' }}>DAILY SCHEDULE</div>
          <div style={{ maxHeight: 200, overflowY: 'auto', marginBottom: 12 }}>
            {notificationSlots.map((slot, idx) => (
              <div key={idx} className="flex items-center gap-3 py-2" style={{ borderBottom: idx < notificationSlots.length - 1 ? '1px solid var(--ng-border)' : 'none' }}>
                <span className="font-mono" style={{ fontSize: 10, color: 'var(--ng-cyan)', width: 45 }}>{slot.time}</span>
                <span className="font-mono" style={{ fontSize: 10, color: 'var(--ng-text)' }}>{slot.label}</span>
              </div>
            ))}
          </div>
          <div className="font-mono" style={{ fontSize: 9, color: 'var(--ng-dimmer)', lineHeight: 1.5 }}>
            Notifications fire when GRID is open or in your PWA tray. For background notifications, keep the app installed as a PWA.
          </div>
        </>
      )}
    </div>
  );
}

interface Props {
  profile: UserProfile;
  habits: Habit[];
  achievements: Achievement[];
  missions: Mission[];
  theme: 'dark' | 'light';
  onUpdateCodename: (name: string) => void;
  onToggleTheme: () => void;
  onResetData: () => void;
  onResetHabits: () => void;
  onCompleteMission: (id: string) => void;
}

export default function ProfileTab({ profile, habits, achievements, missions, theme, onUpdateCodename, onToggleTheme, onResetData, onResetHabits, onCompleteMission }: Props) {
  const { saveNow } = useGridContext();
  const [editingName, setEditingName] = useState(false);
  const [newName, setNewName] = useState(profile.codename);
  const [confirmReset, setConfirmReset] = useState(false);
  const [showCompletedMissions, setShowCompletedMissions] = useState(false);

  // Body stats for weight timeline
  const [bodyStats, setBodyStats] = useState({
    age: 23,
    heightFt: 5,
    heightIn: 11,
    weight: 192,
    goalWeight: 165,
    sex: 'female' as 'female' | 'male',
    activityLevel: 'active' as 'sedentary' | 'light' | 'moderate' | 'active' | 'veryActive',
  });
  const [dailyCalTarget, setDailyCalTarget] = useState(1100);
  const [startDate, setStartDate] = useState<string | null>(null);
  const [startWeight, setStartWeight] = useState<number | null>(null);
  const [pendingActivityLevel, setPendingActivityLevel] = useState<typeof bodyStats.activityLevel | null>(null);
  const [pendingWeight, setPendingWeight] = useState<string>('');
  const [weightSaved, setWeightSaved] = useState(false);

  // Memoize mission progress calculations to avoid recalculating on every render
  const missionProgressMap = useMemo(() => {
    const map = new Map<string, MissionProgress | null>();
    missions.forEach(m => {
      map.set(m.id, getMissionProgress(m, profile, habits));
    });
    return map;
  }, [missions, profile, habits]);

  // Load body stats and journey data
  useEffect(() => {
    const saved = Storage.getBodyStats?.();
    if (saved) {
      setBodyStats(prev => ({ ...prev, ...saved }));
      setPendingWeight(String(saved.weight || 192));
    }
    // Load journey start data
    try {
      const journeyRaw = localStorage.getItem('grid_weight_journey');
      if (journeyRaw) {
        const journey = JSON.parse(journeyRaw);
        setStartDate(journey.startDate);
        setStartWeight(journey.startWeight);
        if (journey.dailyCalTarget) setDailyCalTarget(journey.dailyCalTarget);
      }
    } catch {}
  }, []);

  // Save body stats with cloud sync
  const saveBodyStats = (newStats: typeof bodyStats) => {
    setBodyStats(newStats);
    Storage.setBodyStats?.(newStats);
    saveNow(); // Sync to cloud immediately
  };

  // Save weight with visual confirmation
  const saveWeight = () => {
    const weight = parseInt(pendingWeight) || 0;
    if (weight > 0) {
      saveBodyStats({ ...bodyStats, weight });
      setWeightSaved(true);
      setTimeout(() => setWeightSaved(false), 2000);
    }
  };

  // Start/restart weight journey
  const startJourney = () => {
    const today = getTodayStr();
    const journey = { startDate: today, startWeight: bodyStats.weight, dailyCalTarget };
    localStorage.setItem('grid_weight_journey', JSON.stringify(journey));
    setStartDate(today);
    setStartWeight(bodyStats.weight);
  };

  // Calculate BMR and TDEE
  const calculateEnergy = () => {
    const heightCm = (bodyStats.heightFt * 12 + bodyStats.heightIn) * 2.54;
    const weightKg = bodyStats.weight * 0.453592;
    const bmr = Math.round(10 * weightKg + 6.25 * heightCm - 5 * bodyStats.age + (bodyStats.sex === 'male' ? 5 : -161));
    const activityMultipliers = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, veryActive: 1.9 };
    const tdee = Math.round(bmr * activityMultipliers[bodyStats.activityLevel]);
    return { bmr, tdee };
  };

  // ── Home Clock ────────────────────────────────────────────────────────────
  const allTimezones = getSupportedTimezones();
  const [savedTz,    setSavedTz]    = useState(() => getHomeTimezone());
  const [selectedTz, setSelectedTz] = useState(() => getHomeTimezone());
  const [tzSearch,   setTzSearch]   = useState('');
  const [clockParts, setClockParts] = useState(() => getNowTimeParts());
  const filteredTzs = tzSearch
    ? allTimezones.filter(tz => tz.toLowerCase().includes(tzSearch.toLowerCase()))
    : allTimezones;
  // Tick the clock every second
  useEffect(() => {
    const tick = setInterval(() => setClockParts(getNowTimeParts()), 1_000);
    return () => clearInterval(tick);
  }, []);
  const handleSaveTz = () => {
    setHomeTimezone(selectedTz);
    setSavedTz(selectedTz);
    window.location.reload();
  };

  const lvl = getLevel(profile.xp);
  const daysSinceJoin = Math.floor((Date.now() - new Date(profile.joinDate).getTime()) / 86400000);
  const unlockedAchievements = achievements.filter(a => a.unlocked);
  const lockedAchievements = achievements.filter(a => !a.unlocked);

  // Stats by category
  const catStats = (['body', 'mind', 'trade', 'build', 'spirit', 'recovery'] as const).map(cat => {
    const catHabits = habits.filter(h => h.category === cat);
    const total = catHabits.reduce((s, h) => s + h.totalCompletions, 0);
    const bestStreak = catHabits.reduce((s, h) => Math.max(s, h.streak), 0);
    return { cat, count: catHabits.length, completions: total, bestStreak };
  }).filter(c => c.count > 0);

  const handleSaveName = () => {
    const trimmed = newName.trim().toUpperCase().slice(0, 16);
    if (trimmed) { onUpdateCodename(trimmed); setEditingName(false); }
  };

  return (
    <div className="content-area" style={{ paddingBottom: 80 }}>
      {/* Header */}
      <div className="px-4 pt-4 pb-4" style={{ borderBottom: '0.5px solid var(--ng-border)' }}>
        <div className="flex items-center justify-between">
          <h2 className="font-orbitron font-bold" style={{ color: 'var(--ng-cyan)', fontSize: 16, letterSpacing: '3px' }}>PROFILE</h2>
          <button onClick={onToggleTheme} className="font-orbitron"
            style={{ padding: '8px 14px', fontSize: 13, border: '0.5px solid var(--ng-border)', color: 'var(--ng-muted)', background: 'transparent', borderRadius: 8, cursor: 'pointer' }}>
            {theme === 'dark' ? '☀ LIGHT' : '☾ DARK'}
          </button>
        </div>
      </div>

      <div className="px-4 pt-5">

        {/* Identity card */}
        <div className="card mb-4" style={{ borderColor: 'var(--ng-green)33', background: 'rgba(0,255,65,0.03)' }}>
          <div className="flex items-start justify-between mb-4">
            <div>
              {editingName ? (
                <div className="flex gap-2">
                  <input className="ng-input" style={{ fontSize: 14, fontFamily: 'Orbitron, sans-serif', letterSpacing: '3px' }} value={newName} onChange={e => setNewName(e.target.value.toUpperCase())} onKeyDown={e => e.key === 'Enter' && handleSaveName()} maxLength={16} autoFocus />
                  <button onClick={handleSaveName} className="btn-green" style={{ padding: '6px 12px' }}>SAVE</button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <div className="font-orbitron font-black" style={{ fontSize: 20, color: 'var(--ng-green)', letterSpacing: '4px' }}>{profile.codename}</div>
                  <button onClick={() => setEditingName(true)} style={{ color: 'var(--ng-dimmer)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 12 }}>✎</button>
                </div>
              )}
              <div className="font-orbitron mt-1" style={{ fontSize: 10, color: 'var(--ng-amber)', letterSpacing: '2px' }}>{lvl.title} — LV{lvl.level}</div>
            </div>
            <div className="text-right">
              <div className="font-orbitron font-black" style={{ fontSize: 22, color: 'var(--ng-amber)' }}>{profile.xp.toLocaleString()}</div>
              <div className="font-orbitron" style={{ fontSize: 8, color: 'var(--ng-muted)', letterSpacing: '1px' }}>XP EARNED</div>
            </div>
          </div>

          {/* XP bar */}
          <div className="mb-4">
            <div className="flex justify-between mb-1">
              <span className="font-orbitron" style={{ fontSize: 8, color: 'var(--ng-muted)', letterSpacing: '1px' }}>{lvl.title}</span>
              <span className="font-orbitron" style={{ fontSize: 8, color: 'var(--ng-muted)', letterSpacing: '1px' }}>{lvl.next.title}</span>
            </div>
            <div className="xp-bar" style={{ height: 5 }}>
              <div className="xp-fill" style={{ width: `${lvl.progress}%` }} />
            </div>
            <div className="font-mono mt-1 text-center" style={{ fontSize: 9, color: 'var(--ng-dimmer)' }}>
              {lvl.xpToNext} XP to next rank
            </div>
          </div>

          {/* Stats grid */}
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: 'DAYS ACTIVE', value: daysSinceJoin },
              { label: 'HABITS BUILT', value: habits.length },
              { label: 'TOTAL COMPLETIONS', value: profile.totalHabitsCompleted },
              { label: 'BEST STREAK', value: `${profile.longestStreak}d` },
              { label: 'MISSIONS DONE', value: profile.missionsCompleted },
              { label: 'FOCUS MINUTES', value: profile.focusMinutes },
            ].map(stat => (
              <div key={stat.label} style={{ background: 'var(--ng-surface2)', border: '0.5px solid var(--ng-border)', padding: '12px', borderRadius: 10 }}>
                <div className="font-orbitron" style={{ fontSize: 7, color: 'var(--ng-muted)', letterSpacing: '1px' }}>{stat.label}</div>
                <div className="font-orbitron font-bold" style={{ fontSize: 16, color: 'var(--ng-text)' }}>{stat.value}</div>
              </div>
            ))}
          </div>
        </div>

        {/* My Stats Card */}
        <div className="card mb-4" style={{ borderColor: 'rgba(0,212,255,0.2)' }}>
          <div className="flex items-center gap-2 mb-3">
            <span style={{ fontSize: 14 }}>📊</span>
            <div className="font-orbitron" style={{ fontSize: 10, color: 'var(--ng-cyan)', letterSpacing: '2px' }}>MY STATS</div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
            {/* Age */}
            <div style={{ padding: 12, background: 'var(--ng-surface)', borderRadius: 10, textAlign: 'center' }}>
              <div className="font-orbitron" style={{ fontSize: 22, color: 'var(--ng-text)' }}>{bodyStats.age}</div>
              <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)' }}>AGE</div>
            </div>

            {/* Height */}
            <div style={{ padding: 12, background: 'var(--ng-surface)', borderRadius: 10, textAlign: 'center' }}>
              <div className="font-orbitron" style={{ fontSize: 22, color: 'var(--ng-text)' }}>
                {bodyStats.heightFt}&apos;{bodyStats.heightIn}&quot;
              </div>
              <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)' }}>HEIGHT</div>
            </div>

            {/* Sex */}
            <div style={{ padding: 12, background: 'var(--ng-surface)', borderRadius: 10, textAlign: 'center' }}>
              <div className="font-orbitron" style={{ fontSize: 22, color: 'var(--ng-text)' }}>
                {bodyStats.sex === 'female' ? '♀' : '♂'}
              </div>
              <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)' }}>
                {bodyStats.sex === 'female' ? 'FEMALE' : 'MALE'}
              </div>
            </div>
          </div>

          {/* Activity Level - Editable */}
          <div style={{ marginTop: 12, padding: 12, background: 'var(--ng-bg)', borderRadius: 10 }}>
            <div className="flex items-center justify-between mb-2">
              <div className="font-mono" style={{ fontSize: 9, color: 'var(--ng-muted)' }}>ACTIVITY LEVEL</div>
              <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-cyan)' }}>affects TDEE</div>
            </div>
            <select
              value={pendingActivityLevel ?? bodyStats.activityLevel}
              onChange={(e) => setPendingActivityLevel(e.target.value as typeof bodyStats.activityLevel)}
              className="ng-input"
              style={{
                width: '100%',
                fontSize: 12,
                padding: '10px 12px',
                background: 'var(--ng-surface)',
                borderColor: pendingActivityLevel && pendingActivityLevel !== bodyStats.activityLevel ? 'var(--ng-amber)' : undefined,
              }}
            >
              <option value="sedentary">Sedentary — desk job, little exercise</option>
              <option value="light">Light — 1-2 workouts/week</option>
              <option value="moderate">Moderate — 3-5 workouts/week</option>
              <option value="active">Active — 6-7 workouts/week</option>
              <option value="veryActive">Very Active — 2x/day or physical job</option>
            </select>

            {/* Save button when activity level changed */}
            {pendingActivityLevel && pendingActivityLevel !== bodyStats.activityLevel && (
              <button
                onClick={() => {
                  const newStats = { ...bodyStats, activityLevel: pendingActivityLevel };
                  saveBodyStats(newStats);
                  setPendingActivityLevel(null);
                  // Update weight journey with new TDEE
                  if (startDate && startWeight) {
                    const journey = { startDate, startWeight, dailyCalTarget };
                    localStorage.setItem('grid_weight_journey', JSON.stringify(journey));
                  }
                }}
                className="font-orbitron"
                style={{
                  width: '100%',
                  marginTop: 10,
                  padding: '10px',
                  fontSize: 10,
                  letterSpacing: '1px',
                  background: 'var(--ng-green)',
                  color: '#000',
                  border: 'none',
                  borderRadius: 8,
                  cursor: 'pointer',
                }}
              >
                SAVE & UPDATE WEIGHT JOURNEY
              </button>
            )}

            {/* Activity multiplier explanation */}
            <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-dimmer)', marginTop: 8, textAlign: 'center' }}>
              BMR × {(pendingActivityLevel ?? bodyStats.activityLevel) === 'sedentary' ? '1.2' : (pendingActivityLevel ?? bodyStats.activityLevel) === 'light' ? '1.375' : (pendingActivityLevel ?? bodyStats.activityLevel) === 'moderate' ? '1.55' : (pendingActivityLevel ?? bodyStats.activityLevel) === 'active' ? '1.725' : '1.9'} = TDEE
            </div>
          </div>
        </div>

        {/* Weight Journey Timeline */}
        {(() => {
          const { bmr, tdee } = calculateEnergy();
          const dailyDeficit = tdee - dailyCalTarget;
          const lbsPerWeek = (dailyDeficit * 7) / 3500;
          const lbsToLose = bodyStats.weight - bodyStats.goalWeight;
          const weeksToGoal = lbsToLose > 0 && lbsPerWeek > 0 ? Math.ceil(lbsToLose / lbsPerWeek) : 0;
          const daysToGoal = weeksToGoal * 7;

          // Calculate where you should be based on start date
          const today = new Date();
          const daysElapsed = startDate ? Math.floor((today.getTime() - new Date(startDate).getTime()) / 86400000) : 0;
          const expectedLossToDate = startWeight && daysElapsed > 0 ? (dailyDeficit * daysElapsed) / 3500 : 0;
          const expectedCurrentWeight = startWeight ? startWeight - expectedLossToDate : bodyStats.weight;
          const actualVsExpected = bodyStats.weight - expectedCurrentWeight;

          // Goal date
          const goalDate = new Date(today.getTime() + daysToGoal * 86400000);

          // Timeline milestones
          const milestones = [];
          if (startDate && startWeight) {
            const start = new Date(startDate);
            for (let week = 4; week <= weeksToGoal; week += 4) {
              const date = new Date(start.getTime() + week * 7 * 86400000);
              const expectedWeight = Math.round((startWeight - (lbsPerWeek * week)) * 10) / 10;
              if (expectedWeight > bodyStats.goalWeight) {
                milestones.push({ week, date, weight: expectedWeight });
              }
            }
            milestones.push({ week: weeksToGoal, date: goalDate, weight: bodyStats.goalWeight });
          }

          return (
            <div className="card mb-4" style={{ borderColor: 'rgba(0,212,255,0.2)', background: 'linear-gradient(135deg, rgba(0,212,255,0.05), rgba(0,255,65,0.03))' }}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span style={{ fontSize: 16 }}>📉</span>
                  <div className="font-orbitron" style={{ fontSize: 10, color: 'var(--ng-cyan)', letterSpacing: '2px' }}>WEIGHT JOURNEY</div>
                </div>
                {startDate && (
                  <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)' }}>
                    Day {daysElapsed} of ~{daysToGoal}
                  </div>
                )}
              </div>

              {/* PROGRESS SO FAR - The hero section */}
              {startDate && startWeight && (() => {
                const lbsLost = startWeight - bodyStats.weight;
                const totalToLose = startWeight - bodyStats.goalWeight;
                const progressPct = totalToLose > 0 ? Math.min(100, Math.max(0, (lbsLost / totalToLose) * 100)) : 0;
                const lbsRemaining = bodyStats.weight - bodyStats.goalWeight;
                const weeksElapsed = Math.floor(daysElapsed / 7);
                const avgLossPerWeek = weeksElapsed > 0 ? lbsLost / weeksElapsed : lbsLost;

                return (
                  <div style={{ padding: 16, background: 'linear-gradient(135deg, rgba(48,209,88,0.15), rgba(0,212,255,0.1))', border: '1px solid rgba(48,209,88,0.3)', borderRadius: 14, marginBottom: 16 }}>
                    {/* Progress percentage headline */}
                    <div style={{ textAlign: 'center', marginBottom: 12 }}>
                      <div className="font-orbitron" style={{ fontSize: 36, color: 'var(--ng-green)', textShadow: '0 0 20px rgba(48,209,88,0.4)' }}>
                        {progressPct.toFixed(0)}%
                      </div>
                      <div className="font-mono" style={{ fontSize: 10, color: 'var(--ng-muted)' }}>of your goal complete</div>
                    </div>

                    {/* Visual progress bar */}
                    <div style={{ height: 12, background: 'var(--ng-surface)', borderRadius: 6, overflow: 'hidden', marginBottom: 12, position: 'relative' }}>
                      <div style={{
                        width: `${progressPct}%`,
                        height: '100%',
                        background: 'linear-gradient(90deg, var(--ng-green), var(--ng-cyan))',
                        borderRadius: 6,
                        transition: 'width 0.5s ease',
                        boxShadow: progressPct > 5 ? '0 0 10px var(--ng-green)' : 'none',
                      }} />
                      {/* Milestone markers */}
                      <div style={{ position: 'absolute', top: 0, left: '25%', width: 2, height: '100%', background: 'rgba(255,255,255,0.2)' }} />
                      <div style={{ position: 'absolute', top: 0, left: '50%', width: 2, height: '100%', background: 'rgba(255,255,255,0.3)' }} />
                      <div style={{ position: 'absolute', top: 0, left: '75%', width: 2, height: '100%', background: 'rgba(255,255,255,0.2)' }} />
                    </div>

                    {/* Stats grid */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                      <div style={{ textAlign: 'center', padding: 10, background: 'var(--ng-surface)', borderRadius: 10 }}>
                        <div className="font-orbitron" style={{ fontSize: 18, color: lbsLost > 0 ? 'var(--ng-green)' : lbsLost < 0 ? 'var(--ng-red)' : 'var(--ng-text)' }}>
                          {lbsLost > 0 ? '-' : lbsLost < 0 ? '+' : ''}{Math.abs(lbsLost).toFixed(1)}
                        </div>
                        <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)' }}>lbs {lbsLost >= 0 ? 'lost' : 'gained'}</div>
                      </div>
                      <div style={{ textAlign: 'center', padding: 10, background: 'var(--ng-surface)', borderRadius: 10 }}>
                        <div className="font-orbitron" style={{ fontSize: 18, color: 'var(--ng-amber)' }}>
                          {lbsRemaining > 0 ? lbsRemaining.toFixed(1) : '0'}
                        </div>
                        <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)' }}>lbs to go</div>
                      </div>
                      <div style={{ textAlign: 'center', padding: 10, background: 'var(--ng-surface)', borderRadius: 10 }}>
                        <div className="font-orbitron" style={{ fontSize: 18, color: 'var(--ng-cyan)' }}>
                          {weeksElapsed}
                        </div>
                        <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)' }}>weeks in</div>
                      </div>
                    </div>

                    {/* Weekly average */}
                    {weeksElapsed >= 1 && (
                      <div style={{ marginTop: 10, padding: 8, background: 'var(--ng-bg)', borderRadius: 8, textAlign: 'center' }}>
                        <span className="font-mono" style={{ fontSize: 9, color: 'var(--ng-muted)' }}>
                          Avg loss: <strong style={{ color: avgLossPerWeek > 0 ? 'var(--ng-green)' : 'var(--ng-red)' }}>{avgLossPerWeek.toFixed(1)} lbs/week</strong>
                          {' · '}Started at <strong style={{ color: 'var(--ng-text)' }}>{startWeight} lbs</strong>
                        </span>
                      </div>
                    )}

                    {/* Motivation message */}
                    {progressPct >= 100 && (
                      <div style={{ marginTop: 10, padding: 10, background: 'rgba(48,209,88,0.2)', borderRadius: 8, textAlign: 'center' }}>
                        <span className="font-orbitron" style={{ fontSize: 11, color: 'var(--ng-green)' }}>
                          GOAL REACHED
                        </span>
                      </div>
                    )}
                    {progressPct >= 50 && progressPct < 100 && (
                      <div style={{ marginTop: 10, padding: 10, background: 'rgba(0,212,255,0.15)', borderRadius: 8, textAlign: 'center' }}>
                        <span className="font-mono" style={{ fontSize: 9, color: 'var(--ng-cyan)' }}>
                          Past the halfway point — keep pushing
                        </span>
                      </div>
                    )}
                    {progressPct >= 25 && progressPct < 50 && (
                      <div style={{ marginTop: 10, padding: 10, background: 'rgba(255,184,0,0.1)', borderRadius: 8, textAlign: 'center' }}>
                        <span className="font-mono" style={{ fontSize: 9, color: 'var(--ng-amber)' }}>
                          Quarter way there — building momentum
                        </span>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Current vs Goal */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 12, marginBottom: 16, alignItems: 'center' }}>
                <div style={{ textAlign: 'center', padding: 12, background: 'var(--ng-surface)', borderRadius: 10 }}>
                  <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)' }}>CURRENT</div>
                  <div className="font-orbitron" style={{ fontSize: 20, color: 'var(--ng-text)' }}>{bodyStats.weight}</div>
                  <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)' }}>lbs</div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div className="font-orbitron" style={{ fontSize: 18, color: 'var(--ng-green)' }}>→</div>
                  <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-amber)' }}>-{lbsToLose} lbs</div>
                </div>
                <div style={{ textAlign: 'center', padding: 12, background: 'rgba(0,255,65,0.1)', border: '1px solid rgba(0,255,65,0.2)', borderRadius: 10 }}>
                  <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-green)' }}>GOAL</div>
                  <div className="font-orbitron" style={{ fontSize: 20, color: 'var(--ng-green)' }}>{bodyStats.goalWeight}</div>
                  <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)' }}>lbs</div>
                </div>
              </div>

              {/* Calorie Target Setting */}
              <div style={{ padding: 12, background: 'var(--ng-bg)', borderRadius: 10, marginBottom: 16 }}>
                <div className="flex items-center justify-between mb-2">
                  <div className="font-mono" style={{ fontSize: 9, color: 'var(--ng-muted)' }}>DAILY CALORIE TARGET</div>
                  <div className="font-mono" style={{ fontSize: 9, color: 'var(--ng-cyan)' }}>TDEE: {tdee}</div>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={800}
                    max={tdee}
                    step={50}
                    value={dailyCalTarget}
                    onChange={(e) => setDailyCalTarget(Number(e.target.value))}
                    style={{ flex: 1 }}
                  />
                  <div className="font-orbitron" style={{ fontSize: 14, color: 'var(--ng-amber)', minWidth: 60, textAlign: 'right' }}>
                    {dailyCalTarget}
                  </div>
                </div>
                <div className="flex justify-between mt-2">
                  <div className="font-mono" style={{ fontSize: 8, color: dailyDeficit > 1000 ? 'var(--ng-amber)' : 'var(--ng-green)' }}>
                    {dailyDeficit > 0 ? `−${dailyDeficit} deficit` : 'At maintenance'}
                  </div>
                  <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)' }}>
                    ≈ {lbsPerWeek.toFixed(1)} lbs/week
                  </div>
                </div>
              </div>

              {/* Expected vs Actual (if journey started) */}
              {startDate && startWeight && daysElapsed > 0 && (
                <div style={{ padding: 12, background: actualVsExpected > 2 ? 'rgba(255,71,87,0.1)' : actualVsExpected < -2 ? 'rgba(0,255,65,0.1)' : 'rgba(0,212,255,0.1)', border: `1px solid ${actualVsExpected > 2 ? 'rgba(255,71,87,0.3)' : actualVsExpected < -2 ? 'rgba(0,255,65,0.3)' : 'rgba(0,212,255,0.3)'}`, borderRadius: 10, marginBottom: 16 }}>
                  <div className="flex justify-between items-center">
                    <div>
                      <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)' }}>EXPECTED TODAY</div>
                      <div className="font-orbitron" style={{ fontSize: 16, color: 'var(--ng-cyan)' }}>{expectedCurrentWeight.toFixed(1)} lbs</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)' }}>VS ACTUAL</div>
                      <div className="font-orbitron" style={{ fontSize: 14, color: actualVsExpected > 2 ? 'var(--ng-red)' : actualVsExpected < -2 ? 'var(--ng-green)' : 'var(--ng-cyan)' }}>
                        {actualVsExpected > 0 ? '+' : ''}{actualVsExpected.toFixed(1)} lbs
                      </div>
                    </div>
                  </div>
                  <div className="font-mono mt-2" style={{ fontSize: 9, color: 'var(--ng-text)' }}>
                    {actualVsExpected > 2 ? '⚠️ Behind schedule — tighten up or increase activity' : actualVsExpected < -2 ? '🎯 Ahead of schedule — great work!' : '✓ On track'}
                  </div>
                </div>
              )}

              {/* Timeline */}
              {startDate && milestones.length > 0 && (
                <div style={{ marginBottom: 16 }}>
                  <div className="font-orbitron mb-3" style={{ fontSize: 8, color: 'var(--ng-muted)', letterSpacing: '1px' }}>PROJECTED TIMELINE</div>
                  <div style={{ position: 'relative', paddingLeft: 20 }}>
                    {/* Timeline line */}
                    <div style={{ position: 'absolute', left: 6, top: 0, bottom: 0, width: 2, background: 'var(--ng-border)' }} />

                    {/* Start point */}
                    <div className="flex items-center gap-3 mb-3" style={{ position: 'relative' }}>
                      <div style={{ position: 'absolute', left: -14, width: 10, height: 10, borderRadius: '50%', background: 'var(--ng-muted)', border: '2px solid var(--ng-bg)' }} />
                      <div>
                        <div className="font-mono" style={{ fontSize: 9, color: 'var(--ng-muted)' }}>
                          {new Date(startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} — START
                        </div>
                        <div className="font-orbitron" style={{ fontSize: 11, color: 'var(--ng-text)' }}>{startWeight} lbs</div>
                      </div>
                    </div>

                    {/* Today marker */}
                    {daysElapsed > 0 && (
                      <div className="flex items-center gap-3 mb-3" style={{ position: 'relative' }}>
                        <div style={{ position: 'absolute', left: -14, width: 10, height: 10, borderRadius: '50%', background: 'var(--ng-cyan)', border: '2px solid var(--ng-bg)', boxShadow: '0 0 8px var(--ng-cyan)' }} />
                        <div>
                          <div className="font-mono" style={{ fontSize: 9, color: 'var(--ng-cyan)' }}>TODAY — Week {Math.floor(daysElapsed / 7)}</div>
                          <div className="font-orbitron" style={{ fontSize: 11, color: 'var(--ng-text)' }}>{bodyStats.weight} lbs <span style={{ fontSize: 9, color: 'var(--ng-muted)' }}>(expect {expectedCurrentWeight.toFixed(0)})</span></div>
                        </div>
                      </div>
                    )}

                    {/* Future milestones */}
                    {milestones.filter(m => m.date > today).slice(0, 4).map((m, i) => (
                      <div key={i} className="flex items-center gap-3 mb-3" style={{ position: 'relative', opacity: 0.6 }}>
                        <div style={{ position: 'absolute', left: -14, width: 10, height: 10, borderRadius: '50%', background: 'var(--ng-surface)', border: '2px solid var(--ng-border)' }} />
                        <div>
                          <div className="font-mono" style={{ fontSize: 9, color: 'var(--ng-muted)' }}>
                            {m.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} — Week {m.week}
                          </div>
                          <div className="font-orbitron" style={{ fontSize: 11, color: 'var(--ng-text)' }}>{m.weight} lbs</div>
                        </div>
                      </div>
                    ))}

                    {/* Goal */}
                    <div className="flex items-center gap-3" style={{ position: 'relative' }}>
                      <div style={{ position: 'absolute', left: -14, width: 10, height: 10, borderRadius: '50%', background: 'var(--ng-green)', border: '2px solid var(--ng-bg)' }} />
                      <div>
                        <div className="font-mono" style={{ fontSize: 9, color: 'var(--ng-green)' }}>
                          {goalDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} — GOAL
                        </div>
                        <div className="font-orbitron" style={{ fontSize: 11, color: 'var(--ng-green)' }}>{bodyStats.goalWeight} lbs 🎯</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Update weight / Start journey button */}
              <div className="flex gap-2">
                {!startDate ? (
                  <button
                    onClick={startJourney}
                    className="font-orbitron flex-1"
                    style={{
                      padding: '12px',
                      fontSize: 10,
                      letterSpacing: '1px',
                      background: 'var(--ng-cyan)',
                      color: '#000',
                      border: 'none',
                      borderRadius: 8,
                      cursor: 'pointer',
                    }}
                  >
                    🚀 START JOURNEY
                  </button>
                ) : (
                  <>
                    <div style={{ flex: 1, display: 'flex', gap: 6, alignItems: 'center' }}>
                      <input
                        type="number"
                        value={pendingWeight}
                        onChange={(e) => setPendingWeight(e.target.value)}
                        className="ng-input"
                        style={{ width: 70, fontSize: 12, padding: '8px 10px', textAlign: 'center' }}
                      />
                      <span className="font-mono" style={{ fontSize: 9, color: 'var(--ng-muted)' }}>lbs</span>
                      <button
                        onClick={saveWeight}
                        className="font-mono"
                        style={{
                          padding: '6px 10px',
                          fontSize: 9,
                          background: weightSaved ? 'var(--ng-green)' : (pendingWeight !== String(bodyStats.weight) ? 'var(--ng-cyan)' : 'transparent'),
                          color: weightSaved ? '#000' : (pendingWeight !== String(bodyStats.weight) ? '#000' : 'var(--ng-muted)'),
                          border: `1px solid ${weightSaved ? 'var(--ng-green)' : (pendingWeight !== String(bodyStats.weight) ? 'var(--ng-cyan)' : 'var(--ng-border)')}`,
                          borderRadius: 6,
                          cursor: 'pointer',
                          fontWeight: 600,
                          transition: 'all 0.2s',
                        }}
                      >
                        {weightSaved ? '✓ SAVED' : 'SAVE'}
                      </button>
                    </div>
                    <button
                      onClick={startJourney}
                      className="font-mono"
                      style={{
                        padding: '8px 12px',
                        fontSize: 9,
                        background: 'transparent',
                        color: 'var(--ng-muted)',
                        border: '1px solid var(--ng-border)',
                        borderRadius: 6,
                        cursor: 'pointer',
                      }}
                    >
                      RESTART
                    </button>
                  </>
                )}
              </div>

              {/* Info note */}
              <div className="font-mono mt-3" style={{ fontSize: 7, color: 'var(--ng-dimmer)', textAlign: 'center' }}>
                Based on {dailyCalTarget} cal/day intake · {tdee} TDEE · {dailyDeficit} cal deficit
              </div>
            </div>
          );
        })()}

        {/* Calorie Science Card */}
        {(() => {
          const { bmr, tdee } = calculateEnergy();
          const activityCals = tdee - bmr;
          const deficit = tdee - dailyCalTarget;
          const lbsPerWeek = (deficit * 7) / 3500;
          const isAggressive = deficit > 1000;
          const bmrPct = Math.round((bmr / tdee) * 100);

          return (
            <div className="card mb-4" style={{ borderColor: 'rgba(138,43,226,0.2)', background: 'linear-gradient(135deg, rgba(138,43,226,0.05), rgba(0,212,255,0.03))' }}>
              <div className="flex items-center gap-2 mb-4">
                <span style={{ fontSize: 16 }}>🔥</span>
                <div className="font-orbitron" style={{ fontSize: 10, color: '#8B5CF6', letterSpacing: '2px' }}>CALORIE SCIENCE</div>
              </div>

              {/* Visual burn breakdown */}
              <div style={{ marginBottom: 16 }}>
                <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)', marginBottom: 8 }}>YOUR DAILY CALORIE BURN</div>

                {/* Stacked bar visualization */}
                <div style={{ height: 40, background: 'var(--ng-bg)', borderRadius: 10, overflow: 'hidden', display: 'flex', marginBottom: 8 }}>
                  <div style={{
                    width: `${bmrPct}%`,
                    background: 'linear-gradient(90deg, #6366F1, #8B5CF6)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRight: '2px solid var(--ng-bg)',
                  }}>
                    <div style={{ textAlign: 'center' }}>
                      <div className="font-orbitron" style={{ fontSize: 12, color: '#fff' }}>{bmr}</div>
                      <div className="font-mono" style={{ fontSize: 7, color: 'rgba(255,255,255,0.7)' }}>BMR</div>
                    </div>
                  </div>
                  <div style={{
                    width: `${100 - bmrPct}%`,
                    background: 'linear-gradient(90deg, var(--ng-cyan), var(--ng-green))',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    <div style={{ textAlign: 'center' }}>
                      <div className="font-orbitron" style={{ fontSize: 12, color: '#000' }}>+{activityCals}</div>
                      <div className="font-mono" style={{ fontSize: 7, color: 'rgba(0,0,0,0.7)' }}>ACTIVITY</div>
                    </div>
                  </div>
                </div>

                {/* Explanation boxes */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
                  <div style={{ padding: 10, background: 'rgba(99,102,241,0.1)', borderRadius: 8, borderLeft: '3px solid #8B5CF6' }}>
                    <div className="font-orbitron" style={{ fontSize: 16, color: '#8B5CF6' }}>{bmr}</div>
                    <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)', lineHeight: 1.4 }}>
                      BMR — burned just breathing, sleeping, heart beating ({bmrPct}% of total)
                    </div>
                  </div>
                  <div style={{ padding: 10, background: 'rgba(0,212,255,0.1)', borderRadius: 8, borderLeft: '3px solid var(--ng-cyan)' }}>
                    <div className="font-orbitron" style={{ fontSize: 16, color: 'var(--ng-cyan)' }}>+{activityCals}</div>
                    <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)', lineHeight: 1.4 }}>
                      Activity — walking, gym, daily movement ({100 - bmrPct}% of total)
                    </div>
                  </div>
                </div>

                {/* TDEE Total */}
                <div style={{ padding: 12, background: 'var(--ng-surface)', borderRadius: 10, textAlign: 'center', marginBottom: 12 }}>
                  <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)' }}>TOTAL DAILY ENERGY EXPENDITURE (TDEE)</div>
                  <div className="font-orbitron" style={{ fontSize: 28, color: 'var(--ng-amber)' }}>{tdee}</div>
                  <div className="font-mono" style={{ fontSize: 9, color: 'var(--ng-muted)' }}>calories/day to maintain weight</div>
                </div>

                {/* Deficit analysis */}
                <div style={{
                  padding: 12,
                  background: isAggressive ? 'rgba(255,184,0,0.1)' : 'rgba(0,255,65,0.1)',
                  border: `1px solid ${isAggressive ? 'rgba(255,184,0,0.3)' : 'rgba(0,255,65,0.3)'}`,
                  borderRadius: 10,
                }}>
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)' }}>YOUR TARGET</div>
                      <div className="font-orbitron" style={{ fontSize: 20, color: 'var(--ng-green)' }}>{dailyCalTarget}</div>
                    </div>
                    <div style={{ textAlign: 'center' }}>
                      <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)' }}>DEFICIT</div>
                      <div className="font-orbitron" style={{ fontSize: 20, color: isAggressive ? 'var(--ng-amber)' : 'var(--ng-green)' }}>−{deficit}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)' }}>LOSS RATE</div>
                      <div className="font-orbitron" style={{ fontSize: 20, color: 'var(--ng-cyan)' }}>{lbsPerWeek.toFixed(1)}</div>
                      <div className="font-mono" style={{ fontSize: 7, color: 'var(--ng-muted)' }}>lbs/week</div>
                    </div>
                  </div>

                  {isAggressive && (
                    <div className="font-mono" style={{ fontSize: 9, color: 'var(--ng-amber)', lineHeight: 1.5, marginTop: 8, padding: 8, background: 'rgba(255,184,0,0.1)', borderRadius: 6 }}>
                      ⚠️ <strong>Aggressive deficit</strong> — Standard recommendation is 500 cal/day (1 lb/week). You're at {lbsPerWeek.toFixed(1)} lbs/week which works short-term but can tank energy and muscle long-term.
                    </div>
                  )}

                  {!isAggressive && deficit >= 500 && (
                    <div className="font-mono" style={{ fontSize: 9, color: 'var(--ng-green)', lineHeight: 1.5, marginTop: 8 }}>
                      ✓ Healthy deficit range — sustainable pace for fat loss while preserving muscle.
                    </div>
                  )}
                </div>

                {/* Quick reference */}
                <div style={{ marginTop: 12, padding: 10, background: 'var(--ng-bg)', borderRadius: 8 }}>
                  <div className="font-orbitron" style={{ fontSize: 8, color: 'var(--ng-muted)', letterSpacing: '1px', marginBottom: 6 }}>QUICK REFERENCE</div>
                  <div className="font-mono" style={{ fontSize: 9, color: 'var(--ng-text)', lineHeight: 1.8 }}>
                    • Eat at <strong>{tdee}</strong> = maintain weight<br/>
                    • Eat below <strong>{tdee}</strong> = lose weight (deficit)<br/>
                    • Eat above <strong>{tdee}</strong> = gain weight (surplus)<br/>
                    • <strong>500 cal deficit</strong> = ~1 lb/week (safe)<br/>
                    • <strong>1000 cal deficit</strong> = ~2 lbs/week (aggressive)
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Category breakdown */}
        {catStats.length > 0 && (
          <div className="card mb-4">
            <div className="font-orbitron mb-4" style={{ fontSize: 9, color: 'var(--ng-muted)', letterSpacing: '2px' }}>CATEGORY PERFORMANCE</div>
            {catStats.map(({ cat, count, completions, bestStreak }) => (
              <div key={cat} className="flex items-center gap-3 mb-3 p-3" style={{ background: 'var(--ng-bg)', border: `0.5px solid ${CATEGORY_COLORS[cat]}22`, borderLeft: `3px solid ${CATEGORY_COLORS[cat]}`, borderRadius: 8 }}>
                <span style={{ fontSize: 14 }}>{CATEGORY_ICONS[cat]}</span>
                <div className="flex-1">
                  <div className="font-orbitron" style={{ fontSize: 10, color: CATEGORY_COLORS[cat], letterSpacing: '1px' }}>{cat.toUpperCase()}</div>
                  <div className="font-mono" style={{ fontSize: 9, color: 'var(--ng-muted)' }}>{count} habits · {completions} reps</div>
                </div>
                {bestStreak > 0 && (
                  <span className="font-mono" style={{ fontSize: 9, color: 'var(--ng-amber)' }}>🔥 {bestStreak}d</span>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Missions */}
        {missions.length > 0 && (() => {
          const pending = missions.filter(m => !m.completed);
          const completed = missions.filter(m => m.completed);
          const xpAvailable = pending.reduce((s, m) => s + m.xpReward, 0);
          return (
            <div className="card mb-4" style={{ borderColor: 'rgba(191,0,255,0.2)' }}>
              <div className="flex items-center justify-between mb-3">
                <div className="font-orbitron" style={{ fontSize: 9, color: 'var(--ng-purple)', letterSpacing: '2px' }}>◆ MISSIONS</div>
                <div className="font-mono" style={{ fontSize: 9, color: 'var(--ng-muted)' }}>{completed.length}/{missions.length} · {xpAvailable.toLocaleString()} XP left</div>
              </div>
              {pending.map(m => <MissionCard key={m.id} mission={m} progress={missionProgressMap.get(m.id) ?? null} onComplete={onCompleteMission} />)}
              {pending.length === 0 && <div className="font-orbitron text-center py-3" style={{ fontSize: 9, color: 'var(--ng-purple)', letterSpacing: '2px' }}>ALL MISSIONS COMPLETE</div>}
              {completed.length > 0 && (
                <>
                  <button onClick={() => setShowCompletedMissions(!showCompletedMissions)} className="w-full font-orbitron mt-1"
                    style={{ padding: '8px 12px', fontSize: 11, color: 'var(--ng-muted)', background: 'var(--ng-bg)', border: '0.5px solid var(--ng-border)', borderRadius: 8, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span>✓ DEBRIEF LOG ({completed.length})</span>
                    <span>{showCompletedMissions ? '▲' : '▼'}</span>
                  </button>
                  {showCompletedMissions && completed.map(m => <MissionCard key={m.id} mission={m} progress={null} onComplete={onCompleteMission} />)}
                </>
              )}
            </div>
          );
        })()}

        {/* Achievements */}
        <div className="card mb-4">
          <div className="font-orbitron mb-3" style={{ fontSize: 9, color: 'var(--ng-muted)', letterSpacing: '2px' }}>
            ACHIEVEMENTS — {unlockedAchievements.length}/{achievements.length}
          </div>

          {unlockedAchievements.map(a => (
            <div key={a.id} className="flex items-center gap-3 mb-3 p-3" style={{ background: 'rgba(255,159,10,0.08)', border: '0.5px solid rgba(255,159,10,0.2)', borderRadius: 10 }}>
              <span style={{ fontSize: 20 }}>{a.icon}</span>
              <div className="flex-1">
                <div className="font-orbitron font-bold" style={{ fontSize: 10, color: 'var(--ng-amber)', letterSpacing: '0.5px' }}>{a.title}</div>
                <div className="font-mono" style={{ fontSize: 9, color: 'var(--ng-muted)' }}>{a.description}</div>
              </div>
              <span className="font-orbitron" style={{ fontSize: 9, color: 'var(--ng-amber)' }}>+{a.xpReward}</span>
            </div>
          ))}

          {lockedAchievements.map(a => (
            <div key={a.id} className="flex items-center gap-3 mb-3 p-3" style={{ background: 'var(--ng-surface2)', border: '0.5px solid var(--ng-border)', borderRadius: 10, opacity: 0.4 }}>
              <span style={{ fontSize: 20, filter: 'grayscale(1)' }}>{a.icon}</span>
              <div className="flex-1">
                <div className="font-orbitron font-bold" style={{ fontSize: 10, color: 'var(--ng-muted)', letterSpacing: '0.5px' }}>{a.title}</div>
                <div className="font-mono" style={{ fontSize: 9, color: 'var(--ng-dimmer)' }}>{a.description}</div>
              </div>
              <span className="font-orbitron" style={{ fontSize: 9, color: 'var(--ng-dimmer)' }}>+{a.xpReward}</span>
            </div>
          ))}
        </div>

        {/* Home Clock */}
        <div className="card mb-4" style={{ borderColor: 'rgba(0,212,255,0.2)' }}>
          <div className="font-orbitron mb-3" style={{ fontSize: 9, color: 'var(--ng-cyan)', letterSpacing: '2px' }}>◈ HOME CLOCK</div>
          <div className="flex items-center gap-3 mb-3">
            <span className="font-mono font-bold" style={{ fontSize: 28, color: 'var(--ng-text)', letterSpacing: '2px', lineHeight: 1 }}>{clockParts.time}</span>
            {/* AM / PM dials */}
            <div className="flex flex-col" style={{ gap: 3 }}>
              <span className="font-orbitron font-bold" style={{ fontSize: 9, letterSpacing: '1px', color: clockParts.period === 'AM' ? 'var(--ng-cyan)' : 'var(--ng-dimmer)' }}>AM</span>
              <span className="font-orbitron font-bold" style={{ fontSize: 9, letterSpacing: '1px', color: clockParts.period === 'PM' ? 'var(--ng-amber)' : 'var(--ng-dimmer)' }}>PM</span>
            </div>
            <span className="font-mono" style={{ fontSize: 9, color: 'var(--ng-muted)', marginLeft: 4 }}>{savedTz}</span>
          </div>
          <input
            className="ng-input w-full mb-2"
            placeholder="Search timezone... (e.g. London, Tokyo, New_York)"
            value={tzSearch}
            onChange={e => setTzSearch(e.target.value)}
            style={{ fontSize: 10 }}
          />
          <select
            className="ng-input w-full mb-3"
            value={selectedTz}
            onChange={e => setSelectedTz(e.target.value)}
            style={{ fontSize: 10, height: 36 }}
          >
            {filteredTzs.map(tz => (
              <option key={tz} value={tz}>{tz}</option>
            ))}
          </select>
          {selectedTz !== savedTz && (
            <button
              onClick={handleSaveTz}
              className="font-orbitron w-full mb-2"
              style={{ padding: '10px', fontSize: 11, letterSpacing: '2px', background: 'rgba(0,212,255,0.1)', border: '1px solid var(--ng-cyan)', color: 'var(--ng-cyan)', borderRadius: 8, cursor: 'pointer' }}
            >
              SAVE &amp; RELOAD
            </button>
          )}
          <div className="font-mono" style={{ fontSize: 9, color: 'var(--ng-dimmer)', lineHeight: 1.6 }}>
            Set to your home timezone. Change when travelling — habits reset and quotes update at midnight here.
          </div>
        </div>

        {/* Notification Settings */}
        <NotificationSettings habits={habits} />

        {/* Sync Habits */}
        <div className="card mb-4" style={{ borderColor: 'rgba(0,212,255,0.3)' }}>
          <div className="font-orbitron mb-2" style={{ fontSize: 9, color: 'var(--ng-cyan)', letterSpacing: '2px' }}>🔄 SYNC HABITS</div>
          <div className="font-mono mb-3" style={{ fontSize: 10, color: 'var(--ng-muted)' }}>
            Add any missing habits from the 2027 goals system. Your existing habits are preserved.
          </div>
          <button onClick={onResetHabits} style={{
            width: '100%',
            padding: '10px',
            fontSize: 11,
            fontWeight: 600,
            background: 'rgba(0,212,255,0.12)',
            color: 'var(--ng-cyan)',
            border: '1px solid var(--ng-cyan)',
            borderRadius: 8,
            cursor: 'pointer',
          }}>
            ADD 2027 GOAL HABITS
          </button>
        </div>

        {/* Danger zone */}
        <div className="card mb-4" style={{ borderColor: 'rgba(255,71,87,0.3)' }}>
          <div className="font-orbitron mb-2" style={{ fontSize: 9, color: 'var(--ng-red)', letterSpacing: '2px' }}>⚠ DANGER ZONE</div>
          {!confirmReset ? (
            <button onClick={() => setConfirmReset(true)} className="btn-red" style={{ width: '100%' }}>RESET ALL DATA</button>
          ) : (
            <div>
              <div className="font-mono mb-3" style={{ fontSize: 11, color: 'var(--ng-red)' }}>This will erase ALL data permanently. There is no undo.</div>
              <div className="flex gap-2">
                <button onClick={onResetData} className="btn-red" style={{ flex: 1 }}>CONFIRM RESET</button>
                <button onClick={() => setConfirmReset(false)} className="btn-green" style={{ flex: 1 }}>CANCEL</button>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
