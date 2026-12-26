import { io, Socket } from 'socket.io-client';
import type { BiomeId } from '../shared/roadMath';
import { useGameStore, type CarModelType, type PlayerInfo } from '../store/gameStore';

interface RoomSnapshot {
  code: string;
  seed: number;
  biome: BiomeId;
  hostId: string;
  players: PlayerInfo[];
}

interface RemotePlayerBuffer {
  id: string;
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
  lastUpdate: number;
}

/**
 * Lightweight interpolation target map read directly in useFrame at 60 FPS.
 */
export const remotePlayerTargets = new Map<string, RemotePlayerBuffer>();

class MultiplayerClient {
  private socket: Socket | null = null;
  private lastEmitTime = 0;

  public connect(): Socket {
    if (this.socket) {
      if (!this.socket.connected) {
        this.socket.connect();
      }
      return this.socket;
    }

    const store = useGameStore.getState();
    store.setMpState({ mpConnecting: true, mpError: null });

    const socketUrl = import.meta.env.VITE_SOCKET_URL || undefined;
    const socket = io(socketUrl, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 8,
      reconnectionDelay: 1000,
    });

    socket.on('connect', () => {
      useGameStore.getState().setMpState({
        mpConnected: true,
        mpConnecting: false,
        myId: socket.id ?? null,
        mpError: null,
      });
    });

    socket.on('disconnect', () => {
      useGameStore.getState().setMpState({
        mpConnected: false,
        mpConnecting: false,
      });
    });

    socket.on('connect_error', () => {
      useGameStore.getState().setMpState({
        mpConnected: false,
        mpConnecting: false,
        mpError: 'Unable to reach multiplayer server.',
      });
    });

    socket.on('room:updated', (room: RoomSnapshot) => {
      const s = useGameStore.getState();
      s.setWorldSeed(room.seed);
      s.setBiome(room.biome);
      s.setMpState({
        roomCode: room.code,
        hostId: room.hostId,
        players: room.players,
        mpError: null,
      });

      const activeIds = new Set(room.players.map((p) => p.id));
      for (const id of Array.from(remotePlayerTargets.keys())) {
        if (!activeIds.has(id)) {
          remotePlayerTargets.delete(id);
        }
      }

      for (const p of room.players) {
        if (p.id === socket.id) continue;
        if (!remotePlayerTargets.has(p.id)) {
          remotePlayerTargets.set(p.id, {
            id: p.id,
            s: p.s,
            lateral: p.lateral,
            x: p.x,
            y: p.y,
            z: p.z,
            yaw: p.yaw,
            pitch: p.pitch,
            roll: p.roll,
            speed: p.speed,
            steer: p.steer,
            lastUpdate: performance.now(),
          });
        }
      }
    });

    socket.on('room:biome', (payload: { biome: BiomeId }) => {
      if (payload?.biome) {
        useGameStore.getState().setBiome(payload.biome);
      }
    });

    socket.on('player:moved', (state: Omit<RemotePlayerBuffer, 'lastUpdate'>) => {
      if (!state?.id || state.id === socket.id) return;
      remotePlayerTargets.set(state.id, {
        ...state,
        lastUpdate: performance.now(),
      });
    });

    socket.on('player:left', (payload: { id: string }) => {
      if (payload?.id) {
        remotePlayerTargets.delete(payload.id);
      }
    });

    this.socket = socket;
    return socket;
  }

  public createRoom(): Promise<{ ok: boolean; error?: string; room?: RoomSnapshot }> {
    const socket = this.connect();
    const { username, carColor, carModel, biome } = useGameStore.getState();
    return new Promise((resolve) => {
      socket.emit('room:create', { username, carColor, carModel, biome }, (res: { ok: boolean; error?: string; room?: RoomSnapshot }) => {
        if (!res?.ok) {
          useGameStore.getState().setMpState({ mpError: res?.error || 'Could not create room.' });
        }
        resolve(res || { ok: false, error: 'No response from server.' });
      });
    });
  }

  public joinRoom(code: string): Promise<{ ok: boolean; error?: string; room?: RoomSnapshot }> {
    const clean = code.trim().toUpperCase();
    if (!clean) {
      return Promise.resolve({ ok: false, error: 'Please enter a room code.' });
    }
    const socket = this.connect();
    const { username, carColor, carModel } = useGameStore.getState();
    return new Promise((resolve) => {
      socket.emit('room:join', { code: clean, username, carColor, carModel }, (res: { ok: boolean; error?: string; room?: RoomSnapshot }) => {
        if (!res?.ok) {
          useGameStore.getState().setMpState({ mpError: res?.error || 'Could not join room.' });
        }
        resolve(res || { ok: false, error: 'No response from server.' });
      });
    });
  }

  public leaveRoom(): void {
    if (this.socket?.connected) {
      this.socket.emit('room:leave');
    }
    remotePlayerTargets.clear();
    useGameStore.getState().clearRoom();
  }

  public updateProfile(partial: { username?: string; carColor?: string; carModel?: CarModelType }): void {
    const { roomCode } = useGameStore.getState();
    if (this.socket?.connected && roomCode) {
      this.socket.emit('player:profile', partial);
    }
  }

  public emitBiome(biome: BiomeId): void {
    const { roomCode, hostId, myId } = useGameStore.getState();
    if (this.socket?.connected && roomCode && hostId === myId) {
      this.socket.emit('room:biome', { biome });
    }
  }

  public sendState(state: {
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
  }): void {
    if (!this.socket?.connected || !useGameStore.getState().roomCode) return;
    const now = performance.now();
    // Lightweight ~16 Hz update rate
    if (now - this.lastEmitTime < 62) return;
    this.lastEmitTime = now;
    this.socket.emit('player:state', state);
  }
}

export const mpClient = new MultiplayerClient();
