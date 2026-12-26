import { create } from 'zustand';
import type { BiomeId } from '../shared/roadMath';

export type GameMode = 'menu' | 'playing' | 'paused';
export type GraphicsQuality = 'low' | 'medium' | 'high';
export type CarModelType = 'coupe' | 'suv' | 'sport' | 'hyper' | 'gt' | 'truck';
export type CameraMode = 'chase' | 'far' | 'hood' | 'cockpit';
export type TurnSignal = 'none' | 'left' | 'right' | 'hazard';
export type ActiveModal = 'none' | 'multiplayer' | 'settings';

export interface PlayerInfo {
  id: string;
  username: string;
  carColor: string;
  carModel: CarModelType;
  s: number;
  lateral: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  roll: number;
  speed: number;
  steer: number;
  signal?: TurnSignal;
}

export interface InputState {
  left: boolean;
  right: boolean;
  accelerate: boolean;
  brake: boolean;
}

export interface CarSpec {
  id: CarModelType;
  label: string;
  maxSpeedKmh: number;
  maxSpeedMs: number;
  accelRate: number;
}

export const CAR_SPECS: Record<CarModelType, CarSpec> = {
  truck: { id: 'truck', label: 'Truck', maxSpeedKmh: 170, maxSpeedMs: 170 / 3.6, accelRate: 15 },
  suv:   { id: 'suv',   label: 'SUV',   maxSpeedKmh: 195, maxSpeedMs: 195 / 3.6, accelRate: 18 },
  coupe: { id: 'coupe', label: 'Coupe', maxSpeedKmh: 230, maxSpeedMs: 230 / 3.6, accelRate: 21 },
  gt:    { id: 'gt',    label: 'GT',    maxSpeedKmh: 275, maxSpeedMs: 275 / 3.6, accelRate: 25 },
  sport: { id: 'sport', label: 'Sport', maxSpeedKmh: 305, maxSpeedMs: 305 / 3.6, accelRate: 28 },
  hyper: { id: 'hyper', label: 'Hyper', maxSpeedKmh: 350, maxSpeedMs: 350 / 3.6, accelRate: 34 },
};

export const CAR_SPEC_LIST: CarSpec[] = [
  CAR_SPECS.coupe,
  CAR_SPECS.sport,
  CAR_SPECS.suv,
  CAR_SPECS.hyper,
  CAR_SPECS.gt,
  CAR_SPECS.truck,
];

export const CAR_COLORS = [
  { name: 'Cyan Pulse', hex: '#38bdf8' },
  { name: 'Sunset Coral', hex: '#ff6b6b' },
  { name: 'Mint Drift', hex: '#34d399' },
  { name: 'Amber Glow', hex: '#fbbf24' },
  { name: 'Violet Mist', hex: '#a78bfa' },
  { name: 'Pearl White', hex: '#f1f5f9' },
  { name: 'Obsidian', hex: '#334155' },
  { name: 'Neon Pink', hex: '#f472b6' },
];

function detectIsMobile(): boolean {
  if (typeof window === 'undefined') return false;
  const touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const narrow = window.innerWidth <= 900;
  const mobileUA = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  return mobileUA || (touch && narrow);
}

function defaultUsername(): string {
  const saved = typeof window !== 'undefined' ? window.localStorage.getItem('neon_roads_username') : null;
  if (saved) return saved;
  const num = Math.floor(100 + Math.random() * 899);
  return `Driver${num}`;
}

/**
 * High-frequency mutable state read directly inside useFrame (60 FPS)
 * without causing React re-renders.
 */
export const liveInput: InputState = {
  left: false,
  right: false,
  accelerate: false,
  brake: false,
};

export const liveCarState = {
  s: 0,
  lateral: 0,
  x: 0,
  y: 0,
  z: 0,
  yaw: 0,
  pitch: 0,
  roll: 0,
  speed: 22,
  steer: 0,
  distance: 0,
  resetRequested: false,
};

export interface GameState {
  mode: GameMode;
  activeModal: ActiveModal;
  isMobile: boolean;
  isPortrait: boolean;
  quality: GraphicsQuality;
  biome: BiomeId;
  worldSeed: number;

  // Player customization
  username: string;
  carColor: string;
  carModel: CarModelType;

  // Lighting / atmosphere
  nightMode: boolean;
  headlightsOn: boolean;
  cameraMode: CameraMode;
  turnSignal: TurnSignal;

  // Draggable HUD stat pill position (null = default centered)
  hudStatPos: { x: number; y: number } | null;

  // Audio
  muted: boolean;
  masterVolume: number;
  engineVolume: number;
  ambientVolume: number;
  musicVolume: number;

  // Throttled HUD telemetry
  speedKmh: number;
  distanceKm: number;

  // Multiplayer
  mpConnected: boolean;
  mpConnecting: boolean;
  mpError: string | null;
  roomCode: string | null;
  hostId: string | null;
  myId: string | null;
  players: PlayerInfo[];

  // Actions
  setMode: (mode: GameMode) => void;
  setActiveModal: (modal: ActiveModal) => void;
  setDeviceState: (isMobile: boolean, isPortrait: boolean) => void;
  setQuality: (quality: GraphicsQuality) => void;
  setBiome: (biome: BiomeId) => void;
  setWorldSeed: (seed: number) => void;
  setUsername: (username: string) => void;
  setCarColor: (color: string) => void;
  setCarModel: (model: CarModelType) => void;
  setNightMode: (nightMode: boolean) => void;
  setHeadlightsOn: (headlightsOn: boolean) => void;
  setCameraMode: (cameraMode: CameraMode) => void;
  cycleCameraMode: () => void;
  setTurnSignal: (signal: TurnSignal) => void;
  toggleTurnSignal: (signal: Exclude<TurnSignal, 'none'>) => void;
  setHudStatPos: (pos: { x: number; y: number } | null) => void;
  setMuted: (muted: boolean) => void;
  setAudioVolumes: (partial: Partial<Pick<GameState, 'masterVolume' | 'engineVolume' | 'ambientVolume' | 'musicVolume'>>) => void;
  setTelemetry: (speedKmh: number, distanceKm: number) => void;
  requestReset: () => void;

  // Multiplayer actions
  setMpState: (partial: Partial<Pick<GameState, 'mpConnected' | 'mpConnecting' | 'mpError' | 'roomCode' | 'hostId' | 'myId' | 'players'>>) => void;
  clearRoom: () => void;
}

function loadHudStatPos(): { x: number; y: number } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem('neon_roads_hud_pos');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.x === 'number' && typeof parsed?.y === 'number') {
      return { x: parsed.x, y: parsed.y };
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

const initialMobile = detectIsMobile();

export const useGameStore = create<GameState>((set) => ({
  mode: 'menu',
  activeModal: 'none',
  isMobile: initialMobile,
  isPortrait: typeof window !== 'undefined' ? window.innerHeight > window.innerWidth : false,
  quality: initialMobile ? 'low' : 'high',
  biome: 'countryside',
  worldSeed: 202607,

  username: defaultUsername(),
  carColor: '#38bdf8',
  carModel: 'coupe',

  nightMode: false,
  headlightsOn: false,
  cameraMode: 'chase',
  turnSignal: 'none',
  hudStatPos: loadHudStatPos(),

  muted: false,
  masterVolume: 0.7,
  engineVolume: 0.45,
  ambientVolume: 0.55,
  musicVolume: 0.4,

  speedKmh: 0,
  distanceKm: 0,

  mpConnected: false,
  mpConnecting: false,
  mpError: null,
  roomCode: null,
  hostId: null,
  myId: null,
  players: [],

  setMode: (mode) => set({ mode }),
  setActiveModal: (activeModal) => set({ activeModal }),
  setDeviceState: (isMobile, isPortrait) => set({ isMobile, isPortrait }),
  setQuality: (quality) => set({ quality }),
  setBiome: (biome) => set({ biome }),
  setWorldSeed: (worldSeed) => set({ worldSeed }),
  setUsername: (username) => {
    const clean = username.trim().slice(0, 18) || 'Driver';
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('neon_roads_username', clean);
    }
    set({ username: clean });
  },
  setCarColor: (carColor) => set({ carColor }),
  setCarModel: (carModel) => set({ carModel }),
  setNightMode: (nightMode) => set({ nightMode, headlightsOn: nightMode }),
  setHeadlightsOn: (headlightsOn) => set({ headlightsOn }),
  setCameraMode: (cameraMode) => set({ cameraMode }),
  cycleCameraMode: () =>
    set((s) => {
      const order: CameraMode[] = ['chase', 'far', 'hood', 'cockpit'];
      const next = order[(order.indexOf(s.cameraMode) + 1) % order.length];
      return { cameraMode: next };
    }),
  setTurnSignal: (turnSignal) => set({ turnSignal }),
  toggleTurnSignal: (signal) =>
    set((s) => ({ turnSignal: s.turnSignal === signal ? 'none' : signal })),
  setHudStatPos: (hudStatPos) => {
    if (typeof window !== 'undefined') {
      if (hudStatPos) {
        window.localStorage.setItem('neon_roads_hud_pos', JSON.stringify(hudStatPos));
      } else {
        window.localStorage.removeItem('neon_roads_hud_pos');
      }
    }
    set({ hudStatPos });
  },
  setMuted: (muted) => set({ muted }),
  setAudioVolumes: (partial) => set(partial),
  setTelemetry: (speedKmh, distanceKm) => set({ speedKmh, distanceKm }),
  requestReset: () => {
    liveCarState.resetRequested = true;
  },

  setMpState: (partial) => set(partial),
  clearRoom: () =>
    set({
      roomCode: null,
      hostId: null,
      players: [],
      mpError: null,
    }),
}));
