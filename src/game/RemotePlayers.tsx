import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { roadToWorld } from '../shared/roadMath';
import { useGameStore, type PlayerInfo, type TurnSignal } from '../store/gameStore';
import { remotePlayerTargets } from '../multiplayer/socketClient';
import { CarModel } from './CarModel';

function createLabelTexture(text: string, accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = 'rgba(10, 15, 28, 0.82)';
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

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 3;
    ctx.stroke();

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
  const [signal, setSignal] = React.useState<TurnSignal>(player.signal || 'none');
  const signalRef = useRef<TurnSignal>(player.signal || 'none');

  const nightMode = useGameStore((s) => s.nightMode);
  const worldSeed = useGameStore((s) => s.worldSeed);
  const biome = useGameStore((s) => s.biome);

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

    // Predict forward position along road coordinate `s` so remote cars stay 100% locked
    // on the exact same road surface, height, and curve at any speed!
    const packetAge = Math.min(0.18, Math.max(0, (performance.now() - target.lastUpdate) / 1000));
    const predS = Math.max(0, target.s + target.speed * packetAge);
    const wp = roadToWorld(predS, target.lateral, worldSeed, biome);

    const dx = wp.x - groupRef.current.position.x;
    const dy = wp.y + 0.04 - groupRef.current.position.y;
    const dz = wp.z - groupRef.current.position.z;
    const distSq = dx * dx + dy * dy + dz * dz;

    const alpha = distSq > 1600 ? 1 : 1 - Math.exp(-14 * dt);
    groupRef.current.position.x += dx * alpha;
    groupRef.current.position.y += dy * alpha;
    groupRef.current.position.z += dz * alpha;

    groupRef.current.rotation.order = 'YXZ';
    groupRef.current.rotation.y += (wp.yaw - target.steer * 0.16 - groupRef.current.rotation.y) * alpha;
    groupRef.current.rotation.x += (wp.pitch - groupRef.current.rotation.x) * alpha;
    groupRef.current.rotation.z += (-target.steer * 0.055 - groupRef.current.rotation.z) * alpha;

    steerRef.current = -target.steer;
    speedRef.current = target.speed;

    const nextSig = target.signal || 'none';
    if (nextSig !== signalRef.current) {
      signalRef.current = nextSig;
      setSignal(nextSig);
    }
  });

  const initialPos = useMemo(
    () => roadToWorld(player.s || 0, player.lateral || 0, worldSeed, biome),
    [player.s, player.lateral, worldSeed, biome],
  );

  return (
    <group ref={groupRef} position={[initialPos.x, initialPos.y + 0.04, initialPos.z]}>
      <CarModel
        color={player.carColor}
        model={player.carModel}
        accentColor={player.carColor}
        steerRef={steerRef}
        speedRef={speedRef}
        brakingRef={brakingRef}
        headlightsOn={nightMode}
        nightMode={nightMode}
        turnSignal={signal}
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
