import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DIST_DIR = path.resolve(__dirname, '..', 'dist');
const PORT = Number(process.env.PORT || 3001);
const MAX_PLAYERS_PER_ROOM = 8;

const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const VALID_BIOMES = new Set(['countryside', 'mountains', 'forest', 'desert', 'autobahn']);
const VALID_MODELS = new Set(['coupe', 'suv', 'sport', 'hyper', 'gt', 'truck']);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

/** @type {Map<string, { code: string, seed: number, biome: string, hostId: string, players: Map<string, any> }>} */
const rooms = new Map();

function generateRoomCode() {
  for (let attempt = 0; attempt < 20; attempt++) {
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return String(Date.now()).slice(-6);
}

function sanitizeUsername(name) {
  const cleaned = String(name || 'Driver')
    .replace(/[\r\n\t<>]/g, '')
    .trim()
    .slice(0, 18);
  return cleaned || 'Driver';
}

function sanitizeColor(color) {
  return /^#[0-9a-fA-F]{6}$/.test(String(color || '')) ? String(color) : '#38bdf8';
}

function sanitizeModel(model) {
  return VALID_MODELS.has(model) ? model : 'coupe';
}

function sanitizeBiome(biome) {
  return VALID_BIOMES.has(biome) ? biome : 'countryside';
}

function serializeRoom(room) {
  return {
    code: room.code,
    seed: room.seed,
    biome: room.biome,
    hostId: room.hostId,
    players: Array.from(room.players.values()),
  };
}

function removePlayerFromRoom(socket, io) {
  const code = socket.data.roomCode;
  if (!code) return;
  const room = rooms.get(code);
  socket.data.roomCode = null;
  socket.leave(code);
  if (!room) return;

  room.players.delete(socket.id);
  if (room.players.size === 0) {
    rooms.delete(code);
    return;
  }

  if (room.hostId === socket.id) {
    const nextHost = room.players.keys().next().value;
    room.hostId = nextHost;
  }

  io.to(code).emit('room:updated', serializeRoom(room));
  io.to(code).emit('player:left', { id: socket.id });
}

function serveStatic(req, res) {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        ok: true,
        rooms: rooms.size,
        players: Array.from(rooms.values()).reduce((sum, r) => sum + r.players.size, 0),
      }),
    );
    return;
  }

  if (!fs.existsSync(DIST_DIR)) {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('NEON ROADS multiplayer server is running. Build the client with `npm run build`.');
    return;
  }

  const safePath = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(DIST_DIR, safePath === '/' ? 'index.html' : safePath);

  if (!filePath.startsWith(DIST_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(serveStatic);

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
  transports: ['websocket', 'polling'],
  pingInterval: 10000,
  pingTimeout: 8000,
});

io.on('connection', (socket) => {
  socket.data.roomCode = null;

  socket.on('room:create', (payload = {}, ack) => {
    removePlayerFromRoom(socket, io);

    const code = generateRoomCode();
    const seed = Math.floor(Math.random() * 1_000_000_000) + 1;
    const biome = sanitizeBiome(payload.biome);

    const player = {
      id: socket.id,
      username: sanitizeUsername(payload.username),
      carColor: sanitizeColor(payload.carColor),
      carModel: sanitizeModel(payload.carModel),
      s: 0,
      lateral: 0,
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      pitch: 0,
      roll: 0,
      speed: 0,
      steer: 0,
      signal: 'none',
    };

    const room = {
      code,
      seed,
      biome,
      hostId: socket.id,
      players: new Map([[socket.id, player]]),
    };

    rooms.set(code, room);
    socket.join(code);
    socket.data.roomCode = code;

    const snapshot = serializeRoom(room);
    if (typeof ack === 'function') ack({ ok: true, room: snapshot });
    socket.emit('room:updated', snapshot);
  });

  socket.on('room:join', (payload = {}, ack) => {
    const code = String(payload.code || '')
      .trim()
      .toUpperCase();

    const room = rooms.get(code);
    if (!room) {
      if (typeof ack === 'function') ack({ ok: false, error: 'Room not found. Check the code and try again.' });
      return;
    }

    if (room.players.size >= MAX_PLAYERS_PER_ROOM && !room.players.has(socket.id)) {
      if (typeof ack === 'function') ack({ ok: false, error: `Room is full (max ${MAX_PLAYERS_PER_ROOM} players).` });
      return;
    }

    removePlayerFromRoom(socket, io);

    // Spawn near the host's current road position in a neighboring lane
    // so both players immediately see each other on the road!
    const hostPlayer = room.players.get(room.hostId) || room.players.values().next().value;
    const baseS = hostPlayer && Number.isFinite(hostPlayer.s) ? hostPlayer.s : 0;
    const slotIndex = room.players.size;
    const laneOffsets = [-3.2, 3.2, -1.6, 1.6, -4.0, 4.0, 0, 2.4];
    const lateral = laneOffsets[slotIndex % laneOffsets.length];
    // Stagger slightly forward/back so every car is clearly visible in camera view
    const staggerS = baseS + (slotIndex % 2 === 0 ? 6 : -4) * Math.ceil(slotIndex / 2);

    const player = {
      id: socket.id,
      username: sanitizeUsername(payload.username),
      carColor: sanitizeColor(payload.carColor),
      carModel: sanitizeModel(payload.carModel),
      s: Math.max(0, staggerS),
      lateral,
      x: lateral,
      y: hostPlayer ? hostPlayer.y : 0,
      z: -Math.max(0, staggerS),
      yaw: hostPlayer ? hostPlayer.yaw : 0,
      pitch: hostPlayer ? hostPlayer.pitch : 0,
      roll: 0,
      speed: hostPlayer ? hostPlayer.speed : 24,
      steer: 0,
      signal: 'none',
    };

    room.players.set(socket.id, player);
    socket.join(code);
    socket.data.roomCode = code;

    const snapshot = serializeRoom(room);
    if (typeof ack === 'function') ack({ ok: true, room: snapshot });
    io.to(code).emit('room:updated', snapshot);
  });

  socket.on('room:leave', () => {
    removePlayerFromRoom(socket, io);
  });

  socket.on('room:biome', (payload = {}) => {
    const code = socket.data.roomCode;
    if (!code) return;
    const room = rooms.get(code);
    if (!room || room.hostId !== socket.id) return;
    room.biome = sanitizeBiome(payload.biome);
    io.to(code).emit('room:biome', { biome: room.biome });
  });

  socket.on('player:profile', (payload = {}) => {
    const code = socket.data.roomCode;
    if (!code) return;
    const room = rooms.get(code);
    if (!room) return;
    const player = room.players.get(socket.id);
    if (!player) return;

    if (payload.username !== undefined) player.username = sanitizeUsername(payload.username);
    if (payload.carColor !== undefined) player.carColor = sanitizeColor(payload.carColor);
    if (payload.carModel !== undefined) player.carModel = sanitizeModel(payload.carModel);

    io.to(code).emit('room:updated', serializeRoom(room));
  });

  socket.on('player:state', (state) => {
    const code = socket.data.roomCode;
    if (!code || !state || typeof state !== 'object') return;
    const room = rooms.get(code);
    if (!room) return;
    const player = room.players.get(socket.id);
    if (!player) return;

    const num = (v, fallback) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
    player.s = num(state.s, player.s);
    player.lateral = num(state.lateral, player.lateral);
    player.x = num(state.x, player.x);
    player.y = num(state.y, player.y);
    player.z = num(state.z, player.z);
    player.yaw = num(state.yaw, player.yaw);
    player.pitch = num(state.pitch, player.pitch);
    player.roll = num(state.roll, player.roll);
    player.speed = num(state.speed, player.speed);
    player.steer = num(state.steer, player.steer);
    if (
      state.signal === 'none' ||
      state.signal === 'left' ||
      state.signal === 'right' ||
      state.signal === 'hazard'
    ) {
      player.signal = state.signal;
    }

    socket.to(code).emit('player:moved', {
      id: socket.id,
      s: player.s,
      lateral: player.lateral,
      x: player.x,
      y: player.y,
      z: player.z,
      yaw: player.yaw,
      pitch: player.pitch,
      roll: player.roll,
      speed: player.speed,
      steer: player.steer,
      signal: player.signal || 'none',
      t: Date.now(),
    });
  });

  socket.on('disconnect', () => {
    removePlayerFromRoom(socket, io);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[NEON ROADS] server listening on http://localhost:${PORT}`);
});
