import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BIOMES, type BiomeId } from '../shared/roadMath';
import { liveCarState } from '../store/gameStore';

interface SkyAndCloudsProps {
  biome: BiomeId;
  quality: 'low' | 'medium' | 'high';
  nightMode?: boolean;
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

export const SkyAndClouds: React.FC<SkyAndCloudsProps> = ({ biome, quality, nightMode = false }) => {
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
        topColor: { value: new THREE.Color(nightMode ? '#050816' : cfg.skyTop) },
        horizonColor: { value: new THREE.Color(nightMode ? '#141e42' : cfg.skyHorizon) },
      },
    });
  }, []);

  React.useEffect(() => {
    skyMat.uniforms.topColor.value.set(nightMode ? '#050816' : cfg.skyTop);
    skyMat.uniforms.horizonColor.value.set(nightMode ? '#141e42' : cfg.skyHorizon);
  }, [cfg.skyTop, cfg.skyHorizon, nightMode, skyMat]);

  const starGeo = useMemo(() => {
    const count = 260;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(0.18 + Math.random() * 0.82);
      const r = 470;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  React.useEffect(() => {
    return () => {
      skyMat.dispose();
      starGeo.dispose();
    };
  }, [skyMat, starGeo]);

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

      {/* Soft sun or glowing moon disc */}
      <mesh position={cfg.sunPos}>
        <circleGeometry args={[nightMode ? 18 : 32, 24]} />
        <meshBasicMaterial color={nightMode ? '#e8f0ff' : cfg.sunColor} fog={false} toneMapped={false} />
      </mesh>

      {/* Night stars */}
      {nightMode && (
        <points geometry={starGeo} frustumCulled={false}>
          <pointsMaterial color="#e2e8f0" size={2.2} sizeAttenuation={false} transparent opacity={0.85} fog={false} />
        </points>
      )}

      {/* Stylized soft floating clouds */}
      <group ref={cloudGroupRef}>
        {clouds.map((c, idx) => (
          <group key={idx} position={[c.x, c.y, c.z]} scale={c.scale}>
            <mesh>
              <sphereGeometry args={[10, 14, 10]} />
              <meshBasicMaterial color={nightMode ? '#1e2948' : cfg.cloudColor} transparent opacity={nightMode ? 0.34 : 0.62} fog={false} />
            </mesh>
            <mesh position={[9, -2, 2]} scale={[0.82, 0.62, 0.78]}>
              <sphereGeometry args={[8.5, 12, 10]} />
              <meshBasicMaterial color={nightMode ? '#1e2948' : cfg.cloudColor} transparent opacity={nightMode ? 0.3 : 0.56} fog={false} />
            </mesh>
            <mesh position={[-8, -2.5, -1]} scale={[0.78, 0.58, 0.72]}>
              <sphereGeometry args={[8, 12, 10]} />
              <meshBasicMaterial color={nightMode ? '#1e2948' : cfg.cloudColor} transparent opacity={nightMode ? 0.28 : 0.52} fog={false} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};
