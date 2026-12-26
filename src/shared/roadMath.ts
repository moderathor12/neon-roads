export type BiomeId = 'countryside' | 'mountains' | 'forest' | 'desert' | 'autobahn';

export interface BiomeConfig {
  id: BiomeId;
  label: string;
  skyTop: string;
  skyHorizon: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  sunColor: string;
  sunPos: [number, number, number];
  ambientColor: string;
  ambientIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  dirColor: string;
  dirIntensity: number;
  roadColor: string;
  shoulderColor: string;
  centerLineColor: string;
  edgeLineColor: string;
  postGlowColor: string;
  terrainLow: string;
  terrainMid: string;
  terrainHigh: string;
  terrainPeak: string;
  cloudColor: string;
  treePrimary: string;
  treeSecondary: string;
  trunkColor: string;
  rockColor: string;
  grassColor: string;
  buildingWall: string;
  buildingAccent: string;
  hillScale: number;
  curveScale: number;
  treeDensity: number;
}

export const BIOMES: Record<BiomeId, BiomeConfig> = {
  countryside: {
    id: 'countryside',
    label: 'Green Countryside',
    skyTop: '#1d4f91',
    skyHorizon: '#f8c9a8',
    fogColor: '#e8c7b6',
    fogNear: 95,
    fogFar: 360,
    sunColor: '#ffe7b8',
    sunPos: [140, 85, -240],
    ambientColor: '#d9e6ff',
    ambientIntensity: 0.6,
    hemiSky: '#9ed2ff',
    hemiGround: '#4a6b41',
    hemiIntensity: 0.75,
    dirColor: '#ffebc7',
    dirIntensity: 1.5,
    roadColor: '#222838',
    shoulderColor: '#363f54',
    centerLineColor: '#ffe07d',
    edgeLineColor: '#38f2ff',
    postGlowColor: '#38f2ff',
    terrainLow: '#4f7f45',
    terrainMid: '#689a4d',
    terrainHigh: '#828b67',
    terrainPeak: '#b8beab',
    cloudColor: '#fff6ef',
    treePrimary: '#2f6d3f',
    treeSecondary: '#4c8e4b',
    trunkColor: '#5c4033',
    rockColor: '#7c8287',
    grassColor: '#6ea149',
    buildingWall: '#d9dee6',
    buildingAccent: '#38bdf8',
    hillScale: 1.0,
    curveScale: 1.0,
    treeDensity: 0.85,
  },
  mountains: {
    id: 'mountains',
    label: 'Alpine Twilight',
    skyTop: '#111b3d',
    skyHorizon: '#ff9a76',
    fogColor: '#8d7b9e',
    fogNear: 85,
    fogFar: 360,
    sunColor: '#ffba82',
    sunPos: [-120, 62, -260],
    ambientColor: '#b7b9ff',
    ambientIntensity: 0.55,
    hemiSky: '#7d8cff',
    hemiGround: '#2f3d4c',
    hemiIntensity: 0.7,
    dirColor: '#ffc896',
    dirIntensity: 1.45,
    roadColor: '#1a1f2e',
    shoulderColor: '#2d354c',
    centerLineColor: '#ff9f43',
    edgeLineColor: '#5ef2d6',
    postGlowColor: '#ff6b9d',
    terrainLow: '#3a5751',
    terrainMid: '#4f6473',
    terrainHigh: '#7a8296',
    terrainPeak: '#e8eef5',
    cloudColor: '#f5d0d6',
    treePrimary: '#1f4d45',
    treeSecondary: '#2d685e',
    trunkColor: '#4a352c',
    rockColor: '#636c7a',
    grassColor: '#4a6b5f',
    buildingWall: '#c8d1e0',
    buildingAccent: '#ff6b9d',
    hillScale: 1.45,
    curveScale: 1.25,
    treeDensity: 0.7,
  },
  forest: {
    id: 'forest',
    label: 'Misty Forest',
    skyTop: '#102d3b',
    skyHorizon: '#9cd8c8',
    fogColor: '#7eb7ab',
    fogNear: 68,
    fogFar: 295,
    sunColor: '#d9ffed',
    sunPos: [95, 110, -220],
    ambientColor: '#bcebd9',
    ambientIntensity: 0.65,
    hemiSky: '#8fd9c8',
    hemiGround: '#203b31',
    hemiIntensity: 0.85,
    dirColor: '#e0fff2',
    dirIntensity: 1.3,
    roadColor: '#1c242b',
    shoulderColor: '#2f3c42',
    centerLineColor: '#7ef9b4',
    edgeLineColor: '#38e8ff',
    postGlowColor: '#7ef9b4',
    terrainLow: '#224a38',
    terrainMid: '#2f6349',
    terrainHigh: '#467359',
    terrainPeak: '#698574',
    cloudColor: '#dff5ef',
    treePrimary: '#163f2e',
    treeSecondary: '#235941',
    trunkColor: '#423026',
    rockColor: '#566b65',
    grassColor: '#356d50',
    buildingWall: '#cad7d2',
    buildingAccent: '#34d399',
    hillScale: 0.9,
    curveScale: 1.1,
    treeDensity: 1.35,
  },
  desert: {
    id: 'desert',
    label: 'Neon Canyon',
    skyTop: '#241a4f',
    skyHorizon: '#ff9666',
    fogColor: '#f0a67c',
    fogNear: 95,
    fogFar: 380,
    sunColor: '#ffe08a',
    sunPos: [60, 58, -260],
    ambientColor: '#ffd1b3',
    ambientIntensity: 0.62,
    hemiSky: '#ffba92',
    hemiGround: '#6e422e',
    hemiIntensity: 0.72,
    dirColor: '#ffe0b0',
    dirIntensity: 1.55,
    roadColor: '#231e30',
    shoulderColor: '#3b304d',
    centerLineColor: '#ffd166',
    edgeLineColor: '#ff5ca8',
    postGlowColor: '#ff5ca8',
    terrainLow: '#c9885b',
    terrainMid: '#b86d49',
    terrainHigh: '#9b503b',
    terrainPeak: '#7a3e3a',
    cloudColor: '#ffd9c2',
    treePrimary: '#3e7350',
    treeSecondary: '#4d8a5e',
    trunkColor: '#5e4b3c',
    rockColor: '#9e5c45',
    grassColor: '#b88d4f',
    buildingWall: '#e6d3c3',
    buildingAccent: '#ff5ca8',
    hillScale: 1.15,
    curveScale: 0.9,
    treeDensity: 0.35,
  },
  autobahn: {
    id: 'autobahn',
    label: 'Autobahn (Otoban)',
    skyTop: '#0f2547',
    skyHorizon: '#b9c9de',
    fogColor: '#8ea3bd',
    fogNear: 120,
    fogFar: 420,
    sunColor: '#fff0d4',
    sunPos: [120, 78, -280],
    ambientColor: '#cfdcf0',
    ambientIntensity: 0.68,
    hemiSky: '#a8c6eb',
    hemiGround: '#2f3847',
    hemiIntensity: 0.78,
    dirColor: '#fff2de',
    dirIntensity: 1.48,
    roadColor: '#191e27',
    shoulderColor: '#313947',
    centerLineColor: '#ffffff',
    edgeLineColor: '#e2e8f0',
    postGlowColor: '#fbbf24',
    terrainLow: '#3a4a3f',
    terrainMid: '#4c5c52',
    terrainHigh: '#636d73',
    terrainPeak: '#889199',
    cloudColor: '#eef3f9',
    treePrimary: '#244b3a',
    treeSecondary: '#35634d',
    trunkColor: '#4a3d35',
    rockColor: '#69727d',
    grassColor: '#48664e',
    buildingWall: '#b8c4d4',
    buildingAccent: '#38f2ff',
    hillScale: 0.38,
    curveScale: 0.38,
    treeDensity: 0.45,
  },
};

export const BIOME_LIST: BiomeConfig[] = [
  BIOMES.countryside,
  BIOMES.mountains,
  BIOMES.forest,
  BIOMES.desert,
  BIOMES.autobahn,
];

export const ROAD_WIDTH = 10.5;
export const ROAD_HALF_WIDTH = ROAD_WIDTH * 0.5;
export const SHOULDER_WIDTH = 1.6;
export const MAX_LATERAL = ROAD_HALF_WIDTH + 1.1;

/**
 * Deterministic hash in [0, 1) from integer coordinates + seed.
 */
export function hash2D(ix: number, iz: number, seed: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iz, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export function hash1D(i: number, seed: number): number {
  let n = Math.imul(i, 1597334677) + Math.imul(seed, 3812015801);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

interface RoadHarmonics {
  px1: number;
  px2: number;
  px3: number;
  py1: number;
  py2: number;
  py3: number;
}

let cachedSeed = -1;
let cachedHarmonics: RoadHarmonics = { px1: 0, px2: 0, px3: 0, py1: 0, py2: 0, py3: 0 };

function getHarmonics(seed: number): RoadHarmonics {
  if (seed === cachedSeed) return cachedHarmonics;
  cachedSeed = seed;
  cachedHarmonics = {
    px1: hash1D(11, seed) * Math.PI * 2,
    px2: hash1D(23, seed) * Math.PI * 2,
    px3: hash1D(37, seed) * Math.PI * 2,
    py1: hash1D(53, seed) * Math.PI * 2,
    py2: hash1D(71, seed) * Math.PI * 2,
    py3: hash1D(97, seed) * Math.PI * 2,
  };
  return cachedHarmonics;
}

export interface RoadSample {
  x: number;
  y: number;
  z: number;
  dxds: number;
  dyds: number;
  yaw: number;
  pitch: number;
  curvature: number;
}

/**
 * Computes the deterministic endless road centerline as a smooth function of z-distance `s` (>= 0).
 * Moving forward means traveling toward -Z (world z = -s), standard for Three.js cameras.
 */
export function sampleRoad(s: number, seed: number, biome: BiomeId = 'countryside'): RoadSample {
  const h = getHarmonics(seed);
  const cfg = BIOMES[biome];
  const cs = cfg.curveScale;
  const hs = cfg.hillScale;

  // Smooth fade-in from 0 so starting point is always calm and straight
  const startFade = Math.min(1, Math.max(0, s / 65));
  const fade = startFade * startFade * (3 - 2 * startFade);

  // Horizontal wave frequencies (rad/m)
  const fx1 = 0.0046;
  const fx2 = 0.0097;
  const fx3 = 0.0175;

  const ax1 = 44 * cs;
  const ax2 = 20 * cs;
  const ax3 = 7.5 * cs;

  // Anchor at s=0 so x(0) === 0 nicely
  const rx =
    ax1 * (Math.sin(s * fx1 + h.px1) - Math.sin(h.px1)) +
    ax2 * (Math.sin(s * fx2 + h.px2) - Math.sin(h.px2)) +
    ax3 * (Math.sin(s * fx3 + h.px3) - Math.sin(h.px3));

  const drx =
    ax1 * fx1 * Math.cos(s * fx1 + h.px1) +
    ax2 * fx2 * Math.cos(s * fx2 + h.px2) +
    ax3 * fx3 * Math.cos(s * fx3 + h.px3);

  const ddrx =
    -ax1 * fx1 * fx1 * Math.sin(s * fx1 + h.px1) -
    ax2 * fx2 * fx2 * Math.sin(s * fx2 + h.px2) -
    ax3 * fx3 * fx3 * Math.sin(s * fx3 + h.px3);

  // Vertical rolling hills
  const fy1 = 0.0054;
  const fy2 = 0.0121;
  const fy3 = 0.023;

  const ay1 = 9.5 * hs;
  const ay2 = 4.2 * hs;
  const ay3 = 1.4 * hs;

  const ry =
    ay1 * (Math.sin(s * fy1 + h.py1) - Math.sin(h.py1)) +
    ay2 * (Math.sin(s * fy2 + h.py2) - Math.sin(h.py2)) +
    ay3 * (Math.sin(s * fy3 + h.py3) - Math.sin(h.py3));

  const dry =
    ay1 * fy1 * Math.cos(s * fy1 + h.py1) +
    ay2 * fy2 * Math.cos(s * fy2 + h.py2) +
    ay3 * fy3 * Math.cos(s * fy3 + h.py3);

  const x = rx * fade;
  const y = ry * fade;
  const dxds = drx * fade;
  const dyds = dry * fade;

  // Vehicle faces -Z when yaw = 0. Turning right (+dxds) is negative yaw around Y.
  const yaw = -Math.atan2(dxds, 1);
  const pitch = Math.atan2(dyds, Math.sqrt(1 + dxds * dxds));

  return {
    x,
    y,
    z: -s,
    dxds,
    dyds,
    yaw,
    pitch,
    curvature: ddrx * fade,
  };
}

/**
 * Smooth terrain elevation function relative to world (x, z).
 * Blends seamlessly into the road bed near the centerline.
 */
export function sampleTerrainHeight(
  x: number,
  z: number,
  seed: number,
  biome: BiomeId = 'countryside',
): { y: number; distFromRoad: number } {
  const s = Math.max(0, -z);
  const road = sampleRoad(s, seed, biome);
  const distFromRoad = Math.abs(x - road.x);
  const hs = BIOMES[biome].hillScale;

  // Smooth flat roadbed + gentle shoulder drop-off
  const inner = ROAD_HALF_WIDTH + SHOULDER_WIDTH + 2.2;
  const outer = inner + 32;
  const tRaw = (distFromRoad - inner) / (outer - inner);
  const t = Math.min(1, Math.max(0, tRaw));
  const roadBlend = t * t * (3 - 2 * t);

  // Layered rolling noise using cheap trig harmonics
  const sOff = (seed % 997) * 0.13;
  const lowFreq =
    Math.sin(x * 0.017 + sOff) * Math.cos(z * 0.015 - sOff) * 14 +
    Math.sin(x * 0.031 - z * 0.024 + sOff * 2) * 7.5;
  const ridge =
    Math.pow(Math.abs(Math.sin(x * 0.0085 + sOff * 0.5) * Math.cos(z * 0.0082 + sOff)), 1.5) *
    42 *
    hs;

  // Mountains grow dramatically farther from the road corridor
  const mountainRamp = Math.min(1, Math.max(0, (distFromRoad - 36) / 110));
  const mountainHeight = mountainRamp * mountainRamp * (24 + ridge * 1.15) * hs;

  const detail = Math.sin(x * 0.09 + z * 0.08 + sOff) * 0.9;
  const naturalHeight = road.y + lowFreq * hs + detail + mountainHeight - 1.8;

  // Slightly dip right under the road surface so z-fighting never happens
  const roadBedY = road.y - 0.16;
  const y = roadBedY + (naturalHeight - roadBedY) * roadBlend;

  return { y, distFromRoad };
}

/**
 * Returns a clean world point along the road at distance `s` and lateral offset `lateral`.
 */
export function roadToWorld(
  s: number,
  lateral: number,
  seed: number,
  biome: BiomeId = 'countryside',
): { x: number; y: number; z: number; yaw: number; pitch: number; curvature: number } {
  const r = sampleRoad(s, seed, biome);
  const invLen = 1 / Math.sqrt(1 + r.dxds * r.dxds);
  // Right-hand normal in XZ plane for tangent (dxds, -1)
  const nx = invLen;
  const nz = r.dxds * invLen;
  return {
    x: r.x + nx * lateral,
    y: r.y,
    z: r.z + nz * lateral,
    yaw: r.yaw,
    pitch: r.pitch,
    curvature: r.curvature,
  };
}
