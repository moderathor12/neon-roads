import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  BIOMES,
  ROAD_HALF_WIDTH,
  SHOULDER_WIDTH,
  sampleRoad,
  type BiomeId,
} from '../shared/roadMath';
import { liveCarState } from '../store/gameStore';

interface EndlessRoadProps {
  seed: number;
  biome: BiomeId;
  quality: 'low' | 'medium' | 'high';
}

const STEP_SIZE = 4.5;
const BEHIND_STEPS = 10;
const POST_COUNT = 56;
const POST_SPACING = 14;

/**
 * Reusable ring/rolling road ribbon with shoulders, glowing neon edge strips,
 * dashed center line, and instanced roadside neon guide posts.
 * Zero geometry allocation per frame!
 */
export const EndlessRoad: React.FC<EndlessRoadProps> = ({ seed, biome, quality }) => {
  const cfg = BIOMES[biome];
  const segments = quality === 'low' ? 95 : quality === 'medium' ? 120 : 145;
  const vertCount = (segments + 1) * 2;

  const roadGeoRef = useRef<THREE.BufferGeometry>(null);
  const shoulderGeoRef = useRef<THREE.BufferGeometry>(null);
  const leftEdgeGeoRef = useRef<THREE.BufferGeometry>(null);
  const rightEdgeGeoRef = useRef<THREE.BufferGeometry>(null);
  const centerDashRef = useRef<THREE.InstancedMesh>(null);
  const postMeshRef = useRef<THREE.InstancedMesh>(null);
  const postGlowRef = useRef<THREE.InstancedMesh>(null);
  const lastBaseS = useRef(-9999);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const postBaseGeo = useMemo(() => new THREE.BoxGeometry(0.16, 0.9, 0.16), []);
  const postGlowGeo = useMemo(() => new THREE.BoxGeometry(0.2, 0.28, 0.2), []);
  const dashGeo = useMemo(() => new THREE.PlaneGeometry(0.24, 3.2), []);

  const createRibbonGeometry = (segCount: number) => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array((segCount + 1) * 2 * 3);
    const indices = new Uint32Array(segCount * 6);
    for (let i = 0; i < segCount; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      const idx = i * 6;
      indices[idx] = a;
      indices[idx + 1] = b;
      indices[idx + 2] = c;
      indices[idx + 3] = b;
      indices[idx + 4] = d;
      indices[idx + 5] = c;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setIndex(new THREE.BufferAttribute(indices, 1));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 10000);
    return geo;
  };

  const roadGeo = useMemo(() => createRibbonGeometry(segments), [segments]);
  const shoulderGeo = useMemo(() => createRibbonGeometry(segments), [segments]);
  const leftEdgeGeo = useMemo(() => createRibbonGeometry(segments), [segments]);
  const rightEdgeGeo = useMemo(() => createRibbonGeometry(segments), [segments]);

  const updateRibbon = (
    geo: THREE.BufferGeometry,
    baseS: number,
    leftOffset: number,
    rightOffset: number,
    yOffset: number,
  ) => {
    const pos = geo.getAttribute('position') as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    for (let i = 0; i <= segments; i++) {
      const s = baseS + i * STEP_SIZE;
      const r = sampleRoad(s, seed, biome);
      const invLen = 1 / Math.sqrt(1 + r.dxds * r.dxds);
      const nx = invLen;
      const nz = r.dxds * invLen;

      const v = i * 6;
      arr[v] = r.x + nx * leftOffset;
      arr[v + 1] = r.y + yOffset;
      arr[v + 2] = r.z + nz * leftOffset;

      arr[v + 3] = r.x + nx * rightOffset;
      arr[v + 4] = r.y + yOffset;
      arr[v + 5] = r.z + nz * rightOffset;
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  };

  useFrame(() => {
    const baseS = Math.max(0, Math.floor(liveCarState.s / STEP_SIZE) * STEP_SIZE - BEHIND_STEPS * STEP_SIZE);
    if (baseS === lastBaseS.current) return;
    lastBaseS.current = baseS;

    // Road + shoulder + neon edges
    updateRibbon(roadGeo, baseS, -ROAD_HALF_WIDTH, ROAD_HALF_WIDTH, 0.02);
    updateRibbon(
      shoulderGeo,
      baseS,
      -(ROAD_HALF_WIDTH + SHOULDER_WIDTH),
      ROAD_HALF_WIDTH + SHOULDER_WIDTH,
      -0.02,
    );
    updateRibbon(leftEdgeGeo, baseS, -ROAD_HALF_WIDTH + 0.14, -ROAD_HALF_WIDTH + 0.34, 0.055);
    updateRibbon(rightEdgeGeo, baseS, ROAD_HALF_WIDTH - 0.34, ROAD_HALF_WIDTH - 0.14, 0.055);

    // Center dashed lines
    if (centerDashRef.current) {
      const dashSpacing = 7.5;
      const startDashIdx = Math.floor(baseS / dashSpacing);
      for (let i = 0; i < POST_COUNT; i++) {
        const s = (startDashIdx + i) * dashSpacing;
        const r = sampleRoad(s, seed, biome);
        dummy.position.set(r.x, r.y + 0.058, r.z);
        dummy.rotation.set(-Math.PI / 2 + r.pitch, r.yaw, 0, 'YXZ');
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        centerDashRef.current.setMatrixAt(i, dummy.matrix);
      }
      centerDashRef.current.instanceMatrix.needsUpdate = true;
    }

    // Roadside glowing guide posts (both sides)
    if (postMeshRef.current && postGlowRef.current) {
      const startPostIdx = Math.floor(baseS / POST_SPACING);
      const halfPairs = Math.floor(POST_COUNT / 2);
      const lateralOffset = ROAD_HALF_WIDTH + SHOULDER_WIDTH - 0.25;
      for (let i = 0; i < halfPairs; i++) {
        const s = (startPostIdx + i) * POST_SPACING;
        const r = sampleRoad(s, seed, biome);
        const invLen = 1 / Math.sqrt(1 + r.dxds * r.dxds);
        const nx = invLen;
        const nz = r.dxds * invLen;

        // Left post
        const lx = r.x - nx * lateralOffset;
        const lz = r.z - nz * lateralOffset;
        dummy.position.set(lx, r.y + 0.42, lz);
        dummy.rotation.set(0, r.yaw, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        postMeshRef.current.setMatrixAt(i * 2, dummy.matrix);
        dummy.position.y = r.y + 0.78;
        dummy.updateMatrix();
        postGlowRef.current.setMatrixAt(i * 2, dummy.matrix);

        // Right post
        const rx = r.x + nx * lateralOffset;
        const rz = r.z + nz * lateralOffset;
        dummy.position.set(rx, r.y + 0.42, rz);
        dummy.rotation.set(0, r.yaw, 0);
        dummy.updateMatrix();
        postMeshRef.current.setMatrixAt(i * 2 + 1, dummy.matrix);
        dummy.position.y = r.y + 0.78;
        dummy.updateMatrix();
        postGlowRef.current.setMatrixAt(i * 2 + 1, dummy.matrix);
      }
      postMeshRef.current.instanceMatrix.needsUpdate = true;
      postGlowRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  // Force refresh when seed or biome changes
  React.useEffect(() => {
    lastBaseS.current = -9999;
  }, [seed, biome, segments]);

  return (
    <group>
      {/* Shoulder / curb base */}
      <mesh geometry={shoulderGeo} receiveShadow frustumCulled={false}>
        <meshStandardMaterial color={cfg.shoulderColor} roughness={0.92} metalness={0.05} />
      </mesh>

      {/* Main asphalt surface */}
      <mesh ref={roadGeoRef as unknown as React.RefObject<THREE.Mesh>} geometry={roadGeo} receiveShadow frustumCulled={false}>
        <meshStandardMaterial color={cfg.roadColor} roughness={0.78} metalness={0.14} />
      </mesh>

      {/* Neon edge guide strips */}
      <mesh ref={leftEdgeGeoRef as unknown as React.RefObject<THREE.Mesh>} geometry={leftEdgeGeo} frustumCulled={false}>
        <meshBasicMaterial color={cfg.edgeLineColor} toneMapped={false} />
      </mesh>
      <mesh ref={rightEdgeGeoRef as unknown as React.RefObject<THREE.Mesh>} geometry={rightEdgeGeo} frustumCulled={false}>
        <meshBasicMaterial color={cfg.edgeLineColor} toneMapped={false} />
      </mesh>

      {/* Dashed center lane markings */}
      <instancedMesh ref={centerDashRef} args={[dashGeo, undefined, POST_COUNT]} frustumCulled={false}>
        <meshBasicMaterial color={cfg.centerLineColor} />
      </instancedMesh>

      {/* Roadside guide posts */}
      <instancedMesh ref={postMeshRef} args={[postBaseGeo, undefined, POST_COUNT]} frustumCulled={false}>
        <meshStandardMaterial color="#1f2937" roughness={0.7} />
      </instancedMesh>
      <instancedMesh ref={postGlowRef} args={[postGlowGeo, undefined, POST_COUNT]} frustumCulled={false}>
        <meshBasicMaterial color={cfg.postGlowColor} toneMapped={false} />
      </instancedMesh>

      {/* Keep reference live so TS knows vertex count */}
      {vertCount < 0 && null}
    </group>
  );
};
