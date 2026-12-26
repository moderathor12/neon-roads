import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { CarModelType } from '../store/gameStore';

interface CarModelProps {
  color: string;
  model: CarModelType;
  accentColor?: string;
  steerRef?: React.MutableRefObject<number>;
  speedRef?: React.MutableRefObject<number>;
  brakingRef?: React.MutableRefObject<boolean>;
  isRemote?: boolean;
}

/**
 * Original stylized low-poly vehicle with 3 lightweight variants:
 * - coupe (sleek balanced cruiser)
 * - sport (lower, wider, rear wing)
 * - suv (taller cabin, rugged stance)
 */
export const CarModel: React.FC<CarModelProps> = ({
  color,
  model,
  accentColor = '#38f2ff',
  steerRef,
  speedRef,
  brakingRef,
  isRemote = false,
}) => {
  const wheelFL = useRef<THREE.Group>(null);
  const wheelFR = useRef<THREE.Group>(null);
  const wheelRL = useRef<THREE.Group>(null);
  const wheelRR = useRef<THREE.Group>(null);
  const tailMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const dims = useMemo(() => {
    if (model === 'sport') {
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
      };
    }
    if (model === 'suv') {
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
      };
    }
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
    };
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
      tailMatRef.current.emissiveIntensity = brakingRef?.current ? 3.2 : 1.55;
    }
  });

  const wheelPositions: Array<{ ref: React.RefObject<THREE.Group>; x: number; z: number }> = [
    { ref: wheelFL, x: -dims.wheelTrack, z: dims.frontZ },
    { ref: wheelFR, x: dims.wheelTrack, z: dims.frontZ },
    { ref: wheelRL, x: -dims.wheelTrack, z: dims.rearZ },
    { ref: wheelRR, x: dims.wheelTrack, z: dims.rearZ },
  ];

  return (
    <group>
      {/* Ground contact shadow */}
      <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[dims.bodyW + 0.55, dims.bodyL + 0.5]} />
        <meshBasicMaterial color="#05070e" transparent opacity={0.42} depthWrite={false} />
      </mesh>

      {/* Main chassis */}
      <mesh position={[0, dims.bodyY, 0]} castShadow={!isRemote} receiveShadow>
        <boxGeometry args={[dims.bodyW, dims.bodyH, dims.bodyL]} />
        <meshStandardMaterial color={color} metalness={0.45} roughness={0.3} />
      </mesh>

      {/* Sloped hood detail */}
      <mesh position={[0, dims.bodyY + dims.bodyH * 0.42, -dims.bodyL * 0.25]} rotation={[0.08, 0, 0]}>
        <boxGeometry args={[dims.bodyW * 0.9, 0.14, dims.bodyL * 0.42]} />
        <meshStandardMaterial color={color} metalness={0.5} roughness={0.28} />
      </mesh>

      {/* Cabin / Roof */}
      <mesh position={[0, dims.cabinY, dims.cabinZ]} castShadow={!isRemote}>
        <boxGeometry args={[dims.cabinW, dims.cabinH, dims.cabinL]} />
        <meshStandardMaterial color="#182234" metalness={0.75} roughness={0.18} />
      </mesh>

      {/* Painted roof cap */}
      <mesh position={[0, dims.cabinY + dims.cabinH * 0.5 + 0.02, dims.cabinZ]}>
        <boxGeometry args={[dims.cabinW * 0.92, 0.07, dims.cabinL * 0.86]} />
        <meshStandardMaterial color={color} metalness={0.48} roughness={0.28} />
      </mesh>

      {/* Subtle neon under-accent strip on sides */}
      <mesh position={[-dims.bodyW * 0.505, dims.bodyY - dims.bodyH * 0.35, 0]}>
        <boxGeometry args={[0.03, 0.06, dims.bodyL * 0.62]} />
        <meshBasicMaterial color={accentColor} />
      </mesh>
      <mesh position={[dims.bodyW * 0.505, dims.bodyY - dims.bodyH * 0.35, 0]}>
        <boxGeometry args={[0.03, 0.06, dims.bodyL * 0.62]} />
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

      {/* Headlights */}
      <mesh position={[-dims.bodyW * 0.33, dims.bodyY + 0.04, -dims.bodyL * 0.502]}>
        <boxGeometry args={[0.42, 0.13, 0.04]} />
        <meshStandardMaterial color="#fff8e1" emissive="#fff3c4" emissiveIntensity={2.2} toneMapped={false} />
      </mesh>
      <mesh position={[dims.bodyW * 0.33, dims.bodyY + 0.04, -dims.bodyL * 0.502]}>
        <boxGeometry args={[0.42, 0.13, 0.04]} />
        <meshStandardMaterial color="#fff8e1" emissive="#fff3c4" emissiveIntensity={2.2} toneMapped={false} />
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
