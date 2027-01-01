'use client';
import { useEffect, useState } from 'react';
import { LEVELS } from '../lib/gameStore';

interface Props {
  newLevel: number;
  onClose: () => void;
}

export default function LevelUpModal({ newLevel, onClose }: Props) {
  const [show, setShow] = useState(false);
  const levelData = LEVELS.find(l => l.level === newLevel) || LEVELS[0];

  useEffect(() => {
    // Trigger animation
    setTimeout(() => setShow(true), 50);

    // Auto-close after 4 seconds
    const timer = setTimeout(() => {
      setShow(false);
      setTimeout(onClose, 300);
    }, 4000);

    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0,0,0,0.85)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        opacity: show ? 1 : 0,
        transition: 'opacity 0.3s',
      }}
      onClick={onClose}
    >
      <div
        style={{
          textAlign: 'center',
          transform: show ? 'scale(1)' : 'scale(0.8)',
          transition: 'transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)',
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Glow effect */}
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: 300,
            height: 300,
            background: 'radial-gradient(circle, rgba(0,212,255,0.3) 0%, transparent 70%)',
            borderRadius: '50%',
            animation: 'pulse 2s ease-in-out infinite',
          }}
        />

        {/* Content */}
        <div style={{ position: 'relative' }}>
          <div
            className="font-orbitron"
            style={{
              fontSize: 14,
              color: 'var(--ng-amber)',
              letterSpacing: '4px',
              marginBottom: 16,
              animation: 'fadeInUp 0.5s ease-out 0.2s both',
            }}
          >
            LEVEL UP
          </div>

          <div
            className="font-orbitron"
            style={{
              fontSize: 72,
              color: 'var(--ng-cyan)',
              textShadow: '0 0 30px rgba(0,212,255,0.6), 0 0 60px rgba(0,212,255,0.3)',
              lineHeight: 1,
              animation: 'fadeInUp 0.5s ease-out 0.3s both',
            }}
          >
            {newLevel}
          </div>

          <div
            className="font-orbitron"
            style={{
              fontSize: 28,
              color: 'var(--ng-text)',
              letterSpacing: '6px',
              marginTop: 12,
              animation: 'fadeInUp 0.5s ease-out 0.4s both',
            }}
          >
            {levelData.title}
          </div>

          <div
            className="font-mono"
            style={{
              fontSize: 12,
              color: 'var(--ng-muted)',
              marginTop: 24,
              animation: 'fadeInUp 0.5s ease-out 0.5s both',
            }}
          >
            Keep building. Keep stacking.
          </div>

          {/* XP milestone */}
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              marginTop: 20,
              padding: '8px 16px',
              background: 'rgba(0,212,255,0.1)',
              border: '1px solid rgba(0,212,255,0.3)',
              borderRadius: 20,
              animation: 'fadeInUp 0.5s ease-out 0.6s both',
            }}
          >
            <span style={{ color: 'var(--ng-cyan)', fontSize: 16 }}>◆</span>
            <span className="font-orbitron" style={{ fontSize: 11, color: 'var(--ng-cyan)', letterSpacing: '2px' }}>
              {levelData.minXP.toLocaleString()} XP MILESTONE
            </span>
          </div>
        </div>
      </div>

      {/* CSS animations */}
      <style jsx>{`
        @keyframes pulse {
          0%, 100% { opacity: 0.5; transform: translate(-50%, -50%) scale(1); }
          50% { opacity: 0.8; transform: translate(-50%, -50%) scale(1.1); }
        }
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
