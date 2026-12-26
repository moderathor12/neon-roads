import React, { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { BIOMES, MAX_LATERAL, roadToWorld, type BiomeId } from '../shared/roadMath';
import {
  CAR_SPECS,
  liveCarState,
  liveInput,
  useGameStore,
  type CarModelType,
} from '../store/gameStore';
import { mpClient, remotePlayerTargets } from '../multiplayer/socketClient';
import { soundEngine } from '../audio/soundEngine';
import { CarModel } from './CarModel';

interface PlayerCarProps {
  seed: number;
  biome: BiomeId;
  color: string;
  model: CarModelType;
}

const CRUISE_SPEED = 24; // ~86 km/h calm default pace
const MIN_SPEED = 0;     // Full stop (0 km/h) supported!

// Collision envelope (meters)
const COLLIDE_HALF_WIDTH = 2.05;
const COLLIDE_HALF_LENGTH = 4.55;

/**
 * Local player vehicle with:
 * - Full stop (0 km/h) up to 331 km/h
 * - 4 camera modes (chase, far, hood, cockpit)
 * - Zero high-speed forward/back camera jitter (road-relative smooth camera)
 * - Soft multiplayer car-to-car collision & bounce
 */
export const PlayerCar: React.FC<PlayerCarProps> = ({ seed, biome, color, model }) => {
  const carGroupRef = useRef<THREE.Group>(null);
  const bodyTiltRef = useRef<THREE.Group>(null);
  const steerRef = useRef(0);
  const speedRef = useRef(CRUISE_SPEED);
  const brakingRef = useRef(false);
  const lastHudSync = useRef(0);
  const bobPhase = useRef(0);
  const shakeRef = useRef(0);
  const camLateralOffset = useRef(0);
  const camHeightOffset = useRef(3.55);
  const lastFov = useRef(58);
  const parkedRef = useRef(false);

  const { camera, size } = useThree();
  const tmpVec = useRef(new THREE.Vector3());

  const nightMode = useGameStore((s) => s.nightMode);
  const headlightsOn = useGameStore((s) => s.headlightsOn);
  const cameraMode = useGameStore((s) => s.cameraMode);
  const turnSignal = useGameStore((s) => s.turnSignal);
  const accentColor = BIOMES[biome].edgeLineColor;

  // Immediately broadcast turn signal / SOS changes with zero throttle delay
  React.useEffect(() => {
    if (useGameStore.getState().roomCode) {
      mpClient.sendState(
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
          signal: turnSignal,
        },
        true,
      );
    }
  }, [turnSignal]);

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
      parkedRef.current = false;
    }

    // Driving & autopilot in menu
    if (isMenu) {
      const k = 1 - Math.exp(-2.6 * dt);
      liveCarState.speed += (18 - liveCarState.speed) * k;
      const desiredLateral = Math.sin(liveCarState.s * 0.012) * 1.4;
      liveCarState.lateral += (desiredLateral - liveCarState.lateral) * (1 - Math.exp(-1.8 * dt));
      liveCarState.steer = (desiredLateral - liveCarState.lateral) * 0.25;
      brakingRef.current = false;
      parkedRef.current = false;
    } else if (isPlaying) {
      // Full stop support:
      // - Holding Brake (S / Down / -) smoothly slows all the way to 0 km/h and stays parked!
      // - Pressing Accelerate (W / Up / +) releases park and boosts up to 331 km/h.
      // - When neither is pressed: cruises calmly unless stopped at 0 km/h.
      const spec = CAR_SPECS[store.carModel];
      const maxSpeed = spec.maxSpeedMs;

      if (liveInput.accelerate) {
        parkedRef.current = false;
      }

      let targetSpeed = parkedRef.current ? 0 : CRUISE_SPEED;
      if (liveInput.accelerate) targetSpeed = maxSpeed;
      if (liveInput.brake) targetSpeed = MIN_SPEED;
      brakingRef.current = liveInput.brake || liveCarState.speed < 0.2;

      const accelRate = liveInput.brake ? 36 : liveInput.accelerate ? spec.accelRate : 8.5;
      if (liveCarState.speed < targetSpeed) {
        liveCarState.speed = Math.min(targetSpeed, liveCarState.speed + accelRate * dt);
      } else {
        liveCarState.speed = Math.max(targetSpeed, liveCarState.speed - accelRate * dt);
      }

      // Snap cleanly to exact 0 km/h and stay stopped until gas is pressed
      if (liveInput.brake && liveCarState.speed < 0.35) {
        liveCarState.speed = 0;
        parkedRef.current = true;
      }

      // Steering (scales gently down at very low/stopped speed so it feels natural)
      const steerInput = (liveInput.right ? 1 : 0) - (liveInput.left ? 1 : 0);
      const steerLerp = 1 - Math.exp(-(steerInput !== 0 ? 8.5 : 7.0) * dt);
      liveCarState.steer += (steerInput - liveCarState.steer) * steerLerp;

      const moveFactorSteer = Math.min(1, liveCarState.speed / 6.0);
      const lateralSpeed = 10.4 * (0.65 + Math.min(1.35, liveCarState.speed / 44) * 0.42);
      liveCarState.lateral += liveCarState.steer * lateralSpeed * moveFactorSteer * dt;

      if (liveCarState.lateral > MAX_LATERAL) {
        liveCarState.lateral = MAX_LATERAL;
        liveCarState.steer *= 0.85;
      } else if (liveCarState.lateral < -MAX_LATERAL) {
        liveCarState.lateral = -MAX_LATERAL;
        liveCarState.steer *= 0.85;
      }
    } else {
      brakingRef.current = false;
    }

    // Advance steadily along endless road (no curve slopeScale surge!)
    const moveFactor = isPlaying || isMenu ? 1 : 0;
    liveCarState.s += liveCarState.speed * dt * moveFactor;
    liveCarState.distance += liveCarState.speed * dt * moveFactor;

    // Soft multiplayer car-to-car collision check (in road coordinates s / lateral)
    if (isPlaying && store.roomCode && remotePlayerTargets.size > 0) {
      remotePlayerTargets.forEach((other) => {
        const ds = liveCarState.s - other.s;
        const dLat = liveCarState.lateral - other.lateral;
        if (Math.abs(ds) < COLLIDE_HALF_LENGTH && Math.abs(dLat) < COLLIDE_HALF_WIDTH) {
          const overlapS = COLLIDE_HALF_LENGTH - Math.abs(ds);
          const overlapLat = COLLIDE_HALF_WIDTH - Math.abs(dLat);

          if (overlapLat <= overlapS * 0.85) {
            // Side-by-side bump: push apart laterally
            const pushSign = dLat >= 0 ? 1 : -1;
            liveCarState.lateral += pushSign * (overlapLat + 0.08);
            liveCarState.roll += pushSign * 0.05;
            liveCarState.speed = Math.max(0, liveCarState.speed * 0.96);
          } else {
            // Front-to-rear bump: separate along road and equalize speed gently
            const pushS = ds >= 0 ? 1 : -1;
            liveCarState.s = Math.max(0, liveCarState.s + pushS * (overlapS + 0.12));
            if (pushS < 0 && liveCarState.speed > other.speed) {
              // We rear-ended a slower car -> scrub down toward their speed
              liveCarState.speed = Math.max(0, other.speed * 0.9 + liveCarState.speed * 0.1);
            } else if (pushS > 0 && other.speed > liveCarState.speed) {
              // Nudged from behind -> slight forward boost
              liveCarState.speed = Math.min(CAR_SPECS[store.carModel].maxSpeedMs, liveCarState.speed + 4.5);
              parkedRef.current = false;
            }
          }

          // Keep inside road bounds after collision
          liveCarState.lateral = Math.max(-MAX_LATERAL, Math.min(MAX_LATERAL, liveCarState.lateral));
          // Subtle impact camera shake
          shakeRef.current = Math.min(0.28, shakeRef.current + 0.16);
        }
      });
    }

    // Decay camera shake smoothly
    shakeRef.current *= Math.exp(-9.0 * dt);

    // Single authoritative roadToWorld calculation per frame
    const worldPos = roadToWorld(liveCarState.s, liveCarState.lateral, seed, biome);
    liveCarState.x = worldPos.x;
    liveCarState.y = worldPos.y;
    liveCarState.z = worldPos.z;
    liveCarState.yaw = worldPos.yaw - liveCarState.steer * 0.16;
    liveCarState.pitch = worldPos.pitch;
    liveCarState.roll = -liveCarState.steer * 0.055;

    steerRef.current = -liveCarState.steer;
    speedRef.current = isPlaying || isMenu ? liveCarState.speed : 0;

    // Per-model eye heights & body reference so EVERY car's cockpit sits cleanly inside the cabin
    const modelCockpitEyeY: Record<CarModelType, number> = {
      hyper: 1.15,
      sport: 1.24,
      gt: 1.27,
      coupe: 1.31,
      suv: 1.47,
      truck: 1.48,
    };

    // Subtle, alias-free suspension bounce (clamped frequency so 300+ km/h NEVER vibrates!)
    const speedFactor = Math.min(1, liveCarState.speed / 12);
    const bounceFreq = Math.min(10.5, liveCarState.speed * 0.22);
    bobPhase.current += dt * bounceFreq;
    const isCockpit = cameraMode === 'cockpit';
    const suspensionBounce =
      (isPlaying || isMenu) && speedFactor > 0.02 && !isCockpit
        ? Math.sin(bobPhase.current) * 0.008 * speedFactor
        : 0;

    // Apply transform to vehicle
    if (carGroupRef.current) {
      carGroupRef.current.position.set(worldPos.x, worldPos.y + 0.04, worldPos.z);
      carGroupRef.current.rotation.set(worldPos.pitch, liveCarState.yaw, 0, 'YXZ');
    }
    if (bodyTiltRef.current) {
      bodyTiltRef.current.position.y = suspensionBounce;
      bodyTiltRef.current.rotation.z = liveCarState.roll;
      bodyTiltRef.current.rotation.x =
        liveInput.brake && liveCarState.speed > 0.5
          ? -0.028
          : liveInput.accelerate
            ? 0.018
            : 0;
    }

    // Frame-rate independent, JITTER-FREE road-locked camera
    const isPortrait = size.height > size.width;
    let targetDist = isPortrait ? 11.4 : 8.8;
    let targetHeight = isPortrait ? 4.6 : 3.55;
    let lookAheadDist = 24;
    let lookHeight = 1.15;
    let baseFov = isPortrait ? 64 : 58;

    if (isMenu) {
      targetDist = 10.5;
      targetHeight = 4.4;
      lookAheadDist = 22;
    } else if (cameraMode === 'far') {
      targetDist = isPortrait ? 16.5 : 13.8;
      targetHeight = isPortrait ? 7.2 : 5.8;
      lookAheadDist = 28;
      lookHeight = 1.4;
      baseFov = isPortrait ? 66 : 60;
    } else if (cameraMode === 'hood') {
      targetDist = -1.15;
      targetHeight = 1.18;
      lookAheadDist = 36;
      lookHeight = 0.95;
      baseFov = isPortrait ? 70 : 66;
    } else if (cameraMode === 'cockpit') {
      // Exact driver eye position inside THIS model's cabin (never above roof!)
      targetDist = 0.28;
      targetHeight = modelCockpitEyeY[model];
      lookAheadDist = 38;
      lookHeight = targetHeight - 0.14;
      baseFov = isPortrait ? 68 : 62;
    }

    const menuOrbit = isMenu ? Math.sin(performance.now() * 0.00025) * 2.2 : 0;
    const camSmooth = 1 - Math.exp(-8.5 * dt);

    // Smooth ONLY lateral offset & height; longitudinal distance is LOCKED to worldPos.s
    // so there is ZERO forward/backward rubber-banding at 330 km/h!
    const desiredCamLat = cameraMode === 'hood' || cameraMode === 'cockpit' ? 0 : liveCarState.steer * 0.35;
    camLateralOffset.current += (desiredCamLat - camLateralOffset.current) * camSmooth;
    camHeightOffset.current += (targetHeight - camHeightOffset.current) * camSmooth;

    const shakeX = shakeRef.current > 0.005 ? (Math.random() - 0.5) * shakeRef.current : 0;
    const shakeY = shakeRef.current > 0.005 ? (Math.random() - 0.5) * shakeRef.current * 0.7 : 0;

    const backYaw = worldPos.yaw;
    const camX = worldPos.x + Math.sin(backYaw) * targetDist + Math.cos(backYaw) * camLateralOffset.current + menuOrbit + shakeX;
    const camZ = worldPos.z + Math.cos(backYaw) * targetDist - Math.sin(backYaw) * camLateralOffset.current;
    const camY = worldPos.y + camHeightOffset.current + shakeY;

    camera.position.set(camX, camY, camZ);

    const ahead = roadToWorld(liveCarState.s + lookAheadDist, liveCarState.lateral * 0.35, seed, biome);
    tmpVec.current.set(ahead.x, ahead.y + lookHeight, ahead.z);
    camera.lookAt(tmpVec.current);

    // Speed-based FOV breathing — gentle inside cockpit so camera never pulls back away from roof!
    const fovBoost = isCockpit
      ? Math.min(4.5, Math.max(0, (liveCarState.speed - CRUISE_SPEED) / 14))
      : Math.min(16, Math.max(0, (liveCarState.speed - CRUISE_SPEED) / 4.2));
    const targetFov = baseFov + fovBoost;
    if ('fov' in camera) {
      const pCam = camera as THREE.PerspectiveCamera;
      const nextFov = lastFov.current + (targetFov - lastFov.current) * (1 - Math.exp(-4.0 * dt));
      if (Math.abs(nextFov - lastFov.current) > 0.04) {
        lastFov.current = nextFov;
        pCam.fov = nextFov;
        pCam.updateProjectionMatrix();
      }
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

    // Emit lightweight multiplayer state (~16 Hz), including in lobby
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
        signal: store.turnSignal,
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
          turnSignal={turnSignal}
          cockpitView={cameraMode === 'cockpit'}
        />
      </group>
    </group>
  );
};
