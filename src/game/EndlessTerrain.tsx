import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BIOMES, sampleRoad, sampleTerrainHeight, type BiomeId } from '../shared/roadMath';
import { liveCarState } from '../store/gameStore';

interface EndlessTerrainProps {
  seed: number;
  biome: BiomeId;
  quality: 'low' | 'medium' | 'high';
}

/**
 * Rolling vertex-colored procedural terrain grid that snaps ahead of the car.
 * Reuses a single BufferGeometry with zero GC churn.
 */
export const EndlessTerrain: React.FC<EndlessTerrainProps> = ({ seed, biome, quality }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const lastSnapZ = useRef(-99999);

  const gridConfig = useMemo(() => {
    if (quality === 'low') return { width: 320, depth: 360, segX: 34, segZ: 38 };
    if (quality === 'medium') return { width: 380, depth: 420, segX: 46, segZ: 50 };
    return { width: 440, depth: 480, segX: 58, segZ: 62 };
  }, [quality]);

  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(
      gridConfig.width,
      gridConfig.depth,
      gridConfig.segX,
      gridConfig.segZ,
    );
    geo.rotateX(-Math.PI / 2);
    const count = geo.getAttribute('position').count;
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 10000);
    return geo;
  }, [gridConfig]);

  useEffect(() => {
    lastSnapZ.current = -99999;
    return () => {
      geometry.dispose();
    };
  }, [geometry, seed, biome]);

  const colors = useMemo(() => {
    const cfg = BIOMES[biome];
    return {
      low: new THREE.Color(cfg.terrainLow),
      mid: new THREE.Color(cfg.terrainMid),
      high: new THREE.Color(cfg.terrainHigh),
      peak: new THREE.Color(cfg.terrainPeak),
      tmp: new THREE.Color(),
    };
  }, [biome]);

  useFrame(() => {
    const snapStep = gridConfig.depth / gridConfig.segZ;
    const targetZ = Math.floor(liveCarState.s / snapStep) * snapStep;
    if (targetZ === lastSnapZ.current) return;
    lastSnapZ.current = targetZ;

    const roadCenter = sampleRoad(targetZ + 120, seed, biome);
    const centerX = Math.round(roadCenter.x / snapStep) * snapStep;
    const centerZ = -(targetZ + gridConfig.depth * 0.36);

    const posAttr = geometry.getAttribute('position') as THREE.BufferAttribute;
    const colAttr = geometry.getAttribute('color') as THREE.BufferAttribute;
    const pos = posAttr.array as Float32Array;
    const col = colAttr.array as Float32Array;

    const halfW = gridConfig.width * 0.5;
    const halfD = gridConfig.depth * 0.5;
    const cols = gridConfig.segX + 1;
    const rows = gridConfig.segZ + 1;

    for (let r = 0; r < rows; r++) {
      const worldZ = centerZ - halfD + (r / gridConfig.segZ) * gridConfig.depth;
      const roadAtZ = sampleRoad(Math.max(0, -worldZ), seed, biome);
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const v = idx * 3;
        const worldX = centerX - halfW + (c / gridConfig.segX) * gridConfig.width;
        const { y, distFromRoad } = sampleTerrainHeight(worldX, worldZ, seed, biome);

        pos[v] = worldX;
        pos[v + 1] = y;
        pos[v + 2] = worldZ;

        // Elevation-based calm vertex color gradient
        const relH = y - roadAtZ.y;
        const t = Math.min(1, Math.max(0, (relH + 4) / 44));
        if (t < 0.35) {
          colors.tmp.copy(colors.low).lerp(colors.mid, t / 0.35);
        } else if (t < 0.72) {
          colors.tmp.copy(colors.mid).lerp(colors.high, (t - 0.35) / 0.37);
        } else {
          colors.tmp.copy(colors.high).lerp(colors.peak, (t - 0.72) / 0.28);
        }

        // Slightly darken right next to the road for visual grounding
        if (distFromRoad < 14) {
          colors.tmp.multiplyScalar(0.88 + (distFromRoad / 14) * 0.12);
        }

        col[v] = colors.tmp.r;
        col[v + 1] = colors.tmp.g;
        col[v + 2] = colors.tmp.b;
      }
    }

    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    geometry.computeVertexNormals();
  });

  return (
    <mesh ref={meshRef} geometry={geometry} receiveShadow frustumCulled={false}>
      <meshStandardMaterial vertexColors roughness={0.92} metalness={0.03} flatShading />
    </mesh>
  );
};
