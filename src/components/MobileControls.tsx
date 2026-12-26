import React from 'react';
import { liveInput, useGameStore } from '../store/gameStore';
import { soundEngine } from '../audio/soundEngine';

/**
 * Large, thumb-friendly touch steering and speed controls for phones & tablets.
 * Uses Pointer Events so multi-touch (e.g., steering + accelerating) works reliably on iOS & Android.
 */
export const MobileControls: React.FC = () => {
  const mode = useGameStore((s) => s.mode);
  const isMobile = useGameStore((s) => s.isMobile);
  const requestReset = useGameStore((s) => s.requestReset);

  if (mode !== 'playing' || !isMobile) return null;

  const bindHold = (key: keyof typeof liveInput) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      soundEngine.unlock();
      liveInput[key] = true;
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      liveInput[key] = false;
    },
    onPointerCancel: () => {
      liveInput[key] = false;
    },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });

  return (
    <div className="mobile-controls">
      <div className="mobile-group mobile-steer">
        <button
          className="touch-btn touch-steer"
          aria-label="Steer Left"
          {...bindHold('left')}
        >
          ◀
        </button>
        <button
          className="touch-btn touch-steer"
          aria-label="Steer Right"
          {...bindHold('right')}
        >
          ▶
        </button>
      </div>

      <div className="mobile-group mobile-pedals">
        <button
          className="touch-btn touch-reset"
          aria-label="Reset Vehicle"
          onPointerDown={(e) => {
            e.preventDefault();
            requestReset();
          }}
        >
          ↺
        </button>
        <button
          className="touch-btn touch-pedal"
          aria-label="Slow Down"
          {...bindHold('brake')}
        >
          −
        </button>
        <button
          className="touch-btn touch-pedal touch-gas"
          aria-label="Accelerate"
          {...bindHold('accelerate')}
        >
          +
        </button>
      </div>
    </div>
  );
};
