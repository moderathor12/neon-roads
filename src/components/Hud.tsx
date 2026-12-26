import React, { useEffect, useRef, useState } from 'react';
import { useGameStore } from '../store/gameStore';
import { mpClient } from '../multiplayer/socketClient';

function toggleFullscreen(): void {
  const doc = document as Document & {
    webkitFullscreenElement?: Element;
    webkitExitFullscreen?: () => Promise<void>;
  };
  const el = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void>;
  };

  if (doc.fullscreenElement || doc.webkitFullscreenElement) {
    if (doc.exitFullscreen) {
      void doc.exitFullscreen();
    } else if (doc.webkitExitFullscreen) {
      void doc.webkitExitFullscreen();
    }
  } else {
    if (el.requestFullscreen) {
      void el.requestFullscreen();
    } else if (el.webkitRequestFullscreen) {
      void el.webkitRequestFullscreen();
    }
  }
}

export const Hud: React.FC = () => {
  const mode = useGameStore((s) => s.mode);
  const username = useGameStore((s) => s.username);
  const speedKmh = useGameStore((s) => s.speedKmh);
  const distanceKm = useGameStore((s) => s.distanceKm);
  const roomCode = useGameStore((s) => s.roomCode);
  const players = useGameStore((s) => s.players);
  const hostId = useGameStore((s) => s.hostId);
  const myId = useGameStore((s) => s.myId);
  const setMode = useGameStore((s) => s.setMode);
  const requestReset = useGameStore((s) => s.requestReset);
  const isMobile = useGameStore((s) => s.isMobile);

  const nightMode = useGameStore((s) => s.nightMode);
  const setNightMode = useGameStore((s) => s.setNightMode);
  const headlightsOn = useGameStore((s) => s.headlightsOn);
  const setHeadlightsOn = useGameStore((s) => s.setHeadlightsOn);
  const cameraMode = useGameStore((s) => s.cameraMode);
  const cycleCameraMode = useGameStore((s) => s.cycleCameraMode);

  const hudStatPos = useGameStore((s) => s.hudStatPos);
  const setHudStatPos = useGameStore((s) => s.setHudStatPos);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const dragOffset = useRef({ dx: 0, dy: 0 });
  const pillRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onFsChange = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element };
      setIsFullscreen(Boolean(doc.fullscreenElement || doc.webkitFullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange);
    };
  }, []);

  if (mode !== 'playing') return null;

  const isGuestInRoom = Boolean(roomCode && hostId && myId && hostId !== myId);

  const onPillPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pillRef.current) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = pillRef.current.getBoundingClientRect();
    dragOffset.current = {
      dx: e.clientX - rect.left,
      dy: e.clientY - rect.top,
    };
    setDragging(true);
  };

  const onPillPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !pillRef.current) return;
    const rect = pillRef.current.getBoundingClientRect();
    const maxX = window.innerWidth - rect.width - 8;
    const maxY = window.innerHeight - rect.height - 8;
    const x = Math.max(8, Math.min(maxX, e.clientX - dragOffset.current.dx));
    const y = Math.max(8, Math.min(maxY, e.clientY - dragOffset.current.dy));
    setHudStatPos({ x, y });
  };

  const onPillPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    setDragging(false);
  };

  const pillStyle: React.CSSProperties | undefined = hudStatPos
    ? {
        position: 'fixed',
        left: `${hudStatPos.x}px`,
        top: `${hudStatPos.y}px`,
        bottom: 'auto',
        transform: 'none',
        zIndex: 25,
      }
    : undefined;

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
          {isGuestInRoom && (
            <button
              className="hud-btn"
              onClick={() => mpClient.syncToHost()}
              title="Meet host car"
              aria-label="Meet host car"
            >
              ◎
            </button>
          )}
          <button
            className="hud-btn"
            onClick={cycleCameraMode}
            title={`Camera: ${cameraMode} (C)`}
            aria-label="Switch Camera"
          >
            📷
          </button>
          <button
            className={`hud-btn ${nightMode ? 'active' : ''}`}
            onClick={() => setNightMode(!nightMode)}
            title="Night Mode (N)"
            aria-label="Toggle Night Mode"
          >
            {nightMode ? '☾' : '☀'}
          </button>
          {nightMode && (
            <button
              className={`hud-btn ${headlightsOn ? 'active-warm' : ''}`}
              onClick={() => setHeadlightsOn(!headlightsOn)}
              title="Headlights (L)"
              aria-label="Toggle Headlights"
            >
              ◉
            </button>
          )}
          <button
            className={`hud-btn ${isFullscreen ? 'active' : ''}`}
            onClick={toggleFullscreen}
            title="Fullscreen (F)"
            aria-label="Toggle Fullscreen"
          >
            {isFullscreen ? '⤢' : '⛶'}
          </button>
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
        <div
          ref={pillRef}
          className={`hud-stat-pill hud-draggable ${dragging ? 'dragging' : ''}`}
          style={pillStyle}
          onPointerDown={onPillPointerDown}
          onPointerMove={onPillPointerMove}
          onPointerUp={onPillPointerUp}
          onPointerCancel={onPillPointerUp}
          onDoubleClick={() => setHudStatPos(null)}
          title="Drag to move • Double-click to reset"
        >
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
