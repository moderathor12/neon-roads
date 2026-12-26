import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { hash1D, sampleRoad, type BiomeId } from '../shared/roadMath';
import { liveCarState } from '../store/gameStore';

interface CityHighwayProps {
  seed: number;
  biome: BiomeId;
  nightMode: boolean;
  quality: 'low' | 'medium' | 'high';
}

const SLICE_STEP = 18;
const BEHIND_SLICES = 3;

/**
 * Generates a dense, living city expressway specifically for the Autobahn (Otoban) biome:
 * - Tall modern skyscrapers flanking both sides of the highway with glowing window strips
 * - Overhead highway light arches / gantries
 * - Real curved drive-through highway TUNNELS with warm overhead ceiling lights!
 */
export const CityHighway: React.FC<CityHighwayProps> = ({ seed, biome, nightMode, quality }) => {
  const active = biome === 'autobahn';
  const lastSlice = useRef(-99999);

  const slices = quality === 'low' ? 18 : quality === 'medium' ? 22 : 26;
  const maxBuildings = slices * 4;
  const maxTunnelSegs = 28;
  const maxArches = 14;

  const towerRef = useRef<THREE.InstancedMesh>(null);
  const winBandRef = useRef<THREE.InstancedMesh>(null);
  const tunnelArchRef = useRef<THREE.InstancedMesh>(null);
  const tunnelLightRef = useRef<THREE.InstancedMesh>(null);
  const gantryPillarRef = useRef<THREE.InstancedMesh>(null);
  const gantryBeamRef = useRef<THREE.InstancedMesh>(null);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Geometries
  const towerGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const winBandGeo = useMemo(() => new THREE.BoxGeometry(1.02, 0.06, 1.02), []);
  // Smooth curved tunnel arch vault (half-cylinder shell opening facing down-road)
  const tunnelArchGeo = useMemo(() => {
    const geo = new THREE.CylinderGeometry(8.6, 8.6, 18.5, 22, 1, true, 0, Math.PI);
    geo.rotateZ(Math.PI / 2);
    geo.rotateY(Math.PI / 2);
    return geo;
  }, []);
  const tunnelLightGeo = useMemo(() => new THREE.BoxGeometry(3.2, 0.16, 0.45), []);
  const pillarGeo = useMemo(() => new THREE.CylinderGeometry(0.24, 0.28, 8.2, 10), []);
  const beamGeo = useMemo(() => new THREE.BoxGeometry(15.2, 0.45, 0.55), []);

  // Building window texture
  const winTex = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#1b2438';
      ctx.fillRect(0, 0, 128, 256);
      for (let r = 0; r < 24; r++) {
        for (let c = 0; c < 6; c++) {
          const lit = hash1D(r * 13 + c * 7, 42) > 0.38;
          if (lit) {
            const warm = hash1D(r * 29 + c, 19) > 0.45;
            ctx.fillStyle = warm ? 'rgba(255, 226, 158, 0.85)' : 'rgba(125, 211, 252, 0.85)';
            ctx.fillRect(10 + c * 19, 8 + r * 10, 12, 5);
          }
        }
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.needsUpdate = true;
    return tex;
  }, []);

  useEffect(() => {
    lastSlice.current = -99999;
  }, [seed, biome, nightMode, slices]);

  useEffect(() => {
    return () => {
      towerGeo.dispose();
      winBandGeo.dispose();
      tunnelArchGeo.dispose();
      tunnelLightGeo.dispose();
      pillarGeo.dispose();
      beamGeo.dispose();
      winTex.dispose();
    };
  }, [towerGeo, winBandGeo, tunnelArchGeo, tunnelLightGeo, pillarGeo, beamGeo, winTex]);

  useFrame(() => {
    if (!active) return;
    const baseSlice = Math.max(0, Math.floor(liveCarState.s / SLICE_STEP) - BEHIND_SLICES);
    if (baseSlice === lastSlice.current) return;
    lastSlice.current = baseSlice;

    let bIdx = 0;
    let tIdx = 0;
    let aIdx = 0;

    const hideRest = (mesh: THREE.InstancedMesh | null, from: number, total: number) => {
      if (!mesh) return;
      dummy.position.set(0, -300, 0);
      dummy.scale.set(0.001, 0.001, 0.001);
      dummy.updateMatrix();
      for (let i = from; i < total; i++) {
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    };

    for (let i = 0; i < slices; i++) {
      const sliceId = baseSlice + i;
      const baseS = sliceId * SLICE_STEP;
      const road = sampleRoad(baseS, seed, biome);

      // Periodic real highway tunnels: every 26 slices (~468m), spawn a 7-slice (~126m) tunnel!
      const cyclePos = sliceId % 26;
      const inTunnel = sliceId > 4 && cyclePos >= 8 && cyclePos <= 14;

      if (inTunnel && tIdx < maxTunnelSegs) {
        if (tunnelArchRef.current && tunnelLightRef.current) {
          dummy.position.set(road.x, road.y - 0.1, road.z);
          dummy.rotation.set(road.pitch, road.yaw, 0, 'YXZ');
          dummy.scale.set(1, 0.92, 1);
          dummy.updateMatrix();
          tunnelArchRef.current.setMatrixAt(tIdx, dummy.matrix);

          // Glowing overhead tunnel ceiling light bar
          dummy.position.set(road.x, road.y + 7.55, road.z);
          dummy.rotation.set(road.pitch, road.yaw, 0, 'YXZ');
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          tunnelLightRef.current.setMatrixAt(tIdx, dummy.matrix);
        }
        tIdx++;
      } else if (sliceId > 1 && sliceId % 3 === 0 && aIdx < maxArches) {
        // Highway overhead lighting arch / gantry
        if (gantryPillarRef.current && gantryBeamRef.current) {
          const invLen = 1 / Math.sqrt(1 + road.dxds * road.dxds);
          const nx = invLen;
          const nz = road.dxds * invLen;
          const halfSpan = 7.4;

          dummy.position.set(road.x - nx * halfSpan, road.y + 3.9, road.z - nz * halfSpan);
          dummy.rotation.set(0, road.yaw, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          gantryPillarRef.current.setMatrixAt(aIdx * 2, dummy.matrix);

          dummy.position.set(road.x + nx * halfSpan, road.y + 3.9, road.z + nz * halfSpan);
          dummy.updateMatrix();
          gantryPillarRef.current.setMatrixAt(aIdx * 2 + 1, dummy.matrix);

          dummy.position.set(road.x, road.y + 8.0, road.z);
          dummy.rotation.set(0, road.yaw, 0);
          dummy.updateMatrix();
          gantryBeamRef.current.setMatrixAt(aIdx, dummy.matrix);
        }
        aIdx++;
      }

      // Flanking city skyscrapers (2 rows per side for lush urban canyon feel!)
      for (let side of [-1, 1]) {
        for (let row = 0; row < 2 && bIdx < maxBuildings; row++) {
          const h1 = hash1D(sliceId * 31 + (side > 0 ? 7 : 3) + row * 11, seed);
          const h2 = hash1D(sliceId * 47 + (side > 0 ? 5 : 13) + row * 17, seed);
          if (h1 < 0.14) continue;

          const dist = row === 0 ? 15.5 + h1 * 8.5 : 30 + h2 * 18;
          const w = 8 + h1 * 8.5;
          const d = 10 + h2 * 7.5;
          const h = row === 0 ? 18 + h2 * 44 : 28 + h1 * 64;

          if (towerRef.current && winBandRef.current) {
            dummy.position.set(road.x + side * dist, road.y + h * 0.5 - 3, road.z);
            dummy.rotation.set(0, road.yaw, 0);
            dummy.scale.set(w, h, d);
            dummy.updateMatrix();
            towerRef.current.setMatrixAt(bIdx, dummy.matrix);

            // Neon crown accent band near top of skyscraper
            dummy.position.set(road.x + side * dist, road.y + h - 4.2, road.z);
            dummy.scale.set(w, 12, d);
            dummy.updateMatrix();
            winBandRef.current.setMatrixAt(bIdx, dummy.matrix);
          }
          bIdx++;
        }
      }
    }

    hideRest(towerRef.current, bIdx, maxBuildings);
    hideRest(winBandRef.current, bIdx, maxBuildings);
    hideRest(tunnelArchRef.current, tIdx, maxTunnelSegs);
    hideRest(tunnelLightRef.current, tIdx, maxTunnelSegs);
    hideRest(gantryPillarRef.current, aIdx * 2, maxArches * 2);
    hideRest(gantryBeamRef.current, aIdx, maxArches);
  });

  if (!active) return null;

  return (
    <group>
      {/* City skyscrapers with illuminated window facade */}
      <instancedMesh ref={towerRef} args={[towerGeo, undefined, maxBuildings]} frustumCulled={false}>
        <meshStandardMaterial
          map={winTex}
          color={nightMode ? '#94a3b8' : '#cbd5e1'}
          emissive={nightMode ? '#1e293b' : '#000000'}
          emissiveMap={winTex}
          emissiveIntensity={nightMode ? 1.55 : 0.2}
          roughness={0.55}
          metalness={0.35}
        />
      </instancedMesh>
      {/* Neon rooftop accent trims */}
      <instancedMesh ref={winBandRef} args={[winBandGeo, undefined, maxBuildings]} frustumCulled={false}>
        <meshBasicMaterial color={nightMode ? '#38f2ff' : '#94a3b8'} transparent opacity={nightMode ? 0.65 : 0.2} toneMapped={false} />
      </instancedMesh>

      {/* Curved drive-through highway tunnel vault */}
      <instancedMesh ref={tunnelArchRef} args={[tunnelArchGeo, undefined, maxTunnelSegs]} frustumCulled={false}>
        <meshStandardMaterial color="#1f2735" roughness={0.82} metalness={0.18} side={THREE.DoubleSide} />
      </instancedMesh>
      {/* Warm tunnel ceiling light strips */}
      <instancedMesh ref={tunnelLightRef} args={[tunnelLightGeo, undefined, maxTunnelSegs]} frustumCulled={false}>
        <meshBasicMaterial color="#fde68a" toneMapped={false} />
      </instancedMesh>

      {/* Overhead highway light arches */}
      <instancedMesh ref={gantryPillarRef} args={[pillarGeo, undefined, maxArches * 2]} frustumCulled={false}>
        <meshStandardMaterial color="#334155" roughness={0.65} metalness={0.4} />
      </instancedMesh>
      <instancedMesh ref={gantryBeamRef} args={[beamGeo, undefined, maxArches]} frustumCulled={false}>
        <meshStandardMaterial color="#1e293b" emissive="#38f2ff" emissiveIntensity={nightMode ? 1.1 : 0.2} roughness={0.5} />
      </instancedMesh>
    </group>
  );
};
