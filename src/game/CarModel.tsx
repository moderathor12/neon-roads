import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { CarModelType, TurnSignal } from '../store/gameStore';

interface CarModelProps {
  color: string;
  model: CarModelType;
  accentColor?: string;
  steerRef?: React.MutableRefObject<number>;
  speedRef?: React.MutableRefObject<number>;
  brakingRef?: React.MutableRefObject<boolean>;
  headlightsOn?: boolean;
  nightMode?: boolean;
  turnSignal?: TurnSignal;
  cockpitView?: boolean;
  isRemote?: boolean;
}

/**
 * Stylized low-poly vehicle collection with 6 distinct models:
 * - coupe (sleek balanced cruiser)
 * - sport (lower, wider, rear wing)
 * - suv (taller cabin, rugged stance)
 * - hyper (ultra-low wedge hypercar with big aero wing & neon edge)
 * - gt (modern grand tourer fastback with continuous front lightbar)
 * - truck (futuristic electric pickup with open bed & roof lightbar)
 */
let cachedBeamTex: THREE.CanvasTexture | null = null;
function getHeadlightBeamTexture(): THREE.CanvasTexture {
  if (cachedBeamTex) return cachedBeamTex;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw two soft feathered headlight beams fading cleanly forward into darkness
    const drawBeam = (cx: number) => {
      const grad = ctx.createRadialGradient(cx, 488, 6, cx, 270, 240);
      grad.addColorStop(0.0, 'rgba(255, 248, 214, 0.85)');
      grad.addColorStop(0.18, 'rgba(255, 244, 198, 0.42)');
      grad.addColorStop(0.55, 'rgba(255, 238, 185, 0.14)');
      grad.addColorStop(1.0, 'rgba(255, 238, 185, 0.0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(cx - 18, 505);
      ctx.quadraticCurveTo(cx - 125, 250, cx - 108, 12);
      ctx.lineTo(cx + 108, 12);
      ctx.quadraticCurveTo(cx + 125, 250, cx + 18, 505);
      ctx.closePath();
      ctx.fill();
    };

    drawBeam(92);
    drawBeam(164);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  cachedBeamTex = tex;
  return tex;
}

export const CarModel: React.FC<CarModelProps> = ({
  color,
  model,
  accentColor = '#38f2ff',
  steerRef,
  speedRef,
  brakingRef,
  headlightsOn = false,
  nightMode = false,
  turnSignal = 'none',
  cockpitView = false,
  isRemote = false,
}) => {
  const wheelFL = useRef<THREE.Group>(null);
  const wheelFR = useRef<THREE.Group>(null);
  const wheelRL = useRef<THREE.Group>(null);
  const wheelRR = useRef<THREE.Group>(null);
  const steeringWheelRef = useRef<THREE.Group>(null);
  const tailMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const leftBlinkRef = useRef<THREE.MeshStandardMaterial>(null);
  const rightBlinkRef = useRef<THREE.MeshStandardMaterial>(null);
  const leftRearBlinkRef = useRef<THREE.MeshStandardMaterial>(null);
  const rightRearBlinkRef = useRef<THREE.MeshStandardMaterial>(null);
  const dashLeftRef = useRef<THREE.MeshBasicMaterial>(null);
  const dashRightRef = useRef<THREE.MeshBasicMaterial>(null);

  const dims = useMemo(() => {
    switch (model) {
      case 'sport':
        return {
          bodyW: 1.92,
          bodyH: 0.44,
          bodyL: 4.35,
          cabinW: 1.48,
          cabinH: 0.44,
          cabinL: 1.95,
          cabinY: 0.94,
          cabinZ: 0.15,
          bodyY: 0.54,
          wheelRadius: 0.34,
          wheelTrack: 0.94,
          frontZ: -1.32,
          rearZ: 1.32,
          spoiler: true,
          hyperWing: false,
          bed: false,
          roofBar: false,
        };
      case 'hyper':
        return {
          bodyW: 2.04,
          bodyH: 0.38,
          bodyL: 4.6,
          cabinW: 1.36,
          cabinH: 0.38,
          cabinL: 1.85,
          cabinY: 0.84,
          cabinZ: 0.08,
          bodyY: 0.48,
          wheelRadius: 0.35,
          wheelTrack: 1.0,
          frontZ: -1.42,
          rearZ: 1.4,
          spoiler: false,
          hyperWing: true,
          bed: false,
          roofBar: false,
        };
      case 'gt':
        return {
          bodyW: 1.94,
          bodyH: 0.48,
          bodyL: 4.48,
          cabinW: 1.54,
          cabinH: 0.46,
          cabinL: 2.32,
          cabinY: 0.96,
          cabinZ: 0.25,
          bodyY: 0.55,
          wheelRadius: 0.35,
          wheelTrack: 0.95,
          frontZ: -1.36,
          rearZ: 1.32,
          spoiler: false,
          hyperWing: false,
          bed: false,
          roofBar: false,
        };
      case 'truck':
        return {
          bodyW: 2.04,
          bodyH: 0.64,
          bodyL: 4.8,
          cabinW: 1.84,
          cabinH: 0.62,
          cabinL: 1.95,
          cabinY: 1.24,
          cabinZ: -0.35,
          bodyY: 0.68,
          wheelRadius: 0.43,
          wheelTrack: 1.0,
          frontZ: -1.45,
          rearZ: 1.42,
          spoiler: false,
          hyperWing: false,
          bed: true,
          roofBar: true,
        };
      case 'suv':
        return {
          bodyW: 1.96,
          bodyH: 0.62,
          bodyL: 4.45,
          cabinW: 1.72,
          cabinH: 0.64,
          cabinL: 2.75,
          cabinY: 1.24,
          cabinZ: 0.32,
          bodyY: 0.68,
          wheelRadius: 0.4,
          wheelTrack: 0.96,
          frontZ: -1.34,
          rearZ: 1.34,
          spoiler: false,
          hyperWing: false,
          bed: false,
          roofBar: false,
        };
      default:
        return {
          bodyW: 1.84,
          bodyH: 0.5,
          bodyL: 4.2,
          cabinW: 1.5,
          cabinH: 0.5,
          cabinL: 2.1,
          cabinY: 1.02,
          cabinZ: 0.2,
          bodyY: 0.58,
          wheelRadius: 0.35,
          wheelTrack: 0.91,
          frontZ: -1.26,
          rearZ: 1.26,
          spoiler: false,
          hyperWing: false,
          bed: false,
          roofBar: false,
        };
    }
  }, [model]);

  const wheelGeo = useMemo(
    () => new THREE.CylinderGeometry(dims.wheelRadius, dims.wheelRadius, 0.26, isRemote ? 10 : 14),
    [dims.wheelRadius, isRemote],
  );
  const rimGeo = useMemo(
    () => new THREE.CylinderGeometry(dims.wheelRadius * 0.58, dims.wheelRadius * 0.58, 0.28, isRemote ? 6 : 8),
    [dims.wheelRadius, isRemote],
  );

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const speed = speedRef?.current ?? 0;
    const steer = steerRef?.current ?? 0;
    const spin = (speed / dims.wheelRadius) * dt;

    if (wheelFL.current) {
      wheelFL.current.rotation.y = steer * 0.42;
      wheelFL.current.children[0].rotation.x -= spin;
    }
    if (wheelFR.current) {
      wheelFR.current.rotation.y = steer * 0.42;
      wheelFR.current.children[0].rotation.x -= spin;
    }
    if (wheelRL.current) {
      wheelRL.current.children[0].rotation.x -= spin;
    }
    if (wheelRR.current) {
      wheelRR.current.children[0].rotation.x -= spin;
    }

    if (tailMatRef.current) {
      tailMatRef.current.emissiveIntensity = brakingRef?.current ? 3.8 : nightMode ? 2.6 : 1.55;
    }

    // Rotate interior steering wheel in cockpit view
    if (steeringWheelRef.current) {
      steeringWheelRef.current.rotation.z = steer * 1.45;
    }

    // Blink turn signals & SOS hazard lights at ~1.9 Hz
    const blinkPhase = Math.floor(performance.now() / 280) % 2 === 0;
    const leftOn = blinkPhase && (turnSignal === 'left' || turnSignal === 'hazard');
    const rightOn = blinkPhase && (turnSignal === 'right' || turnSignal === 'hazard');

    const amberHigh = turnSignal === 'hazard' ? 4.2 : 3.6;
    if (leftBlinkRef.current) leftBlinkRef.current.emissiveIntensity = leftOn ? amberHigh : 0.08;
    if (leftRearBlinkRef.current) leftRearBlinkRef.current.emissiveIntensity = leftOn ? amberHigh : 0.08;
    if (rightBlinkRef.current) rightBlinkRef.current.emissiveIntensity = rightOn ? amberHigh : 0.08;
    if (rightRearBlinkRef.current) rightRearBlinkRef.current.emissiveIntensity = rightOn ? amberHigh : 0.08;
    if (dashLeftRef.current) dashLeftRef.current.color.set(leftOn ? '#fbbf24' : '#1e293b');
    if (dashRightRef.current) dashRightRef.current.color.set(rightOn ? '#fbbf24' : '#1e293b');
  });

  const wheelPositions: Array<{ ref: React.RefObject<THREE.Group>; x: number; z: number }> = [
    { ref: wheelFL, x: -dims.wheelTrack, z: dims.frontZ },
    { ref: wheelFR, x: dims.wheelTrack, z: dims.frontZ },
    { ref: wheelRL, x: -dims.wheelTrack, z: dims.rearZ },
    { ref: wheelRR, x: dims.wheelTrack, z: dims.rearZ },
  ];

  const activeHeadlights = headlightsOn && nightMode;
  const headlightIntensity = activeHeadlights ? 4.4 : 0.25;
  const beamTexture = useMemo(() => getHeadlightBeamTexture(), []);

  return (
    <group>
      {/* Ground contact shadow */}
      <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[dims.bodyW + 0.55, dims.bodyL + 0.5]} />
        <meshBasicMaterial color="#05070e" transparent opacity={0.45} depthWrite={false} />
      </mesh>

      {/* Main chassis */}
      <mesh position={[0, dims.bodyY, 0]} castShadow={!isRemote} receiveShadow>
        <boxGeometry args={[dims.bodyW, dims.bodyH, dims.bodyL]} />
        <meshStandardMaterial color={color} metalness={0.5} roughness={0.28} />
      </mesh>

      {/* Sloped hood detail */}
      <mesh position={[0, dims.bodyY + dims.bodyH * 0.42, -dims.bodyL * 0.25]} rotation={[0.08, 0, 0]}>
        <boxGeometry args={[dims.bodyW * 0.9, 0.14, dims.bodyL * 0.42]} />
        <meshStandardMaterial color={color} metalness={0.52} roughness={0.26} />
      </mesh>

      {/* Truck open cargo bed */}
      {dims.bed && (
        <mesh position={[0, dims.bodyY + dims.bodyH * 0.48, 1.38]}>
          <boxGeometry args={[dims.bodyW * 0.84, 0.12, 1.65]} />
          <meshStandardMaterial color="#111827" roughness={0.85} />
        </mesh>
      )}

      {/* Cabin / Roof (hidden in cockpit view so player sees cleanly out the windshield) */}
      {!cockpitView && (
        <>
          <mesh position={[0, dims.cabinY, dims.cabinZ]} castShadow={!isRemote}>
            <boxGeometry args={[dims.cabinW, dims.cabinH, dims.cabinL]} />
            <meshStandardMaterial color="#111b2e" metalness={0.8} roughness={0.14} />
          </mesh>

          <mesh position={[0, dims.cabinY + dims.cabinH * 0.5 + 0.02, dims.cabinZ]}>
            <boxGeometry args={[dims.cabinW * 0.92, 0.07, dims.cabinL * 0.86]} />
            <meshStandardMaterial color={color} metalness={0.52} roughness={0.26} />
          </mesh>
        </>
      )}

      {/* Stylized 3D interior dashboard & rotating steering wheel for cockpit view */}
      {cockpitView && (
        <group position={[0, dims.bodyY + dims.bodyH * 0.5 + 0.14, -0.62]}>
          {/* Dashboard base */}
          <mesh position={[0, -0.04, -0.18]}>
            <boxGeometry args={[dims.cabinW * 1.02, 0.24, 0.46]} />
            <meshStandardMaterial color="#0d1424" roughness={0.78} metalness={0.15} />
          </mesh>
          {/* Instrument cluster backing */}
          <mesh position={[0, 0.12, -0.26]} rotation={[-0.25, 0, 0]}>
            <boxGeometry args={[0.78, 0.16, 0.04]} />
            <meshStandardMaterial color="#050914" roughness={0.4} />
          </mesh>
          {/* Digital cluster glow line */}
          <mesh position={[0, 0.12, -0.236]} rotation={[-0.25, 0, 0]}>
            <planeGeometry args={[0.64, 0.02]} />
            <meshBasicMaterial color={accentColor} toneMapped={false} />
          </mesh>
          {/* Left / Right blinking dash arrows */}
          <mesh position={[-0.22, 0.155, -0.235]} rotation={[-0.25, 0, 0]}>
            <planeGeometry args={[0.07, 0.045]} />
            <meshBasicMaterial ref={dashLeftRef} color="#1e293b" toneMapped={false} />
          </mesh>
          <mesh position={[0.22, 0.155, -0.235]} rotation={[-0.25, 0, 0]}>
            <planeGeometry args={[0.07, 0.045]} />
            <meshBasicMaterial ref={dashRightRef} color="#1e293b" toneMapped={false} />
          </mesh>
          {/* Windshield A-pillars */}
          <mesh position={[-dims.cabinW * 0.49, 0.42, -0.08]} rotation={[-0.45, 0, -0.08]}>
            <boxGeometry args={[0.05, 0.85, 0.05]} />
            <meshStandardMaterial color="#111827" roughness={0.6} />
          </mesh>
          <mesh position={[dims.cabinW * 0.49, 0.42, -0.08]} rotation={[-0.45, 0, 0.08]}>
            <boxGeometry args={[0.05, 0.85, 0.05]} />
            <meshStandardMaterial color="#111827" roughness={0.6} />
          </mesh>
          {/* Steering wheel */}
          <group ref={steeringWheelRef} position={[0, 0.04, 0.12]} rotation={[-0.36, 0, 0]}>
            <mesh>
              <torusGeometry args={[0.19, 0.026, 8, 22]} />
              <meshStandardMaterial color="#1e293b" roughness={0.6} metalness={0.2} />
            </mesh>
            <mesh position={[0, 0, 0]}>
              <boxGeometry args={[0.36, 0.036, 0.024]} />
              <meshStandardMaterial color="#334155" roughness={0.5} />
            </mesh>
            <mesh position={[0, -0.09, 0]}>
              <boxGeometry args={[0.036, 0.17, 0.024]} />
              <meshStandardMaterial color="#334155" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.185, 0.012]}>
              <boxGeometry args={[0.04, 0.03, 0.02]} />
              <meshBasicMaterial color={accentColor} toneMapped={false} />
            </mesh>
          </group>
        </group>
      )}

      {/* Pickup roof lightbar */}
      {dims.roofBar && (
        <mesh position={[0, dims.cabinY + dims.cabinH * 0.5 + 0.1, dims.cabinZ - dims.cabinL * 0.36]}>
          <boxGeometry args={[dims.cabinW * 0.72, 0.09, 0.14]} />
          <meshStandardMaterial
            color="#e0f2fe"
            emissive="#bae6fd"
            emissiveIntensity={headlightsOn ? (nightMode ? 3.5 : 1.4) : 0.1}
            toneMapped={false}
          />
        </mesh>
      )}

      {/* Subtle neon under-accent strip on sides */}
      <mesh position={[-dims.bodyW * 0.505, dims.bodyY - dims.bodyH * 0.35, 0]}>
        <boxGeometry args={[0.03, 0.06, dims.bodyL * 0.64]} />
        <meshBasicMaterial color={accentColor} />
      </mesh>
      <mesh position={[dims.bodyW * 0.505, dims.bodyY - dims.bodyH * 0.35, 0]}>
        <boxGeometry args={[0.03, 0.06, dims.bodyL * 0.64]} />
        <meshBasicMaterial color={accentColor} />
      </mesh>

      {/* Rear spoiler for sport variant */}
      {dims.spoiler && (
        <group position={[0, dims.bodyY + dims.bodyH * 0.52 + 0.22, dims.bodyL * 0.42]}>
          <mesh position={[-0.65, -0.1, 0]}>
            <boxGeometry args={[0.08, 0.24, 0.16]} />
            <meshStandardMaterial color="#1f2937" roughness={0.5} />
          </mesh>
          <mesh position={[0.65, -0.1, 0]}>
            <boxGeometry args={[0.08, 0.24, 0.16]} />
            <meshStandardMaterial color="#1f2937" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.03, 0]}>
            <boxGeometry args={[dims.bodyW * 0.92, 0.06, 0.28]} />
            <meshStandardMaterial color={color} metalness={0.55} roughness={0.25} />
          </mesh>
        </group>
      )}

      {/* Aggressive Hypercar rear wing */}
      {dims.hyperWing && (
        <group position={[0, dims.bodyY + dims.bodyH * 0.5 + 0.34, dims.bodyL * 0.45]}>
          <mesh position={[-0.78, -0.15, 0]}>
            <boxGeometry args={[0.07, 0.34, 0.22]} />
            <meshStandardMaterial color="#0f172a" roughness={0.4} />
          </mesh>
          <mesh position={[0.78, -0.15, 0]}>
            <boxGeometry args={[0.07, 0.34, 0.22]} />
            <meshStandardMaterial color="#0f172a" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.04, 0]}>
            <boxGeometry args={[dims.bodyW * 1.02, 0.06, 0.36]} />
            <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.04, 0.18]}>
            <boxGeometry args={[dims.bodyW * 0.98, 0.04, 0.04]} />
            <meshBasicMaterial color={accentColor} toneMapped={false} />
          </mesh>
        </group>
      )}

      {/* Headlights */}
      {model === 'gt' || model === 'hyper' ? (
        <mesh position={[0, dims.bodyY + 0.04, -dims.bodyL * 0.502]}>
          <boxGeometry args={[dims.bodyW * 0.86, 0.09, 0.04]} />
          <meshStandardMaterial
            color="#fff8e1"
            emissive="#fff3c4"
            emissiveIntensity={headlightIntensity}
            toneMapped={false}
          />
        </mesh>
      ) : (
        <>
          <mesh position={[-dims.bodyW * 0.33, dims.bodyY + 0.04, -dims.bodyL * 0.502]}>
            <boxGeometry args={[0.42, 0.13, 0.04]} />
            <meshStandardMaterial
              color="#fff8e1"
              emissive="#fff3c4"
              emissiveIntensity={headlightIntensity}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[dims.bodyW * 0.33, dims.bodyY + 0.04, -dims.bodyL * 0.502]}>
            <boxGeometry args={[0.42, 0.13, 0.04]} />
            <meshStandardMaterial
              color="#fff8e1"
              emissive="#fff3c4"
              emissiveIntensity={headlightIntensity}
              toneMapped={false}
            />
          </mesh>
        </>
      )}

      {/* Smooth feathered headlight light pool on the road (only at night when headlights are ON) */}
      {activeHeadlights && (
        <mesh
          position={[0, 0.09, -dims.bodyL * 0.5 - 12.2]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[10.5, 24.5]} />
          <meshBasicMaterial
            map={beamTexture}
            transparent
            opacity={isRemote ? 0.35 : 0.62}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </mesh>
      )}

      {/* Dynamic road illumination for local car at night */}
      {!isRemote && activeHeadlights && (
        <pointLight
          position={[0, dims.bodyY + 1.1, -dims.bodyL * 0.5 - 10.5]}
          color="#fff4d1"
          intensity={38}
          distance={52}
          decay={1.35}
        />
      )}

      {/* Turn signal / Hazard (SOS) blinkers — Front & Rear Left/Right */}
      <mesh position={[-dims.bodyW * 0.45, dims.bodyY + 0.05, -dims.bodyL * 0.504]}>
        <boxGeometry args={[0.16, 0.12, 0.05]} />
        <meshStandardMaterial ref={leftBlinkRef} color="#f59e0b" emissive="#fbbf24" emissiveIntensity={0.08} toneMapped={false} />
      </mesh>
      <mesh position={[dims.bodyW * 0.45, dims.bodyY + 0.05, -dims.bodyL * 0.504]}>
        <boxGeometry args={[0.16, 0.12, 0.05]} />
        <meshStandardMaterial ref={rightBlinkRef} color="#f59e0b" emissive="#fbbf24" emissiveIntensity={0.08} toneMapped={false} />
      </mesh>
      <mesh position={[-dims.bodyW * 0.46, dims.bodyY + 0.06, dims.bodyL * 0.504]}>
        <boxGeometry args={[0.18, 0.12, 0.05]} />
        <meshStandardMaterial ref={leftRearBlinkRef} color="#f59e0b" emissive="#fbbf24" emissiveIntensity={0.08} toneMapped={false} />
      </mesh>
      <mesh position={[dims.bodyW * 0.46, dims.bodyY + 0.06, dims.bodyL * 0.504]}>
        <boxGeometry args={[0.18, 0.12, 0.05]} />
        <meshStandardMaterial ref={rightRearBlinkRef} color="#f59e0b" emissive="#fbbf24" emissiveIntensity={0.08} toneMapped={false} />
      </mesh>

      {/* Continuous glowing neon taillight bar */}
      <mesh position={[0, dims.bodyY + 0.06, dims.bodyL * 0.502]}>
        <boxGeometry args={[dims.bodyW * 0.84, 0.11, 0.05]} />
        <meshStandardMaterial
          ref={tailMatRef}
          color="#ff3b5c"
          emissive="#ff2a55"
          emissiveIntensity={1.55}
          toneMapped={false}
        />
      </mesh>

      {/* Wheels */}
      {wheelPositions.map((w, idx) => (
        <group key={idx} ref={w.ref} position={[w.x, dims.wheelRadius, w.z]}>
          <group>
            <mesh geometry={wheelGeo} rotation={[0, 0, Math.PI / 2]}>
              <meshStandardMaterial color="#161b26" roughness={0.85} />
            </mesh>
            <mesh geometry={rimGeo} rotation={[0, 0, Math.PI / 2]}>
              <meshStandardMaterial color="#cbd5e1" metalness={0.7} roughness={0.25} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
};
