import React from 'react';
import { BIOME_LIST, type BiomeId } from '../shared/roadMath';
import {
  CAR_COLORS,
  useGameStore,
  type CameraMode,
  type CarModelType,
  type GraphicsQuality,
} from '../store/gameStore';
import { mpClient } from '../multiplayer/socketClient';

const CAR_MODELS: Array<{ id: CarModelType; label: string }> = [
  { id: 'coupe', label: 'Coupe' },
  { id: 'sport', label: 'Sport' },
  { id: 'suv', label: 'SUV' },
  { id: 'hyper', label: 'Hyper' },
  { id: 'gt', label: 'GT' },
  { id: 'truck', label: 'Truck' },
];

const QUALITY_LEVELS: Array<{ id: GraphicsQuality; label: string }> = [
  { id: 'low', label: 'Low' },
  { id: 'medium', label: 'Medium' },
  { id: 'high', label: 'High' },
];

const CAMERA_MODES: Array<{ id: CameraMode; label: string }> = [
  { id: 'chase', label: 'Chase' },
  { id: 'far', label: 'Far' },
  { id: 'hood', label: 'Hood' },
  { id: 'cockpit', label: 'Cockpit' },
];

export const SettingsModal: React.FC = () => {
  const activeModal = useGameStore((s) => s.activeModal);
  const setActiveModal = useGameStore((s) => s.setActiveModal);

  const username = useGameStore((s) => s.username);
  const setUsername = useGameStore((s) => s.setUsername);
  const carColor = useGameStore((s) => s.carColor);
  const setCarColor = useGameStore((s) => s.setCarColor);
  const carModel = useGameStore((s) => s.carModel);
  const setCarModel = useGameStore((s) => s.setCarModel);
  const biome = useGameStore((s) => s.biome);
  const setBiome = useGameStore((s) => s.setBiome);
  const quality = useGameStore((s) => s.quality);
  const setQuality = useGameStore((s) => s.setQuality);

  const nightMode = useGameStore((s) => s.nightMode);
  const setNightMode = useGameStore((s) => s.setNightMode);
  const headlightsOn = useGameStore((s) => s.headlightsOn);
  const setHeadlightsOn = useGameStore((s) => s.setHeadlightsOn);
  const cameraMode = useGameStore((s) => s.cameraMode);
  const setCameraMode = useGameStore((s) => s.setCameraMode);
  const setHudStatPos = useGameStore((s) => s.setHudStatPos);

  const muted = useGameStore((s) => s.muted);
  const setMuted = useGameStore((s) => s.setMuted);
  const masterVolume = useGameStore((s) => s.masterVolume);
  const engineVolume = useGameStore((s) => s.engineVolume);
  const ambientVolume = useGameStore((s) => s.ambientVolume);
  const musicVolume = useGameStore((s) => s.musicVolume);
  const setAudioVolumes = useGameStore((s) => s.setAudioVolumes);

  const roomCode = useGameStore((s) => s.roomCode);
  const hostId = useGameStore((s) => s.hostId);
  const myId = useGameStore((s) => s.myId);
  const canChangeBiome = !roomCode || hostId === myId;

  if (activeModal !== 'settings') return null;

  const handleClose = () => setActiveModal('none');

  const handleBiome = (id: BiomeId) => {
    if (!canChangeBiome) return;
    setBiome(id);
    mpClient.emitBiome(id);
  };

  return (
    <div className="modal-backdrop" onClick={handleClose}>
      <div className="modal-card modal-scroll" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Settings</h2>
          <button className="icon-btn" onClick={handleClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="settings-username">
            Driver Name
          </label>
          <input
            id="settings-username"
            className="text-input"
            type="text"
            maxLength={18}
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              mpClient.updateProfile({ username: e.target.value });
            }}
          />
        </div>

        <div className="field-group">
          <span className="field-label">Vehicle Style</span>
          <div className="segmented-row">
            {CAR_MODELS.map((m) => (
              <button
                key={m.id}
                className={`seg-btn ${carModel === m.id ? 'active' : ''}`}
                onClick={() => {
                  setCarModel(m.id);
                  mpClient.updateProfile({ carModel: m.id });
                }}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="field-group">
          <span className="field-label">Vehicle Color</span>
          <div className="swatch-row">
            {CAR_COLORS.map((c) => (
              <button
                key={c.hex}
                className={`color-swatch ${carColor === c.hex ? 'active' : ''}`}
                style={{ backgroundColor: c.hex }}
                title={c.name}
                aria-label={c.name}
                onClick={() => {
                  setCarColor(c.hex);
                  mpClient.updateProfile({ carColor: c.hex });
                }}
              />
            ))}
          </div>
        </div>

        <div className="field-group">
          <span className="field-label">
            Environment {!canChangeBiome ? '(Host controls in room)' : ''}
          </span>
          <div className="biome-grid">
            {BIOME_LIST.map((b) => (
              <button
                key={b.id}
                className={`seg-btn ${biome === b.id ? 'active' : ''}`}
                disabled={!canChangeBiome}
                onClick={() => handleBiome(b.id)}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>

        <div className="field-group">
          <span className="field-label">Camera View (C)</span>
          <div className="biome-grid">
            {CAMERA_MODES.map((cm) => (
              <button
                key={cm.id}
                className={`seg-btn ${cameraMode === cm.id ? 'active' : ''}`}
                onClick={() => setCameraMode(cm.id)}
              >
                {cm.label}
              </button>
            ))}
          </div>
        </div>

        <div className="field-group">
          <span className="field-label">Lighting</span>
          <div className="biome-grid">
            <button
              className={`seg-btn ${nightMode ? 'active' : ''}`}
              onClick={() => setNightMode(!nightMode)}
            >
              {nightMode ? 'Night Mode: ON' : 'Day Mode'}
            </button>
            <button
              className={`seg-btn ${headlightsOn ? 'active' : ''}`}
              onClick={() => setHeadlightsOn(!headlightsOn)}
            >
              Headlights: {headlightsOn ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        <div className="field-group">
          <div className="field-label-row">
            <span className="field-label">Graphics Quality</span>
            <button
              className="seg-btn compact"
              onClick={() => setHudStatPos(null)}
            >
              Reset HUD Pos
            </button>
          </div>
          <div className="segmented-row">
            {QUALITY_LEVELS.map((q) => (
              <button
                key={q.id}
                className={`seg-btn ${quality === q.id ? 'active' : ''}`}
                onClick={() => setQuality(q.id)}
              >
                {q.label}
              </button>
            ))}
          </div>
        </div>

        <div className="field-group">
          <div className="field-label-row">
            <span className="field-label">Audio</span>
            <button
              className={`seg-btn compact ${muted ? 'active' : ''}`}
              onClick={() => setMuted(!muted)}
            >
              {muted ? 'Muted' : 'Sound On'}
            </button>
          </div>
          <label className="slider-row">
            <span>Master</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={masterVolume}
              onChange={(e) => setAudioVolumes({ masterVolume: Number(e.target.value) })}
            />
          </label>
          <label className="slider-row">
            <span>Engine</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={engineVolume}
              onChange={(e) => setAudioVolumes({ engineVolume: Number(e.target.value) })}
            />
          </label>
          <label className="slider-row">
            <span>Wind</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={ambientVolume}
              onChange={(e) => setAudioVolumes({ ambientVolume: Number(e.target.value) })}
            />
          </label>
          <label className="slider-row">
            <span>Music</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={musicVolume}
              onChange={(e) => setAudioVolumes({ musicVolume: Number(e.target.value) })}
            />
          </label>
        </div>

        <button className="btn btn-primary btn-full" onClick={handleClose}>
          Done
        </button>
      </div>
    </div>
  );
};
