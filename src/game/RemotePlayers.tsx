import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore, type PlayerInfo } from '../store/gameStore';
import { remotePlayerTargets } from '../multiplayer/socketClient';
import { CarModel } from './CarModel';

function createLabelTexture(text: string, accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Pill background
    ctx.fillStyle = 'rgba(10, 15, 28, 0.78)';
    const radius = 20;
    const x = 16;
    const y = 10;
    const w = 224;
    const h = 44;
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
    ctx.fill();

    // Accent border
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Username text
    ctx.font = '600 24px "Space Grotesk", sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text.slice(0, 16), 128, 33);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

const RemoteCar: React.FC<{ player: PlayerInfo }> = ({ player }) => {
  const groupRef = useRef<THREE.Group>(null);
  const steerRef = useRef(0);
  const speedRef = useRef(player.speed || 0);
  const brakingRef = useRef(false);
  const nightMode = useGameStore((s) => s.nightMode);

  const labelTex = useMemo(
    () => createLabelTexture(player.username, player.carColor),
    [player.username, player.carColor],
  );

  useEffect(() => {
    return () => {
      labelTex.dispose();
    };
  }, [labelTex]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const target = remotePlayerTargets.get(player.id);
    if (!target || !groupRef.current) return;

    // Lightweight dead-reckoning extrapolation so high-speed remote cars glide smoothly between 16Hz packets
    const packetAge = Math.min(0.18, Math.max(0, (performance.now() - target.lastUpdate) / 1000));
    const predX = target.x - Math.sin(target.yaw) * target.speed * packetAge;
    const predZ = target.z - Math.cos(target.yaw) * target.speed * packetAge;

    const dx = predX - groupRef.current.position.x;
    const dy = target.y + 0.04 - groupRef.current.position.y;
    const dz = predZ - groupRef.current.position.z;
    const distSq = dx * dx + dy * dy + dz * dz;

    // Snap immediately on large jumps (spawn / sync to host); otherwise frame-rate-independent lerp
    const alpha = distSq > 1600 ? 1 : 1 - Math.exp(-14 * dt);
    groupRef.current.position.x += dx * alpha;
    groupRef.current.position.y += dy * alpha;
    groupRef.current.position.z += dz * alpha;

    groupRef.current.rotation.order = 'YXZ';
    groupRef.current.rotation.y += (target.yaw - groupRef.current.rotation.y) * alpha;
    groupRef.current.rotation.x += (target.pitch - groupRef.current.rotation.x) * alpha;
    groupRef.current.rotation.z += (target.roll - groupRef.current.rotation.z) * alpha;

    steerRef.current = -target.steer;
    speedRef.current = target.speed;
  });

  return (
    <group ref={groupRef} position={[player.x, player.y + 0.04, player.z]}>
      <CarModel
        color={player.carColor}
        model={player.carModel}
        accentColor={player.carColor}
        steerRef={steerRef}
        speedRef={speedRef}
        brakingRef={brakingRef}
        headlightsOn
        nightMode={nightMode}
        isRemote
      />
      <sprite position={[0, 2.55, 0]} scale={[3.4, 0.85, 1]}>
        <spriteMaterial map={labelTex} transparent depthWrite={false} fog={false} />
      </sprite>
    </group>
  );
};

export const RemotePlayers: React.FC = () => {
  const players = useGameStore((s) => s.players);
  const myId = useGameStore((s) => s.myId);

  const remoteList = players.filter((p) => p.id !== myId);
  if (remoteList.length === 0) return null;

  return (
    <>
      {remoteList.map((player) => (
        <RemoteCar key={player.id} player={player} />
      ))}
    </>
  );
};
