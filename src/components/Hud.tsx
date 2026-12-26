import React from 'react';
import { useGameStore } from '../store/gameStore';

export const Hud: React.FC = () => {
  const mode = useGameStore((s) => s.mode);
  const username = useGameStore((s) => s.username);
  const speedKmh = useGameStore((s) => s.speedKmh);
  const distanceKm = useGameStore((s) => s.distanceKm);
  const roomCode = useGameStore((s) => s.roomCode);
  const players = useGameStore((s) => s.players);
  const setMode = useGameStore((s) => s.setMode);
  const requestReset = useGameStore((s) => s.requestReset);
  const isMobile = useGameStore((s) => s.isMobile);

  if (mode !== 'playing') return null;

  return (
    <div className="hud-layer">
      <div className="hud-top">
        <div className="hud-pill hud-identity">
          <span className="hud-dot" />
          <span className="hud-name">{username}</span>
          {roomCode && (
            <>
              <span className="hud-sep">|</span>
              <span className="hud-room">{roomCode}</span>
              <span className="hud-count">{players.length}/8</span>
            </>
          )}
        </div>

        <div className="hud-actions">
          <button
            className="hud-btn"
            onClick={requestReset}
            title="Reset position (Space)"
            aria-label="Reset position"
          >
            ↺
          </button>
          <button
            className="hud-btn"
            onClick={() => setMode('paused')}
            title="Pause (ESC)"
            aria-label="Pause"
          >
            ❚❚
          </button>
        </div>
      </div>

      <div className={`hud-bottom ${isMobile ? 'hud-bottom-mobile' : ''}`}>
        <div className="hud-stat-pill">
          <div className="hud-stat">
            <span className="hud-stat-value">{speedKmh}</span>
            <span className="hud-stat-unit">km/h</span>
          </div>
          <span className="hud-sep">|</span>
          <div className="hud-stat">
            <span className="hud-stat-value">{distanceKm.toFixed(1)}</span>
            <span className="hud-stat-unit">km</span>
          </div>
        </div>
      </div>
    </div>
  );
};
