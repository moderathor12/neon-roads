import React, { useState } from 'react';
import { useGameStore } from '../store/gameStore';
import { mpClient } from '../multiplayer/socketClient';

export const MultiplayerModal: React.FC = () => {
  const activeModal = useGameStore((s) => s.activeModal);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const setMode = useGameStore((s) => s.setMode);
  const roomCode = useGameStore((s) => s.roomCode);
  const players = useGameStore((s) => s.players);
  const mpError = useGameStore((s) => s.mpError);
  const hostId = useGameStore((s) => s.hostId);
  const myId = useGameStore((s) => s.myId);
  const username = useGameStore((s) => s.username);
  const setUsername = useGameStore((s) => s.setUsername);

  const [joinCode, setJoinCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  if (activeModal !== 'multiplayer') return null;

  const handleCreate = async () => {
    setBusy(true);
    setLocalError(null);
    const res = await mpClient.createRoom();
    setBusy(false);
    if (!res.ok) {
      setLocalError(res.error || 'Could not create room.');
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (!cleaned) {
      setLocalError('Enter a 6-character room code.');
      return;
    }
    setBusy(true);
    setLocalError(null);
    const res = await mpClient.joinRoom(cleaned);
    setBusy(false);
    if (!res.ok) {
      setLocalError(res.error || 'Could not join room.');
    } else {
      setJoinCode('');
    }
  };

  const handleCopy = async () => {
    if (!roomCode) return;
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setLocalError('Copy failed — share the code manually.');
    }
  };

  const handleStartDrive = () => {
    mpClient.syncToHost();
    setActiveModal('none');
    setMode('playing');
  };

  const handleLeave = () => {
    mpClient.leaveRoom();
    setLocalError(null);
  };

  const handleClose = () => {
    setActiveModal('none');
  };

  const errorText = localError || mpError;

  return (
    <div className="modal-backdrop" onClick={handleClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Play with Friends</h2>
          <button className="icon-btn" onClick={handleClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="mp-username">
            Driver Name
          </label>
          <input
            id="mp-username"
            className="text-input"
            type="text"
            maxLength={18}
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              mpClient.updateProfile({ username: e.target.value });
            }}
            placeholder="Your name"
          />
        </div>

        {!roomCode ? (
          <>
            <button className="btn btn-primary btn-full" onClick={handleCreate} disabled={busy}>
              {busy ? 'Creating...' : 'Create Room'}
            </button>

            <div className="divider">
              <span>or join with a code</span>
            </div>

            <form className="join-row" onSubmit={handleJoin}>
              <input
                className="text-input code-input"
                type="text"
                maxLength={8}
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="ROOM CODE"
                aria-label="Room Code"
              />
              <button className="btn btn-glass" type="submit" disabled={busy}>
                Join
              </button>
            </form>
          </>
        ) : (
          <div className="room-panel">
            <div className="room-code-box">
              <div>
                <div className="room-code-label">ROOM CODE</div>
                <div className="room-code-value">{roomCode}</div>
              </div>
              <button className="btn btn-glass btn-sm" onClick={handleCopy}>
                {copied ? 'Copied!' : 'Copy'}
              </button>
            </div>

            <div className="players-section">
              <div className="field-label">Connected Drivers ({players.length}/8)</div>
              <ul className="players-list">
                {players.map((p) => (
                  <li key={p.id} className="player-item">
                    <span className="player-swatch" style={{ backgroundColor: p.carColor }} />
                    <span className="player-name">
                      {p.username}
                      {p.id === myId ? ' (You)' : ''}
                    </span>
                    {p.id === hostId && <span className="host-tag">Host</span>}
                  </li>
                ))}
              </ul>
            </div>

            <div className="modal-actions-row">
              <button className="btn btn-primary btn-full" onClick={handleStartDrive}>
                Drive Together
              </button>
              <button className="btn btn-danger-ghost" onClick={handleLeave}>
                Leave
              </button>
            </div>
          </div>
        )}

        {errorText && <div className="error-banner">{errorText}</div>}
      </div>
    </div>
  );
};
