import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BIOMES, type BiomeId } from '../shared/roadMath';
import { liveCarState } from '../store/gameStore';

interface SkyAndCloudsProps {
  biome: BiomeId;
  quality: 'low' | 'medium' | 'high';
}

const SKY_VERTEX = `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAGMENT = `
  uniform vec3 topColor;
  uniform vec3 horizonColor;
  varying vec3 vWorldPos;
  void main() {
    float h = normalize(vWorldPos).y;
    float t = clamp(pow(max(h, 0.0), 0.55), 0.0, 1.0);
    vec3 col = mix(horizonColor, topColor, t);
    gl_FragColor = vec4(col, 1.0);
  }
`;

export const SkyAndClouds: React.FC<SkyAndCloudsProps> = ({ biome, quality }) => {
  const cfg = BIOMES[biome];
  const groupRef = useRef<THREE.Group>(null);
  const cloudGroupRef = useRef<THREE.Group>(null);

  const skyMat = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: SKY_VERTEX,
      fragmentShader: SKY_FRAGMENT,
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(cfg.skyTop) },
        horizonColor: { value: new THREE.Color(cfg.skyHorizon) },
      },
    });
  }, []);

  React.useEffect(() => {
    skyMat.uniforms.topColor.value.set(cfg.skyTop);
    skyMat.uniforms.horizonColor.value.set(cfg.skyHorizon);
  }, [cfg.skyTop, cfg.skyHorizon, skyMat]);

  React.useEffect(() => {
    return () => {
      skyMat.dispose();
    };
  }, [skyMat]);

  const clouds = useMemo(() => {
    const count = quality === 'low' ? 10 : quality === 'medium' ? 15 : 22;
    return Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2;
      const dist = 140 + (i % 4) * 45;
      return {
        x: Math.cos(angle) * dist,
        y: 62 + (i % 5) * 14,
        z: Math.sin(angle) * dist,
        scale: 1 + (i % 3) * 0.45,
        speed: 0.004 + (i % 4) * 0.0015,
      };
    });
  }, [quality]);

  useFrame((state, delta) => {
    if (groupRef.current) {
      groupRef.current.position.set(liveCarState.x, liveCarState.y, liveCarState.z);
    }
    if (cloudGroupRef.current) {
      cloudGroupRef.current.rotation.y += Math.min(delta, 0.05) * 0.008;
    }
    void state;
  });

  return (
    <group ref={groupRef}>
      {/* Gradient sky dome */}
      <mesh material={skyMat} frustumCulled={false}>
        <sphereGeometry args={[520, 24, 16]} />
      </mesh>

      {/* Soft sun disc */}
      <mesh position={cfg.sunPos}>
        <circleGeometry args={[32, 24]} />
        <meshBasicMaterial color={cfg.sunColor} fog={false} toneMapped={false} />
      </mesh>

      {/* Stylized floating clouds */}
      <group ref={cloudGroupRef}>
        {clouds.map((c, idx) => (
          <group key={idx} position={[c.x, c.y, c.z]} scale={c.scale}>
            <mesh>
              <dodecahedronGeometry args={[10, 0]} />
              <meshBasicMaterial color={cfg.cloudColor} transparent opacity={0.78} fog={false} />
            </mesh>
            <mesh position={[9, -2, 2]} scale={[0.8, 0.65, 0.75]}>
              <dodecahedronGeometry args={[8.5, 0]} />
              <meshBasicMaterial color={cfg.cloudColor} transparent opacity={0.72} fog={false} />
            </mesh>
            <mesh position={[-8, -2.5, -1]} scale={[0.75, 0.6, 0.7]}>
              <dodecahedronGeometry args={[8, 0]} />
              <meshBasicMaterial color={cfg.cloudColor} transparent opacity={0.7} fog={false} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};
