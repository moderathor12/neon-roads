import React, { useEffect } from 'react';
import { GameScene } from './game/GameScene';
import { MainMenu } from './components/MainMenu';
import { MultiplayerModal } from './components/MultiplayerModal';
import { SettingsModal } from './components/SettingsModal';
import { Hud } from './components/Hud';
import { MobileControls } from './components/MobileControls';
import { PauseOverlay } from './components/PauseOverlay';
import { liveInput, useGameStore } from './store/gameStore';
import { soundEngine } from './audio/soundEngine';

export const App: React.FC = () => {
  useEffect(() => {
    const updateDevice = () => {
      const touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      const narrow = window.innerWidth <= 900;
      const mobileUA = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
      useGameStore
        .getState()
        .setDeviceState(mobileUA || (touch && narrow), window.innerHeight > window.innerWidth);
    };

    updateDevice();
    window.addEventListener('resize', updateDevice);
    window.addEventListener('orientationchange', updateDevice);

    const onKeyDown = (e: KeyboardEvent) => {
      // Ignore shortcuts while typing in inputs
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      const store = useGameStore.getState();

      if (e.code === 'Escape') {
        e.preventDefault();
        if (store.activeModal !== 'none') {
          store.setActiveModal('none');
        } else if (store.mode === 'playing') {
          store.setMode('paused');
        } else if (store.mode === 'paused') {
          store.setMode('playing');
        }
        return;
      }

      if (store.mode !== 'playing') return;

      soundEngine.unlock();

      switch (e.code) {
        case 'KeyA':
        case 'ArrowLeft':
          e.preventDefault();
          liveInput.left = true;
          break;
        case 'KeyD':
        case 'ArrowRight':
          e.preventDefault();
          liveInput.right = true;
          break;
        case 'KeyW':
        case 'ArrowUp':
          e.preventDefault();
          liveInput.accelerate = true;
          break;
        case 'KeyS':
        case 'ArrowDown':
          e.preventDefault();
          liveInput.brake = true;
          break;
        case 'Space':
          e.preventDefault();
          store.requestReset();
          break;
        case 'KeyL':
          e.preventDefault();
          if (store.nightMode) {
            store.setHeadlightsOn(!store.headlightsOn);
          }
          break;
        case 'KeyN':
          e.preventDefault();
          store.setNightMode(!store.nightMode);
          break;
        case 'KeyC':
          e.preventDefault();
          store.cycleCameraMode();
          break;
        case 'KeyQ':
          e.preventDefault();
          store.toggleTurnSignal('left');
          break;
        case 'KeyE':
          e.preventDefault();
          store.toggleTurnSignal('right');
          break;
        case 'KeyH':
        case 'KeyX':
          e.preventDefault();
          store.toggleTurnSignal('hazard');
          break;
        case 'KeyF':
          e.preventDefault();
          if (document.fullscreenElement) {
            void document.exitFullscreen();
          } else {
            void document.documentElement.requestFullscreen?.();
          }
          break;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'KeyA':
        case 'ArrowLeft':
          liveInput.left = false;
          break;
        case 'KeyD':
        case 'ArrowRight':
          liveInput.right = false;
          break;
        case 'KeyW':
        case 'ArrowUp':
          liveInput.accelerate = false;
          break;
        case 'KeyS':
        case 'ArrowDown':
          liveInput.brake = false;
          break;
      }
    };

    const clearInputs = () => {
      liveInput.left = false;
      liveInput.right = false;
      liveInput.accelerate = false;
      liveInput.brake = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInputs);

    return () => {
      window.removeEventListener('resize', updateDevice);
      window.removeEventListener('orientationchange', updateDevice);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
      soundEngine.dispose();
    };
  }, []);

  return (
    <main className="app-shell">
      <GameScene />
      <MainMenu />
      <Hud />
      <MobileControls />
      <PauseOverlay />
      <MultiplayerModal />
      <SettingsModal />
    </main>
  );
};

export default App;
