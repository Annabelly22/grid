'use client';
import { useState, useMemo } from 'react';
import { Habit, CATEGORY_COLORS } from '../lib/gameStore';

interface Props {
  habits: Habit[];
  onLinkHabits: (habitId: string, linkedHabitIds: string[]) => void;
}

export default function HabitStackBuilder({ habits, onLinkHabits }: Props) {
  const [selectedHabit, setSelectedHabit] = useState<string | null>(null);
  const [showBuilder, setShowBuilder] = useState(false);

  // Find habit stacks (chains of linked habits)
  const stacks = useMemo(() => {
    const chains: Habit[][] = [];
    const visited = new Set<string>();

    // Find habits that start a chain (not linked from any other habit)
    const linkedToSet = new Set<string>();
    for (const h of habits) {
      for (const linked of h.linkedHabits || []) {
        linkedToSet.add(linked);
      }
    }

    // Build chains starting from unlinked habits
    for (const habit of habits) {
      if (visited.has(habit.id) || linkedToSet.has(habit.id)) continue;
      if (!habit.linkedHabits?.length) continue;

      const chain: Habit[] = [habit];
      visited.add(habit.id);
      let current = habit;

      while (current.linkedHabits?.length) {
        const nextId = current.linkedHabits[0];
        const next = habits.find(h => h.id === nextId);
        if (!next || visited.has(next.id)) break;
        chain.push(next);
        visited.add(next.id);
        current = next;
      }

      if (chain.length > 1) {
        chains.push(chain);
      }
    }

    return chains;
  }, [habits]);

  const selectedHabitData = habits.find(h => h.id === selectedHabit);
  const availableToLink = habits.filter(h =>
    h.id !== selectedHabit &&
    !selectedHabitData?.linkedHabits?.includes(h.id)
  );

  const handleAddLink = (targetId: string) => {
    if (!selectedHabit) return;
    const current = selectedHabitData?.linkedHabits || [];
    onLinkHabits(selectedHabit, [...current, targetId]);
  };

  const handleRemoveLink = (targetId: string) => {
    if (!selectedHabit) return;
    const current = selectedHabitData?.linkedHabits || [];
    onLinkHabits(selectedHabit, current.filter(id => id !== targetId));
  };

  return (
    <div className="card" style={{ borderColor: 'rgba(191,0,255,0.2)' }}>
      <div className="flex items-center justify-between mb-3">
        <div className="font-orbitron" style={{ fontSize: 9, color: 'var(--ng-purple)', letterSpacing: '2px' }}>
          HABIT STACKING
        </div>
        <button
          onClick={() => setShowBuilder(!showBuilder)}
          className="font-orbitron"
          style={{
            padding: '4px 10px',
            fontSize: 9,
            border: '1px solid var(--ng-purple)',
            color: 'var(--ng-purple)',
            background: showBuilder ? 'rgba(191,0,255,0.12)' : 'transparent',
            borderRadius: 6,
            cursor: 'pointer',
            letterSpacing: '1px',
          }}
        >
          {showBuilder ? 'DONE' : 'BUILD STACK'}
        </button>
      </div>

      {/* Explanation */}
      <div className="font-mono mb-4" style={{ fontSize: 10, color: 'var(--ng-muted)', lineHeight: 1.5 }}>
        "After I [CURRENT HABIT], I will [NEXT HABIT]."
        <br />
        Link habits together to build automatic chains.
      </div>

      {/* Current Stacks */}
      {stacks.length > 0 && (
        <div className="mb-4">
          <div className="font-orbitron mb-2" style={{ fontSize: 8, color: 'var(--ng-muted)', letterSpacing: '1px' }}>
            YOUR STACKS
          </div>
          {stacks.map((stack, i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 12px',
                background: 'rgba(191,0,255,0.06)',
                border: '1px solid rgba(191,0,255,0.2)',
                borderRadius: 8,
                marginBottom: 8,
                overflowX: 'auto',
              }}
            >
              {stack.map((habit, j) => (
                <div key={habit.id} style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                  <div
                    style={{
                      padding: '4px 8px',
                      background: `${CATEGORY_COLORS[habit.category]}15`,
                      border: `1px solid ${CATEGORY_COLORS[habit.category]}44`,
                      borderRadius: 6,
                    }}
                  >
                    <span style={{ fontSize: 12, marginRight: 4 }}>{habit.icon}</span>
                    <span className="font-mono" style={{ fontSize: 9, color: 'var(--ng-text)' }}>
                      {habit.name.slice(0, 20)}{habit.name.length > 20 ? '...' : ''}
                    </span>
                  </div>
                  {j < stack.length - 1 && (
                    <span style={{ color: 'var(--ng-purple)', fontSize: 14 }}>→</span>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {stacks.length === 0 && !showBuilder && (
        <div className="text-center py-4">
          <div className="font-mono" style={{ fontSize: 11, color: 'var(--ng-dimmer)' }}>
            No stacks yet. Click "BUILD STACK" to link habits together.
          </div>
        </div>
      )}

      {/* Stack Builder */}
      {showBuilder && (
        <div style={{ borderTop: '1px solid var(--ng-border)', paddingTop: 12 }}>
          <div className="font-orbitron mb-3" style={{ fontSize: 8, color: 'var(--ng-muted)', letterSpacing: '1px' }}>
            SELECT A HABIT TO START
          </div>

          {/* Habit selector */}
          <div className="flex flex-wrap gap-2 mb-4">
            {habits.map(habit => (
              <button
                key={habit.id}
                onClick={() => setSelectedHabit(selectedHabit === habit.id ? null : habit.id)}
                style={{
                  padding: '6px 10px',
                  background: selectedHabit === habit.id ? `${CATEGORY_COLORS[habit.category]}22` : 'transparent',
                  border: `1px solid ${selectedHabit === habit.id ? CATEGORY_COLORS[habit.category] : 'var(--ng-border)'}`,
                  borderRadius: 6,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <span style={{ fontSize: 12 }}>{habit.icon}</span>
                <span className="font-mono" style={{
                  fontSize: 9,
                  color: selectedHabit === habit.id ? 'var(--ng-text)' : 'var(--ng-muted)',
                }}>
                  {habit.name.slice(0, 15)}{habit.name.length > 15 ? '...' : ''}
                </span>
              </button>
            ))}
          </div>

          {/* Link builder for selected habit */}
          {selectedHabit && selectedHabitData && (
            <div style={{
              padding: 12,
              background: 'rgba(191,0,255,0.05)',
              border: '1px solid rgba(191,0,255,0.2)',
              borderRadius: 8,
            }}>
              <div className="flex items-center gap-2 mb-3">
                <span style={{ fontSize: 16 }}>{selectedHabitData.icon}</span>
                <span className="font-mono" style={{ fontSize: 11, color: 'var(--ng-text)' }}>
                  After I {selectedHabitData.name}...
                </span>
              </div>

              {/* Current links */}
              {(selectedHabitData.linkedHabits?.length || 0) > 0 && (
                <div className="mb-3">
                  <div className="font-orbitron mb-2" style={{ fontSize: 8, color: 'var(--ng-green)', letterSpacing: '1px' }}>
                    THEN I WILL:
                  </div>
                  {selectedHabitData.linkedHabits?.map(linkedId => {
                    const linked = habits.find(h => h.id === linkedId);
                    if (!linked) return null;
                    return (
                      <div
                        key={linkedId}
                        className="flex items-center gap-2 mb-2"
                        style={{
                          padding: '6px 10px',
                          background: `${CATEGORY_COLORS[linked.category]}15`,
                          border: `1px solid ${CATEGORY_COLORS[linked.category]}33`,
                          borderRadius: 6,
                        }}
                      >
                        <span style={{ color: 'var(--ng-green)' }}>→</span>
                        <span style={{ fontSize: 12 }}>{linked.icon}</span>
                        <span className="font-mono flex-1" style={{ fontSize: 10, color: 'var(--ng-text)' }}>
                          {linked.name}
                        </span>
                        <button
                          onClick={() => handleRemoveLink(linkedId)}
                          style={{
                            padding: '2px 6px',
                            fontSize: 10,
                            color: 'var(--ng-red)',
                            background: 'transparent',
                            border: '1px solid var(--ng-red)',
                            borderRadius: 4,
                            cursor: 'pointer',
                          }}
                        >
                          ×
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Add new link */}
              {availableToLink.length > 0 && (
                <div>
                  <div className="font-orbitron mb-2" style={{ fontSize: 8, color: 'var(--ng-muted)', letterSpacing: '1px' }}>
                    LINK TO:
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {availableToLink.map(habit => (
                      <button
                        key={habit.id}
                        onClick={() => handleAddLink(habit.id)}
                        style={{
                          padding: '4px 8px',
                          background: 'transparent',
                          border: `1px solid ${CATEGORY_COLORS[habit.category]}66`,
                          borderRadius: 6,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        <span style={{ color: 'var(--ng-green)', fontSize: 10 }}>+</span>
                        <span style={{ fontSize: 11 }}>{habit.icon}</span>
                        <span className="font-mono" style={{ fontSize: 8, color: 'var(--ng-muted)' }}>
                          {habit.name.slice(0, 12)}{habit.name.length > 12 ? '...' : ''}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
