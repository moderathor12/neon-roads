import React from 'react';
import { Canvas } from '@react-three/fiber';
import { BIOMES } from '../shared/roadMath';
import { useGameStore } from '../store/gameStore';
import { SkyAndClouds } from './SkyAndClouds';
import { EndlessTerrain } from './EndlessTerrain';
import { EndlessRoad } from './EndlessRoad';
import { EnvironmentProps } from './EnvironmentProps';
import { PlayerCar } from './PlayerCar';
import { RemotePlayers } from './RemotePlayers';

export const GameScene: React.FC = () => {
  const biome = useGameStore((s) => s.biome);
  const quality = useGameStore((s) => s.quality);
  const worldSeed = useGameStore((s) => s.worldSeed);
  const carColor = useGameStore((s) => s.carColor);
  const carModel = useGameStore((s) => s.carModel);

  const cfg = BIOMES[biome];
  const dpr: [number, number] =
    quality === 'low' ? [1, 1.25] : quality === 'medium' ? [1, 1.5] : [1, 2];

  return (
    <div className="canvas-container">
      <Canvas
        shadows={quality === 'high'}
        dpr={dpr}
        camera={{ fov: 58, near: 0.5, far: 620, position: [0, 4.5, 11] }}
        gl={{
          antialias: quality !== 'low',
          powerPreference: 'high-performance',
          toneMappingExposure: 1.08,
        }}
      >
        <color attach="background" args={[cfg.fogColor]} />
        <fog attach="fog" args={[cfg.fogColor, cfg.fogNear, cfg.fogFar]} />

        {/* Calm atmospheric lighting */}
        <ambientLight color={cfg.ambientColor} intensity={cfg.ambientIntensity} />
        <hemisphereLight
          color={cfg.hemiSky}
          groundColor={cfg.hemiGround}
          intensity={cfg.hemiIntensity}
        />
        <directionalLight
          color={cfg.dirColor}
          intensity={cfg.dirIntensity}
          position={[80, 110, 40]}
          castShadow={quality === 'high'}
          shadow-mapSize={[1024, 1024]}
        />

        <SkyAndClouds biome={biome} quality={quality} />
        <EndlessTerrain seed={worldSeed} biome={biome} quality={quality} />
        <EndlessRoad seed={worldSeed} biome={biome} quality={quality} />
        <EnvironmentProps seed={worldSeed} biome={biome} quality={quality} />
        <PlayerCar seed={worldSeed} biome={biome} color={carColor} model={carModel} />
        <RemotePlayers />
      </Canvas>
    </div>
  );
};
