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
  signalRef?: React.MutableRefObject<TurnSignal>;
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
  signalRef,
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
  const leftRearGlowRef = useRef<THREE.MeshBasicMaterial>(null);
  const rightRearGlowRef = useRef<THREE.MeshBasicMaterial>(null);
  const leftFrontGlowRef = useRef<THREE.MeshBasicMaterial>(null);
  const rightFrontGlowRef = useRef<THREE.MeshBasicMaterial>(null);
  const lastDashDrawRef = useRef(0);

  // Live digital dashboard canvas texture for realistic cockpit view
  const dashCanvas = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 192;
    return canvas;
  }, []);

  const dashTex = useMemo(() => {
    const tex = new THREE.CanvasTexture(dashCanvas);
    tex.needsUpdate = true;
    return tex;
  }, [dashCanvas]);

  // Live car radio / media screen canvas texture
  const radioCanvas = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 384;
    canvas.height = 224;
    return canvas;
  }, []);

  const radioTex = useMemo(() => {
    const tex = new THREE.CanvasTexture(radioCanvas);
    tex.needsUpdate = true;
    return tex;
  }, [radioCanvas]);

  React.useEffect(() => {
    return () => {
      dashTex.dispose();
      radioTex.dispose();
    };
  }, [dashTex, radioTex]);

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

    // Blink turn signals & SOS hazard lights at ~1.9 Hz (reads live signalRef for instant remote sync)
    const activeSig = signalRef ? signalRef.current : turnSignal;
    const blinkPhase = Math.floor(performance.now() / 270) % 2 === 0;
    const leftOn = blinkPhase && (activeSig === 'left' || activeSig === 'hazard');
    const rightOn = blinkPhase && (activeSig === 'right' || activeSig === 'hazard');

    const amberHigh = activeSig === 'hazard' ? 6.0 : 5.2;
    if (leftBlinkRef.current) leftBlinkRef.current.emissiveIntensity = leftOn ? amberHigh : 0.08;
    if (leftRearBlinkRef.current) leftRearBlinkRef.current.emissiveIntensity = leftOn ? amberHigh : 0.08;
    if (rightBlinkRef.current) rightBlinkRef.current.emissiveIntensity = rightOn ? amberHigh : 0.08;
    if (rightRearBlinkRef.current) rightRearBlinkRef.current.emissiveIntensity = rightOn ? amberHigh : 0.08;
    if (leftRearGlowRef.current) leftRearGlowRef.current.opacity = leftOn ? 0.65 : 0;
    if (rightRearGlowRef.current) rightRearGlowRef.current.opacity = rightOn ? 0.65 : 0;
    if (leftFrontGlowRef.current) leftFrontGlowRef.current.opacity = leftOn ? 0.55 : 0;
    if (rightFrontGlowRef.current) rightFrontGlowRef.current.opacity = rightOn ? 0.55 : 0;

    // Redraw realistic digital cockpit cluster (~12 Hz when in cockpit view)
    if (cockpitView) {
      const now = performance.now();
      if (now - lastDashDrawRef.current > 80) {
        lastDashDrawRef.current = now;
        const ctx = dashCanvas.getContext('2d');
        if (ctx) {
          const speedKmh = Math.round(speed * 3.6);
          const rpmRatio = Math.min(1, (speedKmh % 68) / 68 * 0.65 + (speedKmh / 350) * 0.35);

          ctx.fillStyle = '#070c18';
          ctx.fillRect(0, 0, 512, 192);

          // Soft ambient top accent line
          ctx.fillStyle = accentColor;
          ctx.fillRect(0, 0, 512, 4);

          // RPM bar curve / segments
          const segs = 24;
          const activeSegs = Math.round(rpmRatio * segs);
          for (let i = 0; i < segs; i++) {
            const bx = 46 + i * 17.5;
            const by = 148 - Math.sin((i / segs) * Math.PI) * 14;
            ctx.fillStyle =
              i < activeSegs
                ? i > 19
                  ? '#fb7185'
                  : i > 14
                    ? '#fbbf24'
                    : accentColor
                : '#172136';
            ctx.fillRect(bx, by, 13, 18);
          }

          // Large crisp digital speed readout
          ctx.fillStyle = '#f8fafc';
          ctx.font = '700 78px "Space Grotesk", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(speedKmh), 256, 86);

          ctx.fillStyle = '#94a3b8';
          ctx.font = '600 18px "Space Grotesk", sans-serif';
          ctx.fillText('KM/H', 256, 128);

          // Gear indicator
          const gear = speedKmh === 0 ? 'P' : speedKmh > 180 ? 'S+' : 'D';
          ctx.fillStyle = gear === 'P' ? '#fb7185' : accentColor;
          ctx.font = '700 32px "Space Grotesk", sans-serif';
          ctx.fillText(gear, 92, 86);

          // Left / Right turn arrows
          ctx.font = '700 34px sans-serif';
          ctx.fillStyle = leftOn ? '#fbbf24' : '#1b263b';
          ctx.fillText('◄', 152, 44);
          ctx.fillStyle = rightOn ? '#fbbf24' : '#1b263b';
          ctx.fillText('►', 360, 44);

          // Headlight / Night icon
          ctx.font = '600 18px "Space Grotesk", sans-serif';
          ctx.fillStyle = headlightsOn && nightMode ? '#fde68a' : '#334155';
          ctx.fillText(headlightsOn && nightMode ? 'LOW BEAM' : 'DRL', 420, 86);

          dashTex.needsUpdate = true;
        }

        // Redraw live car radio / media display
        const rCtx = radioCanvas.getContext('2d');
        if (rCtx) {
          rCtx.fillStyle = '#070e1c';
          rCtx.fillRect(0, 0, 384, 224);

          // Top status bar (clock + temp)
          rCtx.fillStyle = '#0e192e';
          rCtx.fillRect(0, 0, 384, 34);
          rCtx.fillStyle = '#e2e8f0';
          rCtx.font = '600 16px "Space Grotesk", sans-serif';
          rCtx.textAlign = 'left';
          rCtx.textBaseline = 'middle';
          const d = new Date();
          const hh = String(d.getHours()).padStart(2, '0');
          const mm = String(d.getMinutes()).padStart(2, '0');
          rCtx.fillText(`${hh}:${mm}`, 14, 17);
          rCtx.textAlign = 'right';
          rCtx.fillStyle = accentColor;
          rCtx.fillText('21°C  AUTO', 370, 17);

          // Station header
          rCtx.textAlign = 'left';
          rCtx.fillStyle = accentColor;
          rCtx.font = '700 14px "Space Grotesk", sans-serif';
          rCtx.fillText('NOW PLAYING  •  FM', 16, 58);

          rCtx.fillStyle = '#f8fafc';
          rCtx.font = '700 28px "Space Grotesk", sans-serif';
          rCtx.fillText('NEON FM 104.5', 16, 90);

          rCtx.fillStyle = '#94a3b8';
          rCtx.font = '500 17px "Space Grotesk", sans-serif';
          rCtx.fillText('Midnight Highway Mix', 16, 118);

          // Animated equalizer bars
          const t = now * 0.008;
          for (let b = 0; b < 18; b++) {
            const amp = 0.25 + 0.75 * Math.abs(Math.sin(t + b * 0.65));
            const bh = 8 + amp * 42;
            rCtx.fillStyle = b % 3 === 0 ? accentColor : '#60a5fa';
            rCtx.fillRect(16 + b * 19.5, 192 - bh, 12, bh);
          }

          // Bottom divider & control icons
          rCtx.fillStyle = '#1e293b';
          rCtx.fillRect(0, 198, 384, 2);
          rCtx.fillStyle = '#cbd5e1';
          rCtx.font = '600 14px sans-serif';
          rCtx.textAlign = 'center';
          rCtx.fillText('⏮     ⏸     ⏭     🔊', 192, 212);

          radioTex.needsUpdate = true;
        }
      }
    }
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

      {/* Realistic ENCLOSED 3D cockpit interior */}
      {cockpitView && (
        <group position={[0, dims.bodyY + dims.bodyH * 0.5 + 0.14, -0.58]}>
          {/* Enclosed roof headliner so the car never looks open-top */}
          <mesh position={[0, 0.79, 0.36]}>
            <boxGeometry args={[dims.cabinW * 1.12, 0.08, 1.48]} />
            <meshStandardMaterial color="#0b101d" roughness={0.85} />
          </mesh>
          {/* Upper windshield header & sun visors */}
          <mesh position={[0, 0.71, -0.18]} rotation={[0.25, 0, 0]}>
            <boxGeometry args={[dims.cabinW * 1.08, 0.12, 0.24]} />
            <meshStandardMaterial color="#0d1322" roughness={0.82} />
          </mesh>
          <mesh position={[-0.36, 0.67, -0.14]} rotation={[0.15, 0, 0]}>
            <boxGeometry args={[0.38, 0.06, 0.12]} />
            <meshStandardMaterial color="#171f33" roughness={0.78} />
          </mesh>
          <mesh position={[0.36, 0.67, -0.14]} rotation={[0.15, 0, 0]}>
            <boxGeometry args={[0.38, 0.06, 0.12]} />
            <meshStandardMaterial color="#171f33" roughness={0.78} />
          </mesh>

          {/* Left & Right upper side door trims */}
          <mesh position={[-dims.cabinW * 0.56, -0.02, 0.18]}>
            <boxGeometry args={[0.12, 0.34, 1.15]} />
            <meshStandardMaterial color="#0f1526" roughness={0.76} />
          </mesh>
          <mesh position={[dims.cabinW * 0.56, -0.02, 0.18]}>
            <boxGeometry args={[0.12, 0.34, 1.15]} />
            <meshStandardMaterial color="#0f1526" roughness={0.76} />
          </mesh>

          {/* Lower soft-touch dashboard shell (lowered so screens never clip inside!) */}
          <mesh position={[0, -0.18, -0.22]}>
            <boxGeometry args={[dims.cabinW * 1.1, 0.24, 0.56]} />
            <meshStandardMaterial color="#0b101d" roughness={0.82} metalness={0.12} />
          </mesh>
          {/* Upper contoured leather dash cowl (top edge stays well below screens) */}
          <mesh position={[0, -0.05, -0.26]} rotation={[0.06, 0, 0]}>
            <boxGeometry args={[dims.cabinW * 1.06, 0.09, 0.46]} />
            <meshStandardMaterial color="#151c2e" roughness={0.68} metalness={0.18} />
          </mesh>
          {/* Ambient neon cabin LED strip across entire dashboard */}
          <mesh position={[0, -0.06, -0.02]}>
            <boxGeometry args={[dims.cabinW * 1.02, 0.014, 0.018]} />
            <meshBasicMaterial color={accentColor} toneMapped={false} />
          </mesh>

          {/* Sleek low-profile instrument cluster sitting cleanly ABOVE the dash cowl */}
          <mesh position={[0, 0.088, -0.23]} rotation={[-0.14, 0, 0]}>
            <boxGeometry args={[0.64, 0.175, 0.045]} />
            <meshStandardMaterial color="#050811" roughness={0.35} metalness={0.5} />
          </mesh>
          <mesh position={[0, 0.09, -0.205]} rotation={[-0.14, 0, 0]}>
            <planeGeometry args={[0.58, 0.15]} />
            <meshBasicMaterial map={dashTex} toneMapped={false} />
          </mesh>

          {/* Live Car Radio & Media Display sitting cleanly ABOVE the dash cowl */}
          <group position={[0.5, 0.088, -0.17]} rotation={[-0.14, -0.32, 0]}>
            <mesh>
              <boxGeometry args={[0.36, 0.19, 0.03]} />
              <meshStandardMaterial color="#050811" roughness={0.3} metalness={0.6} />
            </mesh>
            <mesh position={[0, 0, 0.017]}>
              <planeGeometry args={[0.33, 0.168]} />
              <meshBasicMaterial map={radioTex} toneMapped={false} />
            </mesh>
          </group>

          {/* Center console bridge & gear shifter */}
          <mesh position={[0.38, -0.26, 0.2]}>
            <boxGeometry args={[0.28, 0.24, 0.72]} />
            <meshStandardMaterial color="#101726" roughness={0.75} metalness={0.15} />
          </mesh>
          <mesh position={[0.38, -0.07, 0.08]} rotation={[0.18, 0, 0]}>
            <cylinderGeometry args={[0.018, 0.022, 0.18, 10]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.75} roughness={0.25} />
          </mesh>
          <mesh position={[0.38, 0.03, 0.095]}>
            <boxGeometry args={[0.048, 0.04, 0.075]} />
            <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.4} />
          </mesh>

          {/* Wider Windshield A-pillars */}
          <mesh position={[-dims.cabinW * 0.51, 0.38, -0.08]} rotation={[-0.36, 0, -0.12]}>
            <boxGeometry args={[0.085, 0.88, 0.09]} />
            <meshStandardMaterial color="#0d1320" roughness={0.66} />
          </mesh>
          <mesh position={[dims.cabinW * 0.51, 0.38, -0.08]} rotation={[-0.36, 0, 0.12]}>
            <boxGeometry args={[0.085, 0.88, 0.09]} />
            <meshStandardMaterial color="#0d1320" roughness={0.66} />
          </mesh>

          {/* Rearview mirror */}
          <group position={[0, 0.59, -0.02]}>
            <mesh position={[0, 0.09, 0]}>
              <cylinderGeometry args={[0.01, 0.01, 0.15, 8]} />
              <meshStandardMaterial color="#0f172a" roughness={0.5} />
            </mesh>
            <mesh>
              <boxGeometry args={[0.28, 0.072, 0.026]} />
              <meshStandardMaterial color="#0f172a" roughness={0.4} />
            </mesh>
            <mesh position={[0, 0, 0.015]}>
              <planeGeometry args={[0.25, 0.054]} />
              <meshStandardMaterial color="#1e293b" metalness={0.95} roughness={0.08} />
            </mesh>
          </group>

          {/* Left & Right Side Wing Mirrors */}
          <mesh position={[-dims.cabinW * 0.62, 0.16, -0.14]}>
            <boxGeometry args={[0.19, 0.11, 0.08]} />
            <meshStandardMaterial color={color} metalness={0.5} roughness={0.28} />
          </mesh>
          <mesh position={[dims.cabinW * 0.62, 0.16, -0.14]}>
            <boxGeometry args={[0.19, 0.11, 0.08]} />
            <meshStandardMaterial color={color} metalness={0.5} roughness={0.28} />
          </mesh>

          {/* Lowered sports steering wheel so both the road AND cluster above stay clear */}
          <group ref={steeringWheelRef} position={[0, -0.14, 0.14]} rotation={[-0.38, 0, 0]}>
            <mesh>
              <torusGeometry args={[0.18, 0.023, 12, 32]} />
              <meshStandardMaterial color="#182032" roughness={0.58} metalness={0.22} />
            </mesh>
            <mesh position={[0, 0.18, 0.008]}>
              <boxGeometry args={[0.026, 0.032, 0.026]} />
              <meshBasicMaterial color={accentColor} toneMapped={false} />
            </mesh>
            <mesh position={[0, 0, 0]}>
              <boxGeometry args={[0.33, 0.032, 0.022]} />
              <meshStandardMaterial color="#64748b" metalness={0.78} roughness={0.28} />
            </mesh>
            <mesh position={[0, -0.088, 0]}>
              <boxGeometry args={[0.04, 0.16, 0.022]} />
              <meshStandardMaterial color="#64748b" metalness={0.78} roughness={0.28} />
            </mesh>
            <mesh position={[0, 0, 0.015]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.068, 0.072, 0.032, 20]} />
              <meshStandardMaterial color="#111827" roughness={0.62} metalness={0.2} />
            </mesh>
            <mesh position={[0, 0, 0.033]}>
              <planeGeometry args={[0.044, 0.016]} />
              <meshBasicMaterial color={accentColor} toneMapped={false} />
            </mesh>
            <mesh position={[-0.11, 0.045, -0.03]}>
              <boxGeometry args={[0.03, 0.1, 0.01]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.22} />
            </mesh>
            <mesh position={[0.11, 0.045, -0.03]}>
              <boxGeometry args={[0.03, 0.1, 0.01]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.22} />
            </mesh>
          </group>
        </group>
      )}

      {/* Pickup roof lightbar (hidden in cockpit view so it never blocks the windshield) */}
      {dims.roofBar && !cockpitView && (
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

      {/* Turn signal / Hazard (SOS) blinkers — bold bright amber bars + glow halos */}
      <mesh position={[-dims.bodyW * 0.42, dims.bodyY + 0.06, -dims.bodyL * 0.506]}>
        <boxGeometry args={[0.34, 0.14, 0.06]} />
        <meshStandardMaterial ref={leftBlinkRef} color="#f59e0b" emissive="#fbbf24" emissiveIntensity={0.08} toneMapped={false} />
      </mesh>
      <mesh position={[-dims.bodyW * 0.42, dims.bodyY + 0.06, -dims.bodyL * 0.54]}>
        <planeGeometry args={[0.9, 0.55]} />
        <meshBasicMaterial ref={leftFrontGlowRef} color="#fbbf24" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
      </mesh>

      <mesh position={[dims.bodyW * 0.42, dims.bodyY + 0.06, -dims.bodyL * 0.506]}>
        <boxGeometry args={[0.34, 0.14, 0.06]} />
        <meshStandardMaterial ref={rightBlinkRef} color="#f59e0b" emissive="#fbbf24" emissiveIntensity={0.08} toneMapped={false} />
      </mesh>
      <mesh position={[dims.bodyW * 0.42, dims.bodyY + 0.06, -dims.bodyL * 0.54]}>
        <planeGeometry args={[0.9, 0.55]} />
        <meshBasicMaterial ref={rightFrontGlowRef} color="#fbbf24" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
      </mesh>

      <mesh position={[-dims.bodyW * 0.42, dims.bodyY + 0.08, dims.bodyL * 0.508]}>
        <boxGeometry args={[0.38, 0.15, 0.06]} />
        <meshStandardMaterial ref={leftRearBlinkRef} color="#f59e0b" emissive="#fbbf24" emissiveIntensity={0.08} toneMapped={false} />
      </mesh>
      <mesh position={[-dims.bodyW * 0.42, dims.bodyY + 0.08, dims.bodyL * 0.545]}>
        <planeGeometry args={[1.05, 0.65]} />
        <meshBasicMaterial ref={leftRearGlowRef} color="#fbbf24" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
      </mesh>

      <mesh position={[dims.bodyW * 0.42, dims.bodyY + 0.08, dims.bodyL * 0.508]}>
        <boxGeometry args={[0.38, 0.15, 0.06]} />
        <meshStandardMaterial ref={rightRearBlinkRef} color="#f59e0b" emissive="#fbbf24" emissiveIntensity={0.08} toneMapped={false} />
      </mesh>
      <mesh position={[dims.bodyW * 0.42, dims.bodyY + 0.08, dims.bodyL * 0.545]}>
        <planeGeometry args={[1.05, 0.65]} />
        <meshBasicMaterial ref={rightRearGlowRef} color="#fbbf24" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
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
