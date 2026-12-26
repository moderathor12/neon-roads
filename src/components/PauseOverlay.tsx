import React from 'react';
import { useGameStore } from '../store/gameStore';
import { mpClient } from '../multiplayer/socketClient';

export const PauseOverlay: React.FC = () => {
  const mode = useGameStore((s) => s.mode);
  const activeModal = useGameStore((s) => s.activeModal);
  const setMode = useGameStore((s) => s.setMode);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const roomCode = useGameStore((s) => s.roomCode);

  if (mode !== 'paused' || activeModal !== 'none') return null;

  return (
    <div className="modal-backdrop">
      <div className="modal-card pause-card">
        <div className="menu-eyebrow">PAUSED</div>
        <h2 className="pause-title">Taking a Breath</h2>

        <div className="menu-actions">
          <button className="btn btn-primary btn-full" onClick={() => setMode('playing')}>
            Resume Drive
          </button>
          <button className="btn btn-glass btn-full" onClick={() => setActiveModal('settings')}>
            Settings
          </button>
          {roomCode && (
            <button
              className="btn btn-glass btn-full"
              onClick={() => setActiveModal('multiplayer')}
            >
              Room ({roomCode})
            </button>
          )}
          <button
            className="btn btn-danger-ghost btn-full"
            onClick={() => {
              if (roomCode) mpClient.leaveRoom();
              setMode('menu');
            }}
          >
            {roomCode ? 'Leave Room & Menu' : 'Main Menu'}
          </button>
        </div>
      </div>
    </div>
  );
};
