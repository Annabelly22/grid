'use client';
import { GridProvider, useGridContext } from '../contexts/GridContext';
import GridLogo from '../components/GridLogo';
import Dashboard from '../components/Dashboard';
import HabitsTab from '../components/HabitsTab';
import MissionsTab from '../components/MissionsTab';
import BodyTab from '../components/BodyTab';
import CoachTab from '../components/CoachTab';
import ProfileTab from '../components/ProfileTab';
import MealPlanTab from '../components/MealPlanTab';
import StormTab from '../components/StormTab';
import ErrorBoundary from '../components/ErrorBoundary';
import LevelUpModal from '../components/LevelUpModal';
import NowStrip from '../components/NowStrip';

type Tab = 'dashboard' | 'habits' | 'missions' | 'body' | 'coach' | 'profile' | 'meals' | 'storm';

const BASE_NAV: { id: Tab; icon: string; label: string }[] = [
  { id: 'dashboard', icon: '⬡', label: 'HUB' },
  { id: 'meals',     icon: '🍽️', label: 'MEALS' },
  { id: 'coach',     icon: '⚡', label: 'GODWILL' },
  { id: 'body',      icon: '❋', label: 'BODY' },
  { id: 'profile',   icon: '▣', label: 'PROFILE' },
];

const STORM_NAV: { id: Tab; icon: string; label: string }[] = [
  { id: 'storm',     icon: '⛈️', label: 'STORM' },
  { id: 'dashboard', icon: '⬡', label: 'HUB' },
  { id: 'meals',     icon: '🍽️', label: 'MEALS' },
  { id: 'coach',     icon: '⚡', label: 'GODWILL' },
  { id: 'profile',   icon: '▣', label: 'PROFILE' },
];

function App() {
  const {
    tab, setTab, profile, habits, missions, achievements, tradeJournal, dailyPriorities,
    theme, toasts, xpPopups, levelUpEvent, mounted, onboarded, onboardName,
    isSyncing, pendingDelete, undoDelete, stormActive,
    setOnboardName, handleOnboard, handleCompleteHabit, handleUncompleteHabit,
    handleAddHabit, handleDeleteHabit, handleEditHabit, handleCompleteMission,
    handleFocusMinutes, handleToggleTheme, handleUpdateCodename, handleResetData, handleResetHabits,
    handleToggleFavorite, handleReorderHabits, handleLinkHabits, clearLevelUp,
    handleLogTrade, handleUpdateTrade, handleDeleteTradeSession, handleSetPriorities,
    enterStormMode, exitStormMode, syncNow,
  } = useGridContext();

  if (!mounted || !profile) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--ng-bg)' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
          <GridLogo variant="lockup" size={56} />
          <div className="loader-dots" style={{ display: 'flex', gap: 8 }}><span /><span /><span /></div>
          <div className="font-mono" style={{ fontSize: 11, color: '#6A6A8A', letterSpacing: '2px' }}>INITIALIZING SYSTEM...</div>
        </div>
      </div>
    );
  }

  if (!onboarded) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, background: 'var(--ng-bg)' }}>
        <div style={{ width: '100%', maxWidth: 360 }} className="fade-in">
          <div style={{ textAlign: 'center', marginBottom: 32, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
            <GridLogo variant="lockup" size={56} />
            <div className="font-mono" style={{ fontSize: 11, color: '#6A6A8A', letterSpacing: '2px' }}>YOUR SOVEREIGN LIFE OPERATING SYSTEM</div>
          </div>
          <div className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <div className="font-orbitron" style={{ fontSize: 10, color: '#00D4FF', letterSpacing: '2px', marginBottom: 8 }}>ENTER CODENAME</div>
              <input className="ng-input" placeholder="YOUR OPERATIVE NAME..." value={onboardName} onChange={e => setOnboardName(e.target.value.toUpperCase())} onKeyDown={e => e.key === 'Enter' && handleOnboard()} maxLength={16} autoFocus />
            </div>
            <div style={{ padding: 12, background: 'var(--ng-bg)', border: '1px solid #2A2A3A' }}>
              <div className="font-mono" style={{ fontSize: 11, color: '#6A6A8A', lineHeight: 1.9 }}>
                ◆ Build daily habits. Earn XP.<br />
                ◈ Complete missions. Level up.<br />
                ❋ Cycle-synced supplement stack.<br />
                ⚡ AI coach GODWILL.<br />
                ▣ Reach LEGEND rank.
              </div>
            </div>
            <button className="btn-green-solid" onClick={handleOnboard}>INITIALIZE GRID</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--ng-bg)', display: 'flex' }}>
      {/* Desktop sidebar */}
      <nav className="desktop-sidebar">
        <div style={{ padding: '24px 20px 28px' }}>
          <GridLogo variant="lockup" size={36} />
        </div>
        {(stormActive ? STORM_NAV : BASE_NAV).map(item => (
          <button key={item.id} onClick={() => setTab(item.id)}
            style={{
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '13px 20px', width: '100%',
              background: tab === item.id ? (item.id === 'storm' ? 'rgba(0,212,255,0.08)' : 'rgba(48,209,88,0.08)') : 'transparent',
              borderLeft: `3px solid ${tab === item.id ? (item.id === 'storm' ? 'var(--ng-cyan)' : 'var(--ng-green)') : 'transparent'}`,
              borderTop: 'none', borderRight: 'none', borderBottom: 'none',
              color: tab === item.id ? (item.id === 'storm' ? 'var(--ng-cyan)' : 'var(--ng-green)') : 'var(--ng-muted)',
              cursor: 'pointer', fontSize: 13, fontWeight: 600,
            }}>
            <span style={{ fontSize: 15 }}>{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>

      {/* Main content */}
      <div className="main-content">
        {xpPopups.map(popup => (
          <div key={popup.id} className="font-orbitron" style={{ position: 'fixed', top: '45%', left: '50%', transform: 'translateX(-50%)', color: '#FFB800', fontSize: 22, fontWeight: 900, letterSpacing: '2px', textShadow: '0 0 10px rgba(255,184,0,0.8)', animation: 'slideUp 1.8s ease forwards', pointerEvents: 'none', zIndex: 60 }}>
            +{popup.amount} XP
          </div>
        ))}
        <div style={{ position: 'fixed', top: 16, left: '50%', transform: 'translateX(-50%)', width: '100%', maxWidth: 480, padding: '0 16px', zIndex: 50, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {toasts.map(t => (
            <div key={t.id} className="achievement-popup">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: 24 }}>{t.achievement.icon}</span>
                <div>
                  <div className="font-orbitron" style={{ fontSize: 9, color: '#FFB800', letterSpacing: '1px' }}>ACHIEVEMENT UNLOCKED</div>
                  <div className="font-orbitron" style={{ fontSize: 13, color: '#E8E8F0', fontWeight: 900, letterSpacing: '1px' }}>{t.achievement.title}</div>
                  <div className="font-mono" style={{ fontSize: 10, color: '#6A6A8A' }}>{t.achievement.description} · +{t.achievement.xpReward} XP</div>
                </div>
              </div>
            </div>
          ))}
          {/* Undo delete toast */}
          {pendingDelete && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              padding: '12px 16px',
              background: 'rgba(255,71,87,0.15)',
              border: '1px solid rgba(255,71,87,0.4)',
              borderRadius: 12,
              backdropFilter: 'blur(8px)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 16 }}>{pendingDelete.habit.icon}</span>
                <div className="font-mono" style={{ fontSize: 11, color: 'var(--ng-text)' }}>
                  &quot;{pendingDelete.habit.name}&quot; deleted
                </div>
              </div>
              <button
                onClick={undoDelete}
                className="font-orbitron"
                style={{
                  padding: '6px 14px',
                  fontSize: 10,
                  letterSpacing: '1px',
                  background: 'var(--ng-red)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 6,
                  cursor: 'pointer',
                }}
              >
                UNDO
              </button>
            </div>
          )}
        </div>
        {/* Level Up Modal */}
        {levelUpEvent && (
          <LevelUpModal newLevel={levelUpEvent.newLevel} onClose={clearLevelUp} />
        )}

        {/* Sync indicator */}
        {isSyncing && (
          <div style={{
            position: 'fixed',
            top: 8,
            right: 16,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '4px 10px',
            background: 'rgba(0,212,255,0.15)',
            border: '1px solid rgba(0,212,255,0.3)',
            borderRadius: 20,
            zIndex: 60,
          }}>
            <div style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: 'var(--ng-cyan)',
              animation: 'pulse 1s infinite',
            }} />
            <span className="font-mono" style={{ fontSize: 9, color: 'var(--ng-cyan)' }}>SYNCING</span>
          </div>
        )}

        {/* Mobile header with logo + NOW strip - Hub only */}
        {tab === 'dashboard' && (
          <div style={{ paddingTop: 'max(12px, env(safe-area-inset-top, 12px))' }}>
            <div className="mobile-header" style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '8px 16px 4px',
            }}>
              <GridLogo variant="lockup" size={28} />
              <div className="font-mono" style={{ fontSize: 10, color: 'var(--ng-muted)' }}>
                {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
              </div>
            </div>
            <NowStrip />
          </div>
        )}

        {tab === 'dashboard' && <Dashboard profile={profile} habits={habits} onNavigate={t => setTab(t as Tab)} onCompleteHabit={handleCompleteHabit} dailyPriorities={dailyPriorities} onSetPriorities={handleSetPriorities} theme={theme} onToggleTheme={handleToggleTheme} achievements={achievements} missions={missions} onUpdateCodename={handleUpdateCodename} onResetData={handleResetData} onCompleteMission={handleCompleteMission} onEnterStormMode={enterStormMode} />}
        {tab === 'habits'    && <HabitsTab habits={habits} onCompleteHabit={handleCompleteHabit} onUncompleteHabit={handleUncompleteHabit} onAddHabit={handleAddHabit} onDeleteHabit={handleDeleteHabit} onEditHabit={handleEditHabit} onToggleFavorite={handleToggleFavorite} onReorderHabits={handleReorderHabits} onLinkHabits={handleLinkHabits} />}
        {tab === 'body'      && <BodyTab onNavigateToHabits={() => setTab('habits')} />}
        {tab === 'coach'     && <CoachTab profile={profile} habits={habits} onFocusMinutes={handleFocusMinutes} tradeJournal={tradeJournal} onLogTrade={handleLogTrade} onUpdateTrade={handleUpdateTrade} onDeleteTradeSession={handleDeleteTradeSession} />}
        {tab === 'profile'   && <ProfileTab profile={profile} habits={habits} achievements={achievements} missions={missions} theme={theme} onUpdateCodename={handleUpdateCodename} onToggleTheme={handleToggleTheme} onResetData={handleResetData} onResetHabits={handleResetHabits} onCompleteMission={handleCompleteMission} />}
        {tab === 'meals'     && <div className="content-area" style={{ paddingBottom: 80 }}><MealPlanTab /></div>}
        {tab === 'storm'     && <StormTab onExit={exitStormMode} triggerSync={syncNow} />}

        {/* Mobile bottom nav */}
        <nav className="bottom-nav">
          {(stormActive ? STORM_NAV : BASE_NAV).map(item => (
            <button key={item.id} onClick={() => setTab(item.id)} className={`nav-item ${tab === item.id ? 'active' : ''} ${item.id === 'storm' ? 'storm-nav' : ''}`}>
              <span className="nav-icon" style={{ fontSize: 15 }}>{item.icon}</span>
              <span className="nav-label">{item.label}</span>
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <ErrorBoundary>
      <GridProvider>
        <App />
      </GridProvider>
    </ErrorBoundary>
  );
}
