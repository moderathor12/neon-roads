import { io, Socket } from 'socket.io-client';
import { roadToWorld, type BiomeId } from '../shared/roadMath';
import { liveCarState, useGameStore, type CarModelType, type PlayerInfo, type TurnSignal } from '../store/gameStore';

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
  signal: TurnSignal;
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
        myId: socket.id ?? s.myId,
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
        const existing = remotePlayerTargets.get(p.id);
        if (!existing) {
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
            signal: p.signal || 'none',
            lastUpdate: performance.now(),
          });
        } else if (existing.s === 0 && p.s !== 0) {
          existing.s = p.s;
          existing.lateral = p.lateral;
          existing.x = p.x;
          existing.y = p.y;
          existing.z = p.z;
          existing.yaw = p.yaw;
          existing.pitch = p.pitch;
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
        signal: state.signal || 'none',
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
        } else if (res.room) {
          // Immediately broadcast host's real road position
          this.sendState(
            {
              s: liveCarState.s,
              lateral: liveCarState.lateral,
              x: liveCarState.x,
              y: liveCarState.y,
              z: liveCarState.z,
              yaw: liveCarState.yaw,
              pitch: liveCarState.pitch,
              roll: liveCarState.roll,
              speed: liveCarState.speed,
              steer: liveCarState.steer,
              signal: useGameStore.getState().turnSignal,
            },
            true,
          );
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
        } else if (res.room) {
          // Snap local car next to the server-assigned slot near the host
          const me = res.room.players.find((p) => p.id === socket.id);
          if (me) {
            const wp = roadToWorld(me.s, me.lateral, res.room.seed, res.room.biome);
            liveCarState.s = me.s;
            liveCarState.lateral = me.lateral;
            liveCarState.x = wp.x;
            liveCarState.y = wp.y;
            liveCarState.z = wp.z;
            liveCarState.yaw = wp.yaw;
            liveCarState.pitch = wp.pitch;
            liveCarState.speed = me.speed || 24;
            this.sendState(
              {
                s: liveCarState.s,
                lateral: liveCarState.lateral,
                x: liveCarState.x,
                y: liveCarState.y,
                z: liveCarState.z,
                yaw: liveCarState.yaw,
                pitch: liveCarState.pitch,
                roll: 0,
                speed: liveCarState.speed,
                steer: 0,
                signal: useGameStore.getState().turnSignal,
              },
              true,
            );
          }
        }
        resolve(res || { ok: false, error: 'No response from server.' });
      });
    });
  }

  public syncToHost(): void {
    const { hostId, myId, players, worldSeed, biome } = useGameStore.getState();
    if (!hostId || hostId === myId) return;
    const target = remotePlayerTargets.get(hostId) || players.find((p) => p.id === hostId);
    if (!target) return;
    const myIdx = Math.max(1, players.findIndex((p) => p.id === myId));
    const laneOffset = myIdx % 2 === 0 ? -3.0 : 3.0;
    liveCarState.s = Math.max(0, target.s + 10);
    liveCarState.lateral = Math.max(-4.5, Math.min(4.5, target.lateral + laneOffset));
    liveCarState.speed = target.speed || 24;
    const wp = roadToWorld(liveCarState.s, liveCarState.lateral, worldSeed, biome);
    liveCarState.x = wp.x;
    liveCarState.y = wp.y;
    liveCarState.z = wp.z;
    liveCarState.yaw = wp.yaw;
    liveCarState.pitch = wp.pitch;
    this.sendState(
      {
        s: liveCarState.s,
        lateral: liveCarState.lateral,
        x: liveCarState.x,
        y: liveCarState.y,
        z: liveCarState.z,
        yaw: liveCarState.yaw,
        pitch: liveCarState.pitch,
        roll: 0,
        speed: liveCarState.speed,
        steer: 0,
        signal: useGameStore.getState().turnSignal,
      },
      true,
    );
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

  public sendState(
    state: {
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
    },
    force = false,
  ): void {
    if (!this.socket?.connected || !useGameStore.getState().roomCode) return;
    const now = performance.now();
    // Lightweight ~16 Hz update rate
    if (!force && now - this.lastEmitTime < 62) return;
    this.lastEmitTime = now;
    this.socket.emit('player:state', state);
  }
}

export const mpClient = new MultiplayerClient();
