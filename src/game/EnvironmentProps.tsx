import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  BIOMES,
  hash1D,
  sampleRoad,
  sampleTerrainHeight,
  type BiomeId,
} from '../shared/roadMath';
import { liveCarState } from '../store/gameStore';

interface EnvironmentPropsProps {
  seed: number;
  biome: BiomeId;
  quality: 'low' | 'medium' | 'high';
}

const SLICE_STEP = 14;
const BEHIND_SLICES = 3;

/**
 * Deterministically places pooled InstancedMesh props along the road corridor:
 * - Trees (conifers or broadleaf depending on biome, or cacti in desert)
 * - Boulders / rocks
 * - Grass tufts
 * - Occasional minimalist roadside buildings / towers
 */
export const EnvironmentProps: React.FC<EnvironmentPropsProps> = ({ seed, biome, quality }) => {
  const cfg = BIOMES[biome];
  const isDesert = biome === 'desert';

  const counts = useMemo(() => {
    const scale = quality === 'low' ? 0.55 : quality === 'medium' ? 0.8 : 1.0;
    return {
      trees: Math.round(170 * scale),
      rocks: Math.round(68 * scale),
      grass: Math.round(120 * scale),
      buildings: Math.round(10 * scale),
      slices: quality === 'low' ? 22 : quality === 'medium' ? 27 : 32,
    };
  }, [quality]);

  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const foliage1Ref = useRef<THREE.InstancedMesh>(null);
  const foliage2Ref = useRef<THREE.InstancedMesh>(null);
  const rockRef = useRef<THREE.InstancedMesh>(null);
  const grassRef = useRef<THREE.InstancedMesh>(null);
  const buildingRef = useRef<THREE.InstancedMesh>(null);
  const buildingGlowRef = useRef<THREE.InstancedMesh>(null);
  const lastBaseSlice = useRef(-99999);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Reusable lightweight geometries
  const trunkGeo = useMemo(() => new THREE.CylinderGeometry(0.18, 0.28, 2.2, 6), []);
  const coneGeo = useMemo(() => new THREE.ConeGeometry(1.55, 3.8, 7), []);
  const cactusArmGeo = useMemo(() => new THREE.CylinderGeometry(0.16, 0.2, 1.5, 6), []);
  const crownGeo = useMemo(() => new THREE.DodecahedronGeometry(1.35, 0), []);
  const rockGeo = useMemo(() => new THREE.DodecahedronGeometry(1.0, 0), []);
  const grassGeo = useMemo(() => new THREE.ConeGeometry(0.45, 0.95, 4), []);
  const buildingGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const glowStripGeo = useMemo(() => new THREE.BoxGeometry(1.03, 0.08, 1.03), []);

  useEffect(() => {
    lastBaseSlice.current = -99999;
  }, [seed, biome, counts]);

  useEffect(() => {
    return () => {
      trunkGeo.dispose();
      coneGeo.dispose();
      cactusArmGeo.dispose();
      crownGeo.dispose();
      rockGeo.dispose();
      grassGeo.dispose();
      buildingGeo.dispose();
      glowStripGeo.dispose();
    };
  }, [trunkGeo, coneGeo, cactusArmGeo, crownGeo, rockGeo, grassGeo, buildingGeo, glowStripGeo]);

  useFrame(() => {
    const baseSlice = Math.max(0, Math.floor(liveCarState.s / SLICE_STEP) - BEHIND_SLICES);
    if (baseSlice === lastBaseSlice.current) return;
    lastBaseSlice.current = baseSlice;

    let treeIdx = 0;
    let rockIdx = 0;
    let grassIdx = 0;
    let bldgIdx = 0;

    const placeHidden = (mesh: THREE.InstancedMesh | null, start: number, total: number) => {
      if (!mesh) return;
      dummy.position.set(0, -200, 0);
      dummy.scale.set(0.001, 0.001, 0.001);
      dummy.updateMatrix();
      for (let i = start; i < total; i++) {
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    };

    for (let i = 0; i < counts.slices; i++) {
      const sliceId = baseSlice + i;
      const baseS = sliceId * SLICE_STEP;
      const road = sampleRoad(baseS, seed, biome);

      // Trees on both sides
      const treesPerSlice = Math.max(2, Math.round(4 * cfg.treeDensity));
      for (let t = 0; t < treesPerSlice && treeIdx < counts.trees; t++) {
        const h1 = hash1D(sliceId * 17 + t * 3 + 1, seed);
        const h2 = hash1D(sliceId * 17 + t * 3 + 2, seed);
        const h3 = hash1D(sliceId * 17 + t * 3 + 3, seed);
        const side = h1 > 0.5 ? 1 : -1;
        const dist = 10.5 + h2 * 52;
        const worldX = road.x + side * dist;
        const worldZ = -(baseS + (h3 - 0.5) * SLICE_STEP);
        const { y } = sampleTerrainHeight(worldX, worldZ, seed, biome);
        const scale = 0.72 + hash1D(sliceId * 31 + t, seed) * 0.95;

        if (trunkRef.current) {
          dummy.position.set(worldX, y + 1.0 * scale, worldZ);
          dummy.rotation.set(0, h3 * Math.PI * 2, 0);
          dummy.scale.set(scale * (isDesert ? 1.1 : 1), scale * (isDesert ? 1.5 : 1), scale * (isDesert ? 1.1 : 1));
          dummy.updateMatrix();
          trunkRef.current.setMatrixAt(treeIdx, dummy.matrix);
        }

        if (isDesert) {
          if (foliage1Ref.current) {
            dummy.position.set(worldX + 0.55 * scale, y + 1.75 * scale, worldZ);
            dummy.rotation.set(0, h3 * Math.PI, Math.PI * 0.25);
            dummy.scale.set(scale * 0.75, scale * 0.75, scale * 0.75);
            dummy.updateMatrix();
            foliage1Ref.current.setMatrixAt(treeIdx, dummy.matrix);
          }
          if (foliage2Ref.current) {
            dummy.position.set(worldX - 0.5 * scale, y + 1.45 * scale, worldZ);
            dummy.rotation.set(0, h3 * Math.PI, -Math.PI * 0.25);
            dummy.scale.set(scale * 0.65, scale * 0.65, scale * 0.65);
            dummy.updateMatrix();
            foliage2Ref.current.setMatrixAt(treeIdx, dummy.matrix);
          }
        } else {
          if (foliage1Ref.current) {
            dummy.position.set(worldX, y + 3.0 * scale, worldZ);
            dummy.rotation.set(0, h3 * Math.PI * 2, 0);
            dummy.scale.set(scale, scale, scale);
            dummy.updateMatrix();
            foliage1Ref.current.setMatrixAt(treeIdx, dummy.matrix);
          }
          if (foliage2Ref.current) {
            dummy.position.set(worldX, y + 4.4 * scale, worldZ);
            dummy.rotation.set(0, h2 * Math.PI * 2, 0);
            dummy.scale.set(scale * 0.72, scale * 0.78, scale * 0.72);
            dummy.updateMatrix();
            foliage2Ref.current.setMatrixAt(treeIdx, dummy.matrix);
          }
        }

        treeIdx++;
      }

      // Rocks
      for (let r = 0; r < 2 && rockIdx < counts.rocks; r++) {
        const hr1 = hash1D(sliceId * 41 + r * 5 + 1, seed);
        const hr2 = hash1D(sliceId * 41 + r * 5 + 2, seed);
        if (hr1 < 0.35) continue;
        const side = hr2 > 0.5 ? 1 : -1;
        const dist = 8.8 + hash1D(sliceId * 41 + r * 5 + 3, seed) * 38;
        const worldX = road.x + side * dist;
        const worldZ = -(baseS + (hr1 - 0.5) * SLICE_STEP);
        const { y } = sampleTerrainHeight(worldX, worldZ, seed, biome);
        const s = 0.55 + hash1D(sliceId * 41 + r * 5 + 4, seed) * 1.45;
        if (rockRef.current) {
          dummy.position.set(worldX, y + s * 0.25, worldZ);
          dummy.rotation.set(hr1 * 2, hr2 * 6, hr1);
          dummy.scale.set(s * 1.2, s * 0.72, s);
          dummy.updateMatrix();
          rockRef.current.setMatrixAt(rockIdx, dummy.matrix);
        }
        rockIdx++;
      }

      // Grass tufts
      for (let g = 0; g < 3 && grassIdx < counts.grass; g++) {
        const hg1 = hash1D(sliceId * 61 + g * 3 + 1, seed);
        const hg2 = hash1D(sliceId * 61 + g * 3 + 2, seed);
        const side = hg1 > 0.5 ? 1 : -1;
        const dist = 7.6 + hg2 * 18;
        const worldX = road.x + side * dist;
        const worldZ = -(baseS + (hg1 - 0.5) * SLICE_STEP);
        const { y } = sampleTerrainHeight(worldX, worldZ, seed, biome);
        const gs = 0.65 + hg2 * 0.8;
        if (grassRef.current) {
          dummy.position.set(worldX, y + 0.32 * gs, worldZ);
          dummy.rotation.set(0, hg1 * Math.PI * 2, 0);
          dummy.scale.set(gs, gs, gs);
          dummy.updateMatrix();
          grassRef.current.setMatrixAt(grassIdx, dummy.matrix);
        }
        grassIdx++;
      }

      // Occasional minimalist roadside building / landmark
      if (sliceId > 3 && sliceId % 7 === 0 && bldgIdx < counts.buildings) {
        const hb1 = hash1D(sliceId * 97 + 1, seed);
        const hb2 = hash1D(sliceId * 97 + 2, seed);
        if (hb1 > 0.22) {
          const side = hb2 > 0.5 ? 1 : -1;
          const dist = 24 + hb1 * 30;
          const worldX = road.x + side * dist;
          const worldZ = -baseS;
          const { y } = sampleTerrainHeight(worldX, worldZ, seed, biome);
          const w = 4.2 + hb1 * 4.5;
          const h = 4.5 + hb2 * 11;
          const d = 4.2 + (1 - hb1) * 4;
          if (buildingRef.current && buildingGlowRef.current) {
            dummy.position.set(worldX, y + h * 0.45, worldZ);
            dummy.rotation.set(0, road.yaw, 0);
            dummy.scale.set(w, h, d);
            dummy.updateMatrix();
            buildingRef.current.setMatrixAt(bldgIdx, dummy.matrix);

            dummy.position.set(worldX, y + h * 0.72, worldZ);
            dummy.scale.set(w, h * 0.55, d);
            dummy.updateMatrix();
            buildingGlowRef.current.setMatrixAt(bldgIdx, dummy.matrix);
          }
          bldgIdx++;
        }
      }
    }

    placeHidden(trunkRef.current, treeIdx, counts.trees);
    placeHidden(foliage1Ref.current, treeIdx, counts.trees);
    placeHidden(foliage2Ref.current, treeIdx, counts.trees);
    placeHidden(rockRef.current, rockIdx, counts.rocks);
    placeHidden(grassRef.current, grassIdx, counts.grass);
    placeHidden(buildingRef.current, bldgIdx, counts.buildings);
    placeHidden(buildingGlowRef.current, bldgIdx, counts.buildings);
  });

  return (
    <group>
      <instancedMesh ref={trunkRef} args={[trunkGeo, undefined, counts.trees]} frustumCulled={false}>
        <meshStandardMaterial color={isDesert ? cfg.treePrimary : cfg.trunkColor} roughness={0.9} />
      </instancedMesh>
      <instancedMesh
        ref={foliage1Ref}
        args={[isDesert ? cactusArmGeo : biome === 'countryside' ? crownGeo : coneGeo, undefined, counts.trees]}
        frustumCulled={false}
      >
        <meshStandardMaterial color={cfg.treePrimary} roughness={0.88} flatShading />
      </instancedMesh>
      <instancedMesh
        ref={foliage2Ref}
        args={[isDesert ? cactusArmGeo : biome === 'countryside' ? crownGeo : coneGeo, undefined, counts.trees]}
        frustumCulled={false}
      >
        <meshStandardMaterial color={cfg.treeSecondary} roughness={0.85} flatShading />
      </instancedMesh>
      <instancedMesh ref={rockRef} args={[rockGeo, undefined, counts.rocks]} frustumCulled={false}>
        <meshStandardMaterial color={cfg.rockColor} roughness={0.95} flatShading />
      </instancedMesh>
      <instancedMesh ref={grassRef} args={[grassGeo, undefined, counts.grass]} frustumCulled={false}>
        <meshStandardMaterial color={cfg.grassColor} roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={buildingRef} args={[buildingGeo, undefined, counts.buildings]} frustumCulled={false}>
        <meshStandardMaterial color={cfg.buildingWall} roughness={0.65} metalness={0.2} />
      </instancedMesh>
      <instancedMesh ref={buildingGlowRef} args={[glowStripGeo, undefined, counts.buildings]} frustumCulled={false}>
        <meshBasicMaterial color={cfg.buildingAccent} toneMapped={false} />
      </instancedMesh>
    </group>
  );
};
