import React from 'react';
import { useGameStore } from '../store/gameStore';
import { soundEngine } from '../audio/soundEngine';

export const MainMenu: React.FC = () => {
  const mode = useGameStore((s) => s.mode);
  const activeModal = useGameStore((s) => s.activeModal);
  const setMode = useGameStore((s) => s.setMode);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const roomCode = useGameStore((s) => s.roomCode);

  if (mode !== 'menu' || activeModal !== 'none') return null;

  const handlePlay = () => {
    soundEngine.unlock();
    setMode('playing');
  };

  const handleMultiplayer = () => {
    soundEngine.unlock();
    setActiveModal('multiplayer');
  };

  const handleSettings = () => {
    soundEngine.unlock();
    setActiveModal('settings');
  };

  return (
    <div className="menu-overlay">
      <div className="menu-hero">
        <div className="menu-eyebrow">ENDLESS 3D DRIVE</div>
        <h1 className="menu-title">NEON ROADS</h1>
        <p className="menu-subtitle">Calm procedural highways. Drive solo or cruise together.</p>

        <div className="menu-actions">
          <button className="btn btn-primary btn-lg" onClick={handlePlay}>
            {roomCode ? 'Resume Room Drive' : 'Play'}
          </button>
          <button className="btn btn-glass" onClick={handleMultiplayer}>
            Play with Friends
          </button>
          <button className="btn btn-glass" onClick={handleSettings}>
            Settings
          </button>
        </div>
      </div>

      <div className="menu-hint">
        <span>A / D or Arrows to steer</span>
        <span className="dot">•</span>
        <span>W / S speed</span>
        <span className="dot">•</span>
        <span>Space reset</span>
      </div>
    </div>
  );
};
