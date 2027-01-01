'use client';
import { useState, useMemo } from 'react';
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, useSortable, arrayMove } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Habit, HabitCategory, HabitStack, CATEGORY_COLORS } from '../lib/gameStore';
import { getTodayStr } from '../lib/time';
import DailyStack from './DailyStack';
import HabitHeatmap from './HabitHeatmap';
import WeeklyScorecard from './WeeklyScorecard';

type HabitEditFields = Pick<Habit, 'name' | 'category' | 'icon' | 'xpReward' | 'weeklyTarget' | 'reminderTime' | 'identity' | 'linkedHabits' | 'inProtocol' | 'stack' | 'scheduledTime'>;

type ViewMode = 'stack' | 'list' | 'stats';
type HabitFilter = 'all' | 'daily' | 'weekly';

interface Props {
  habits: Habit[];
  onCompleteHabit: (id: string) => void;
  onUncompleteHabit: (id: string) => void;
  onAddHabit: (data: Omit<Habit, 'id' | 'streak' | 'completedToday' | 'lastCompleted' | 'totalCompletions' | 'createdAt' | 'weeklyCompletions'>) => void;
  onDeleteHabit: (id: string) => void;
  onEditHabit: (id: string, updates: HabitEditFields) => void;
  onToggleFavorite: (id: string) => void;
  onReorderHabits: (reordered: Habit[]) => void;
  onLinkHabits?: (habitId: string, linkedHabitIds: string[]) => void;
}

const CATEGORY_OPTIONS: { value: HabitCategory; label: string }[] = [
  { value: 'body', label: 'BODY' },
  { value: 'mind', label: 'MIND' },
  { value: 'trade', label: 'TRADE' },
  { value: 'build', label: 'BUILD' },
  { value: 'spirit', label: 'SPIRIT' },
  { value: 'recovery', label: 'RECOVERY' },
];

export default function HabitsTab({ habits, onCompleteHabit, onUncompleteHabit, onAddHabit, onDeleteHabit, onEditHabit, onToggleFavorite, onReorderHabits }: Props) {
  const [viewMode, setViewMode] = useState<ViewMode>('stack');
  const [habitFilter, setHabitFilter] = useState<HabitFilter>('all');
  const [showAdd, setShowAdd] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);

  // Form state
  const [name, setName] = useState('');
  const [category, setCategory] = useState<HabitCategory>('body');
  const [icon, setIcon] = useState('⚡');
  const [xp, setXp] = useState(30);
  const [identity, setIdentity] = useState('');
  const [weeklyTarget, setWeeklyTarget] = useState<number | undefined>(undefined);
  const [inProtocol, setInProtocol] = useState(true);
  const [stack, setStack] = useState<HabitStack>('morning');
  const [scheduledTime, setScheduledTime] = useState<string>('');

  const dayOfWeek = new Date().getDay();

  // Filter habits based on selection
  const filteredHabits = useMemo(() => {
    if (habitFilter === 'daily') return habits.filter(h => !h.weeklyTarget);
    if (habitFilter === 'weekly') return habits.filter(h => h.weeklyTarget);
    return habits;
  }, [habits, habitFilter]);

  const completedCount = filteredHabits.filter(h => h.completedToday).length;
  const totalCount = filteredHabits.length;

  // Count for badges
  const dailyCount = habits.filter(h => !h.weeklyTarget).length;
  const weeklyCount = habits.filter(h => h.weeklyTarget).length;

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  const resetForm = () => {
    setName('');
    setCategory('body');
    setIcon('⚡');
    setXp(30);
    setIdentity('');
    setWeeklyTarget(undefined);
    setInProtocol(true);
    setStack('morning');
    setScheduledTime('');
    setShowAdd(false);
    setEditingHabit(null);
  };

  const handleAdd = () => {
    if (!name.trim()) return;
    onAddHabit({
      name: name.trim(),
      category,
      icon,
      xpReward: xp,
      identity: identity.trim() || undefined,
      weeklyTarget,
      inProtocol,
      stack: inProtocol ? stack : undefined,
      scheduledTime: inProtocol && scheduledTime ? scheduledTime : undefined,
    });
    resetForm();
  };

  const handleEdit = () => {
    if (!editingHabit || !name.trim()) return;
    onEditHabit(editingHabit.id, {
      name: name.trim(),
      category,
      icon,
      xpReward: xp,
      identity: identity.trim() || undefined,
      weeklyTarget,
      inProtocol,
      stack: inProtocol ? stack : undefined,
      scheduledTime: inProtocol && scheduledTime ? scheduledTime : undefined,
      reminderTime: editingHabit.reminderTime,
      linkedHabits: editingHabit.linkedHabits,
    });
    resetForm();
  };

  const openEdit = (habit: Habit) => {
    setEditingHabit(habit);
    setName(habit.name);
    setCategory(habit.category);
    setIcon(habit.icon);
    setXp(habit.xpReward);
    setIdentity(habit.identity || '');
    setWeeklyTarget(habit.weeklyTarget);
    setInProtocol(habit.inProtocol ?? true);
    setStack(habit.stack || 'morning');
    setScheduledTime(habit.scheduledTime || '');
    setShowAdd(true);
  };

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const ids = habits.map(h => h.id);
    const oldIndex = ids.indexOf(active.id as string);
    const newIndex = ids.indexOf(over.id as string);
    if (oldIndex === -1 || newIndex === -1) return;
    onReorderHabits(arrayMove(habits, oldIndex, newIndex));
  }

  return (
    <div className="content-area" style={{ paddingBottom: 80 }}>
      {/* Header */}
      <div className="px-4 pt-4 pb-3" style={{ borderBottom: '0.5px solid var(--ng-border)' }}>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="font-orbitron font-bold" style={{ fontSize: 16, color: 'var(--ng-cyan)' }}>HABITS</h2>
            <div className="font-mono" style={{ fontSize: 11, color: 'var(--ng-muted)' }}>
              {completedCount}/{totalCount} complete
            </div>
          </div>
          <button
            onClick={() => { resetForm(); setShowAdd(true); }}
            style={{
              padding: '8px 14px',
              fontSize: 11,
              fontWeight: 600,
              background: 'var(--ng-green)',
              color: '#000',
              border: 'none',
              borderRadius: 8,
              cursor: 'pointer',
            }}
          >
            + ADD
          </button>
        </div>

        {/* View Toggle */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
          {(['stack', 'list', 'stats'] as ViewMode[]).map(mode => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              style={{
                flex: 1,
                padding: '8px 12px',
                fontSize: 10,
                fontWeight: 600,
                letterSpacing: '1px',
                background: viewMode === mode ? 'rgba(0,212,255,0.12)' : 'transparent',
                color: viewMode === mode ? 'var(--ng-cyan)' : 'var(--ng-muted)',
                border: `1px solid ${viewMode === mode ? 'var(--ng-cyan)' : 'var(--ng-border)'}`,
                borderRadius: 8,
                cursor: 'pointer',
              }}
            >
              {mode === 'stack' ? '📋 TODAY' : mode === 'list' ? '☰ ALL' : '📊 STATS'}
            </button>
          ))}
        </div>

        {/* Habit Filter (Daily/Weekly) */}
        <div style={{ display: 'flex', gap: 6 }}>
          {(['all', 'daily', 'weekly'] as HabitFilter[]).map(filter => (
            <button
              key={filter}
              onClick={() => setHabitFilter(filter)}
              style={{
                flex: 1,
                padding: '6px 10px',
                fontSize: 9,
                fontWeight: 600,
                letterSpacing: '0.5px',
                background: habitFilter === filter ? 'rgba(48,209,88,0.12)' : 'transparent',
                color: habitFilter === filter ? 'var(--ng-green)' : 'var(--ng-dimmer)',
                border: `1px solid ${habitFilter === filter ? 'var(--ng-green)' : 'var(--ng-border)'}`,
                borderRadius: 6,
                cursor: 'pointer',
              }}
            >
              {filter === 'all' ? `ALL (${habits.length})` : filter === 'daily' ? `DAILY (${dailyCount})` : `WEEKLY (${weeklyCount})`}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 pt-4">
        {/* Add/Edit Form */}
        {showAdd && (
          <div className="card mb-4" style={{ borderColor: 'rgba(0,212,255,0.3)' }}>
            <div className="font-orbitron mb-3" style={{ fontSize: 10, color: 'var(--ng-cyan)', letterSpacing: '1px' }}>
              {editingHabit ? 'EDIT HABIT' : 'NEW HABIT'}
            </div>

            {/* Icon + Name */}
            <div className="flex gap-2 mb-3">
              <input
                className="ng-input"
                style={{ width: 50, textAlign: 'center', fontSize: 18, padding: 8 }}
                value={icon}
                onChange={e => setIcon(e.target.value)}
                placeholder="⚡"
              />
              <input
                className="ng-input flex-1"
                placeholder="Habit name..."
                value={name}
                onChange={e => setName(e.target.value)}
              />
            </div>

            {/* Category + XP */}
            <div className="flex gap-2 mb-3">
              <select
                className="ng-select flex-1"
                value={category}
                onChange={e => setCategory(e.target.value as HabitCategory)}
              >
                {CATEGORY_OPTIONS.map(c => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
              <div className="flex items-center gap-2">
                <span className="font-mono" style={{ fontSize: 10, color: 'var(--ng-muted)' }}>XP</span>
                <input
                  type="number"
                  className="ng-input"
                  style={{ width: 60 }}
                  value={xp}
                  onChange={e => setXp(Number(e.target.value))}
                  min={5}
                  max={100}
                />
              </div>
            </div>

            {/* Weekly target */}
            <div className="flex items-center gap-3 mb-3">
              <span className="font-mono" style={{ fontSize: 10, color: 'var(--ng-muted)' }}>Weekly target:</span>
              <div className="flex gap-1">
                {[undefined, 1, 2, 3, 4, 5, 6, 7].map(t => (
                  <button
                    key={t ?? 'daily'}
                    onClick={() => setWeeklyTarget(t)}
                    style={{
                      padding: '4px 8px',
                      fontSize: 10,
                      border: `1px solid ${weeklyTarget === t ? 'var(--ng-cyan)' : 'var(--ng-border)'}`,
                      background: weeklyTarget === t ? 'rgba(0,212,255,0.12)' : 'transparent',
                      color: weeklyTarget === t ? 'var(--ng-cyan)' : 'var(--ng-muted)',
                      borderRadius: 4,
                      cursor: 'pointer',
                    }}
                  >
                    {t ?? 'Daily'}
                  </button>
                ))}
              </div>
            </div>

            {/* Protocol/Reserve toggle */}
            <div className="flex items-center gap-3 mb-3">
              <div className="flex gap-1">
                <button
                  onClick={() => setInProtocol(true)}
                  style={{
                    padding: '6px 14px',
                    fontSize: 10,
                    fontWeight: 600,
                    border: `1px solid ${inProtocol ? 'var(--ng-green)' : 'var(--ng-border)'}`,
                    background: inProtocol ? 'var(--ng-green)' : 'transparent',
                    color: inProtocol ? '#000' : 'var(--ng-muted)',
                    borderRadius: 6,
                    cursor: 'pointer',
                  }}
                >
                  ✓ PROTOCOL
                </button>
                <button
                  onClick={() => setInProtocol(false)}
                  style={{
                    padding: '6px 14px',
                    fontSize: 10,
                    fontWeight: 600,
                    border: `1px solid ${!inProtocol ? 'var(--ng-amber)' : 'var(--ng-border)'}`,
                    background: !inProtocol ? 'rgba(255,184,0,0.15)' : 'transparent',
                    color: !inProtocol ? 'var(--ng-amber)' : 'var(--ng-muted)',
                    borderRadius: 6,
                    cursor: 'pointer',
                  }}
                >
                  RESERVE
                </button>
              </div>
              <span className="font-mono" style={{ fontSize: 9, color: 'var(--ng-dimmer)' }}>
                {inProtocol ? 'Shows in daily stack' : 'Available but not scheduled'}
              </span>
            </div>

            {/* Stack and time - only show if in protocol */}
            {inProtocol && (
              <>
                <div className="flex items-center gap-3 mb-3">
                  <span className="font-mono" style={{ fontSize: 10, color: 'var(--ng-muted)' }}>Stack:</span>
                  <div className="flex gap-1">
                    {(['morning', 'work', 'evening', 'weekly'] as HabitStack[]).map(s => (
                      <button
                        key={s}
                        onClick={() => setStack(s)}
                        style={{
                          padding: '4px 10px',
                          fontSize: 9,
                          border: `1px solid ${stack === s ? 'var(--ng-cyan)' : 'var(--ng-border)'}`,
                          background: stack === s ? 'rgba(0,212,255,0.12)' : 'transparent',
                          color: stack === s ? 'var(--ng-cyan)' : 'var(--ng-muted)',
                          borderRadius: 4,
                          cursor: 'pointer',
                        }}
                      >
                        {s === 'morning' ? '🌅 AM' : s === 'work' ? '💼 WORK' : s === 'evening' ? '🌙 PM' : '📅 WEEKLY'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-3 mb-3">
                  <span className="font-mono" style={{ fontSize: 10, color: 'var(--ng-muted)' }}>Time:</span>
                  <input
                    type="time"
                    className="ng-input"
                    value={scheduledTime}
                    onChange={e => setScheduledTime(e.target.value)}
                    style={{ width: 100, fontSize: 12 }}
                  />
                  {scheduledTime && (
                    <button
                      onClick={() => setScheduledTime('')}
                      style={{
                        padding: '4px 8px',
                        fontSize: 9,
                        background: 'transparent',
                        color: 'var(--ng-red)',
                        border: '1px solid var(--ng-red)',
                        borderRadius: 4,
                        cursor: 'pointer',
                      }}
                    >
                      CLEAR
                    </button>
                  )}
                  <span className="font-mono" style={{ fontSize: 9, color: 'var(--ng-dimmer)' }}>
                    Optional
                  </span>
                </div>
              </>
            )}

            {/* Identity statement */}
            <div className="mb-3">
              <div className="font-mono mb-1" style={{ fontSize: 9, color: 'var(--ng-purple)' }}>
                IDENTITY: "I am someone who..."
              </div>
              <input
                className="ng-input"
                placeholder="exercises every day, reads daily..."
                value={identity}
                onChange={e => setIdentity(e.target.value)}
                style={{ fontSize: 12 }}
              />
            </div>

            {/* Buttons */}
            <div className="flex gap-2">
              <button
                onClick={editingHabit ? handleEdit : handleAdd}
                style={{
                  flex: 1,
                  padding: '10px',
                  fontSize: 11,
                  fontWeight: 600,
                  background: 'var(--ng-green)',
                  color: '#000',
                  border: 'none',
                  borderRadius: 8,
                  cursor: 'pointer',
                }}
              >
                {editingHabit ? 'SAVE' : 'ADD HABIT'}
              </button>
              <button
                onClick={resetForm}
                style={{
                  padding: '10px 16px',
                  fontSize: 11,
                  fontWeight: 600,
                  background: 'transparent',
                  color: 'var(--ng-red)',
                  border: '1px solid var(--ng-red)',
                  borderRadius: 8,
                  cursor: 'pointer',
                }}
              >
                CANCEL
              </button>
            </div>
          </div>
        )}

        {/* Stack View */}
        {viewMode === 'stack' && (
          <DailyStack
            habits={filteredHabits}
            onCompleteHabit={onCompleteHabit}
            onEditHabit={openEdit}
            dayOfWeek={dayOfWeek}
          />
        )}

        {/* List View */}
        {viewMode === 'list' && (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={filteredHabits.map(h => h.id)} strategy={verticalListSortingStrategy}>
              {filteredHabits.map(habit => (
                <SortableHabitRow
                  key={habit.id}
                  habit={habit}
                  onComplete={onCompleteHabit}
                  onUncomplete={onUncompleteHabit}
                  onEdit={() => openEdit(habit)}
                  onDelete={() => onDeleteHabit(habit.id)}
                  onToggleFavorite={() => onToggleFavorite(habit.id)}
                />
              ))}
            </SortableContext>
          </DndContext>
        )}

        {/* Stats View */}
        {viewMode === 'stats' && (
          <div>
            <div className="mb-4">
              <HabitHeatmap />
            </div>
            <div className="mb-4">
              <WeeklyScorecard habits={filteredHabits} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Sortable Habit Row for List View
function SortableHabitRow({ habit, onComplete, onUncomplete, onEdit, onDelete, onToggleFavorite }: {
  habit: Habit;
  onComplete: (id: string) => void;
  onUncomplete: (id: string) => void;
  onEdit: () => void;
  onDelete: () => void;
  onToggleFavorite: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: habit.id });
  const [showMenu, setShowMenu] = useState(false);
  const color = CATEGORY_COLORS[habit.category];

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className="mb-2">
      <div style={{
        background: 'var(--ng-surface)',
        border: `1px solid ${habit.completedToday ? `${color}44` : 'var(--ng-border)'}`,
        borderLeft: `3px solid ${color}`,
        borderRadius: 12,
        overflow: 'hidden',
      }}>
        <div className="flex items-center gap-3 p-3">
          {/* Drag handle */}
          <span {...attributes} {...listeners} style={{ color: 'var(--ng-dimmer)', cursor: 'grab', touchAction: 'none' }}>⠿</span>

          {/* Checkbox */}
          <button
            onClick={() => habit.completedToday ? onUncomplete(habit.id) : onComplete(habit.id)}
            style={{
              width: 24,
              height: 24,
              border: `2px solid ${habit.completedToday ? color : 'var(--ng-border)'}`,
              borderRadius: 6,
              background: habit.completedToday ? color : 'transparent',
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
          <span style={{ fontSize: 16 }}>{habit.icon}</span>

          {/* Content */}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="font-mono" style={{
              fontSize: 11,
              color: habit.completedToday ? 'var(--ng-muted)' : 'var(--ng-text)',
              textDecoration: habit.completedToday ? 'line-through' : 'none',
            }}>
              {habit.name}
            </div>
            <div className="flex items-center gap-2 mt-1">
              <span className="font-orbitron" style={{ fontSize: 8, color, letterSpacing: '0.5px' }}>
                {habit.category.toUpperCase()}
              </span>
              <span className="font-orbitron" style={{ fontSize: 8, color: 'var(--ng-amber)' }}>
                +{habit.xpReward}
              </span>
              {habit.weeklyTarget && (
                <span className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)' }}>
                  {habit.weeklyCompletions}/{habit.weeklyTarget}×wk
                </span>
              )}
              {habit.streak > 0 && (
                <span className="font-mono" style={{ fontSize: 8, color: 'var(--ng-amber)' }}>
                  🔥{habit.streak}
                </span>
              )}
            </div>
          </div>

          {/* Favorite */}
          <button onClick={onToggleFavorite} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, color: habit.favorited ? '#FFD700' : 'var(--ng-dimmer)' }}>
            {habit.favorited ? '★' : '☆'}
          </button>

          {/* Menu */}
          <button onClick={() => setShowMenu(!showMenu)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, color: 'var(--ng-muted)' }}>⋯</button>
        </div>

        {/* Expanded Menu */}
        {showMenu && (
          <div style={{ padding: '12px', borderTop: '1px solid var(--ng-border)' }}>
            {/* Identity */}
            {habit.identity && (
              <div style={{
                padding: '8px 10px',
                marginBottom: 10,
                background: 'rgba(191,0,255,0.08)',
                borderRadius: 8,
                border: '1px solid rgba(191,0,255,0.2)',
              }}>
                <div className="font-orbitron" style={{ fontSize: 8, color: 'var(--ng-purple)', letterSpacing: '0.5px', marginBottom: 2 }}>
                  IDENTITY
                </div>
                <div className="font-mono" style={{ fontSize: 10, color: 'var(--ng-text)', fontStyle: 'italic' }}>
                  "I am someone who {habit.identity}"
                </div>
              </div>
            )}

            {/* Stats */}
            <div className="font-mono mb-3" style={{ fontSize: 9, color: 'var(--ng-muted)' }}>
              {habit.totalCompletions} total completions · Created {new Date(habit.createdAt).toLocaleDateString()}
            </div>

            {/* Actions */}
            <div className="flex gap-2">
              <button
                onClick={onEdit}
                style={{
                  flex: 1,
                  padding: '8px',
                  fontSize: 10,
                  fontWeight: 600,
                  background: 'transparent',
                  color: 'var(--ng-cyan)',
                  border: '1px solid var(--ng-cyan)',
                  borderRadius: 6,
                  cursor: 'pointer',
                }}
              >
                EDIT
              </button>
              <button
                onClick={onDelete}
                style={{
                  flex: 1,
                  padding: '8px',
                  fontSize: 10,
                  fontWeight: 600,
                  background: 'transparent',
                  color: 'var(--ng-red)',
                  border: '1px solid var(--ng-red)',
                  borderRadius: 6,
                  cursor: 'pointer',
                }}
              >
                DELETE
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
