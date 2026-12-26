# NEON ROADS

A relaxing, lightweight, responsive 3D endless driving experience built with **React**, **TypeScript**, **Three.js**, **React Three Fiber**, **Drei**, **Zustand**, **Socket.IO**, and **Node.js**.

Inspired by the calm, endless driving philosophy of *Slow Roads* with an original minimalist neon-lit highway aesthetic.

## Features

- **Endless Procedural World**: Deterministic seeded roads, rolling hills, valleys, mountains, instanced trees/cacti, rocks, grass, occasional roadside landmarks, gradient sky dome, and drifting clouds.
- **4 Environments**: Green Countryside, Alpine Twilight, Misty Forest, and Neon Canyon.
- **Smooth Driving**: Relaxing auto-cruise forward motion, smooth steering, road curvature following, subtle suspension bounce, and body roll/pitch.
- **Responsive Desktop & Mobile Controls**:
  - **Desktop**: `A`/`D` or Arrow keys to steer, `W`/`S` or Up/Down to speed up/slow down, `Space` to reset, `ESC` to pause.
  - **Mobile/Tablet**: Automatic device detection with large multi-touch steering, speed, and reset controls, safe-area insets, and overscroll prevention.
- **Multiplayer (up to 8 players)**: Create or join private rooms with a 6-character code. All players share the exact same world seed and biome, see each other's interpolated cars and usernames in real time, and sync cleanly on disconnect.
- **Vehicle Customization**: Choose between Coupe, Sport, or SUV and 8 colors.
- **Procedural Audio**: Web Audio engine hum, wind ambience, and calm ambient synth pad with volume controls and mute.
- **Performance Presets**: Low, Medium, and High graphics quality with adaptive DPR, instanced meshes, and reusable ring-buffer road/terrain geometry.

## Local Development

```bash
npm install
npm run dev
```

This starts both:
- Socket.IO multiplayer server on `http://localhost:3001`
- Vite dev server (with `/socket.io` proxy) on `http://localhost:5173`

## Production Build & Self-Hosting

```bash
npm run build
npm start
```

The Node.js server (`server/index.js`) serves the compiled `dist/` frontend, handles `/health`, and runs Socket.IO on `process.env.PORT || 3001`.

### Deployment Options
- **Single-service hosting (Render, Railway, Fly.io)**:
  - Build command: `npm install && npm run build`
  - Start command: `npm start`
  - Health check path: `/health`
- **Mobile Testing on LAN**: Start `npm run dev` and open `http://<your-computer-ip>:5173` on your phone (same Wi-Fi).
