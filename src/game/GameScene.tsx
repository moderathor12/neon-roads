import React from 'react';
import { Canvas } from '@react-three/fiber';
import { BIOMES } from '../shared/roadMath';
import { useGameStore } from '../store/gameStore';
import { SkyAndClouds } from './SkyAndClouds';
import { EndlessTerrain } from './EndlessTerrain';
import { EndlessRoad } from './EndlessRoad';
import { EnvironmentProps } from './EnvironmentProps';
import { CityHighway } from './CityHighway';
import { PlayerCar } from './PlayerCar';
import { RemotePlayers } from './RemotePlayers';

export const GameScene: React.FC = () => {
  const biome = useGameStore((s) => s.biome);
  const quality = useGameStore((s) => s.quality);
  const worldSeed = useGameStore((s) => s.worldSeed);
  const carColor = useGameStore((s) => s.carColor);
  const carModel = useGameStore((s) => s.carModel);
  const nightMode = useGameStore((s) => s.nightMode);

  const cfg = BIOMES[biome];
  const dpr: [number, number] =
    quality === 'low' ? [1, 1.25] : quality === 'medium' ? [1, 1.5] : [1, 2];

  const fogColor = nightMode ? '#090d1f' : cfg.fogColor;
  const ambientColor = nightMode ? '#3b4a7a' : cfg.ambientColor;
  const ambientIntensity = nightMode ? 0.28 : cfg.ambientIntensity;
  const hemiSky = nightMode ? '#1e2c5c' : cfg.hemiSky;
  const hemiGround = nightMode ? '#0a0f1f' : cfg.hemiGround;
  const hemiIntensity = nightMode ? 0.34 : cfg.hemiIntensity;
  const dirColor = nightMode ? '#9eb6ff' : cfg.dirColor;
  const dirIntensity = nightMode ? 0.42 : cfg.dirIntensity;

  return (
    <div className="canvas-container">
      <Canvas
        shadows={quality === 'high'}
        dpr={dpr}
        camera={{ fov: 58, near: 0.5, far: 620, position: [0, 4.5, 11] }}
        gl={{
          antialias: quality !== 'low',
          powerPreference: 'high-performance',
          toneMappingExposure: nightMode ? 1.15 : 1.08,
        }}
      >
        <color attach="background" args={[fogColor]} />
        <fog attach="fog" args={[fogColor, nightMode ? 55 : cfg.fogNear, nightMode ? 280 : cfg.fogFar]} />

        {/* Calm atmospheric lighting */}
        <ambientLight color={ambientColor} intensity={ambientIntensity} />
        <hemisphereLight
          color={hemiSky}
          groundColor={hemiGround}
          intensity={hemiIntensity}
        />
        <directionalLight
          color={dirColor}
          intensity={dirIntensity}
          position={[80, 110, 40]}
          castShadow={quality === 'high'}
          shadow-mapSize={[1024, 1024]}
        />

        <SkyAndClouds biome={biome} quality={quality} nightMode={nightMode} />
        <EndlessTerrain seed={worldSeed} biome={biome} quality={quality} />
        <EndlessRoad seed={worldSeed} biome={biome} quality={quality} />
        <EnvironmentProps seed={worldSeed} biome={biome} quality={quality} />
        <CityHighway seed={worldSeed} biome={biome} nightMode={nightMode} quality={quality} />
        <PlayerCar seed={worldSeed} biome={biome} color={carColor} model={carModel} />
        <RemotePlayers />
      </Canvas>
    </div>
  );
};
