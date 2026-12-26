import React, { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { BIOMES, MAX_LATERAL, roadToWorld, type BiomeId } from '../shared/roadMath';
import {
  liveCarState,
  liveInput,
  useGameStore,
  type CarModelType,
} from '../store/gameStore';
import { mpClient } from '../multiplayer/socketClient';
import { soundEngine } from '../audio/soundEngine';
import { CarModel } from './CarModel';

interface PlayerCarProps {
  seed: number;
  biome: BiomeId;
  color: string;
  model: CarModelType;
}

const CRUISE_SPEED = 24; // ~86 km/h calm default pace
const MAX_SPEED = 92;    // ~331 km/h top speed (no low 158 cap!)
const MIN_SPEED = 8;     // ~29 km/h

/**
 * Local player vehicle with relaxing endless auto-cruise, smooth steering,
 * subtle body roll & suspension, responsive chase camera, and multiplayer sync.
 */
export const PlayerCar: React.FC<PlayerCarProps> = ({ seed, biome, color, model }) => {
  const carGroupRef = useRef<THREE.Group>(null);
  const bodyTiltRef = useRef<THREE.Group>(null);
  const steerRef = useRef(0);
  const speedRef = useRef(CRUISE_SPEED);
  const brakingRef = useRef(false);
  const lastHudSync = useRef(0);
  const bobPhase = useRef(0);

  const { camera, size } = useThree();
  const camTargetPos = useRef(new THREE.Vector3(0, 4.5, 11));
  const camLookAt = useRef(new THREE.Vector3(0, 1.5, -12));
  const tmpVec = useRef(new THREE.Vector3());

  const nightMode = useGameStore((s) => s.nightMode);
  const headlightsOn = useGameStore((s) => s.headlightsOn);
  const accentColor = BIOMES[biome].edgeLineColor;

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const store = useGameStore.getState();
    const isPlaying = store.mode === 'playing';
    const isMenu = store.mode === 'menu';

    // Handle reset request
    if (liveCarState.resetRequested) {
      liveCarState.resetRequested = false;
      liveCarState.lateral = 0;
      liveCarState.steer = 0;
      liveCarState.speed = CRUISE_SPEED;
      liveCarState.roll = 0;
      steerRef.current = 0;
    }

    // Driving & autopilot in menu
    if (isMenu) {
      liveCarState.speed += (18 - liveCarState.speed) * Math.min(1, dt * 2.5);
      // Gentle scenic weaving in background menu
      const desiredLateral = Math.sin(liveCarState.s * 0.012) * 1.4;
      liveCarState.lateral += (desiredLateral - liveCarState.lateral) * Math.min(1, dt * 1.8);
      liveCarState.steer = (desiredLateral - liveCarState.lateral) * 0.25;
      brakingRef.current = false;
    } else if (isPlaying) {
      // Speed control (smooth auto-cruise with optional gas/brake)
      let targetSpeed = CRUISE_SPEED;
      if (liveInput.accelerate) targetSpeed = MAX_SPEED;
      if (liveInput.brake) targetSpeed = MIN_SPEED;
      brakingRef.current = liveInput.brake;

      const accelRate = liveInput.brake ? 32 : liveInput.accelerate ? 22 : 7.5;
      if (liveCarState.speed < targetSpeed) {
        liveCarState.speed = Math.min(targetSpeed, liveCarState.speed + accelRate * dt);
      } else {
        liveCarState.speed = Math.max(targetSpeed, liveCarState.speed - accelRate * dt);
      }

      // Smooth steering input
      const steerInput = (liveInput.right ? 1 : 0) - (liveInput.left ? 1 : 0);
      const steerLerp = steerInput !== 0 ? 7.5 : 6.2;
      liveCarState.steer += (steerInput - liveCarState.steer) * Math.min(1, dt * steerLerp);

      // Lateral road movement (naturally follows road curvature)
      const lateralSpeed = 10.2 * (0.65 + Math.min(1.4, liveCarState.speed / 44) * 0.45);
      liveCarState.lateral += liveCarState.steer * lateralSpeed * dt;
      // Soft shoulder clamp so player never falls off the world
      if (liveCarState.lateral > MAX_LATERAL) {
        liveCarState.lateral = MAX_LATERAL;
        liveCarState.steer *= 0.85;
      } else if (liveCarState.lateral < -MAX_LATERAL) {
        liveCarState.lateral = -MAX_LATERAL;
        liveCarState.steer *= 0.85;
      }
    } else {
      // Paused: hold position
      brakingRef.current = false;
    }

    // Advance along endless road
    const moveFactor = isPlaying || isMenu ? 1 : 0;
    const sampleHere = roadToWorld(liveCarState.s, liveCarState.lateral, seed, biome);
    const slopeScale = 1 / Math.sqrt(1 + Math.tan(sampleHere.yaw) ** 2);
    const ds = liveCarState.speed * slopeScale * dt * moveFactor;

    liveCarState.s += ds;
    liveCarState.distance += liveCarState.speed * dt * moveFactor;

    const worldPos = roadToWorld(liveCarState.s, liveCarState.lateral, seed, biome);
    liveCarState.x = worldPos.x;
    liveCarState.y = worldPos.y;
    liveCarState.z = worldPos.z;
    liveCarState.yaw = worldPos.yaw - liveCarState.steer * 0.16;
    liveCarState.pitch = worldPos.pitch;
    liveCarState.roll = -liveCarState.steer * 0.055;

    steerRef.current = -liveCarState.steer;
    speedRef.current = isPlaying || isMenu ? liveCarState.speed : 0;

    // Subtle suspension bounce
    bobPhase.current += dt * (liveCarState.speed * 0.55);
    const suspensionBounce = isPlaying || isMenu ? Math.sin(bobPhase.current) * 0.018 : 0;

    // Apply transform to vehicle
    if (carGroupRef.current) {
      carGroupRef.current.position.set(worldPos.x, worldPos.y + 0.04, worldPos.z);
      carGroupRef.current.rotation.set(worldPos.pitch, liveCarState.yaw, 0, 'YXZ');
    }
    if (bodyTiltRef.current) {
      bodyTiltRef.current.position.y = suspensionBounce;
      bodyTiltRef.current.rotation.z = liveCarState.roll;
      bodyTiltRef.current.rotation.x = liveInput.brake
        ? -0.025
        : liveInput.accelerate
          ? 0.018
          : 0;
    }

    // Responsive chase camera (adapts cleanly to portrait vs landscape)
    const isPortrait = size.height > size.width;
    const camDist = isMenu ? 10.5 : isPortrait ? 11.4 : 8.8;
    const camHeight = isMenu ? 4.4 : isPortrait ? 4.6 : 3.55;
    const menuOrbit = isMenu ? Math.sin(performance.now() * 0.00025) * 2.2 : 0;

    const backYaw = worldPos.yaw;
    const desiredCamX = worldPos.x + Math.sin(backYaw) * camDist + menuOrbit;
    const desiredCamZ = worldPos.z + Math.cos(backYaw) * camDist;
    const desiredCamY = worldPos.y + camHeight;

    camTargetPos.current.set(desiredCamX, desiredCamY, desiredCamZ);
    camera.position.lerp(camTargetPos.current, isMenu ? 0.06 : Math.min(1, dt * 8.5));

    const ahead = roadToWorld(liveCarState.s + 22, liveCarState.lateral * 0.35, seed, biome);
    tmpVec.current.set(ahead.x, ahead.y + 1.15, ahead.z);
    camLookAt.current.lerp(tmpVec.current, Math.min(1, dt * 9.0));
    camera.lookAt(camLookAt.current);

    // Subtle speed-based FOV breathing
    const targetFov = (isPortrait ? 64 : 58) + Math.min(18, Math.max(-4, (liveCarState.speed - CRUISE_SPEED) / 3.8));
    if ('fov' in camera) {
      const pCam = camera as THREE.PerspectiveCamera;
      pCam.fov += (targetFov - pCam.fov) * Math.min(1, dt * 3.5);
      pCam.updateProjectionMatrix();
    }

    // Update procedural audio engine
    const speedKmh = Math.round(liveCarState.speed * 3.6);
    soundEngine.update({
      active: isPlaying,
      speedKmh,
      muted: store.muted,
      masterVolume: store.masterVolume,
      engineVolume: store.engineVolume,
      ambientVolume: store.ambientVolume,
      musicVolume: store.musicVolume,
    });

    // Throttled HUD telemetry update (~8 Hz)
    const now = performance.now();
    if (now - lastHudSync.current > 125) {
      lastHudSync.current = now;
      store.setTelemetry(speedKmh, liveCarState.distance / 1000);
    }

    // Emit lightweight multiplayer state (~16 Hz), including while in room lobby so joiners spawn right next to host
    if (store.roomCode && (isPlaying || isMenu)) {
      mpClient.sendState({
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
      });
    }
  });

  return (
    <group ref={carGroupRef}>
      <group ref={bodyTiltRef}>
        <CarModel
          color={color}
          model={model}
          accentColor={accentColor}
          steerRef={steerRef}
          speedRef={speedRef}
          brakingRef={brakingRef}
          headlightsOn={headlightsOn}
          nightMode={nightMode}
        />
      </group>
    </group>
  );
};
