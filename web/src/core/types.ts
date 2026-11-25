export type BeamMode = 'narrow' | 'wide';
export type GateId = 'north' | 'south';
export type VesselKind = 'merchant' | 'fisher' | 'raider' | 'decoy' | 'barge';
export type GamePhase = 'title' | 'briefing' | 'playing' | 'paused' | 'victory' | 'defeat';
export type TideLane = 'calm' | 'north' | 'south';

export interface Reef {
  id: string;
  x: number;
  y: number;
  radius: number;
}

export interface SpawnEvent {
  atSec: number;
  kind: VesselKind;
  lane: GateId;
  yOffset?: number;
  speedMul?: number;
}

export interface StageConfig {
  id: number;
  sealChar: string;
  title: string;
  subtitle: string;
  historicalYear: string;
  durationSec: number;
  minSaved: number;
  fogDensity: number;
  hasTides: boolean;
  hasStorm: boolean;
  endless: boolean;
  briefingText: string;
  tacticalTip: string;
  victoryInscription: string;
  defeatInscription: string;
  reefs: Reef[];
  spawns: SpawnEvent[];
}

export interface Vessel {
  id: number;
  kind: VesselKind;
  lane: GateId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  headingRad: number;
  baseSpeed: number;
  hp: number;
  maxHp: number;
  /** True for decoy until scrutinized by beam, beacon fire, or bell */
  disguised: boolean;
  /** True once lit by beam or beacon */
  revealed: boolean;
  /** Currently inside beam or beacon fire */
  litNow: boolean;
  /** Accumulated scrutiny time under copper beam */
  scrutinySec: number;
  /** Temporarily slowed or holding at safe perimeter after bronze bell */
  bellHoldSec: number;
  /** Stalled outside a closed watergate */
  stalledAtGate: boolean;
  gateRamCooldown: number;
  /** Visual bobbing phase & impact flash */
  bobPhase: number;
  hitFlashSec: number;
  wake: Array<{ x: number; y: number }>;
  alive: boolean;
}

export interface CrossbowBolt {
  id: number;
  x: number;
  y: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  targetVesselId: number | null;
  progress: number;
  speed: number;
  /** Only primary bolt deals damage; cosmetic salvo bolts add dramatic volley feel */
  dealsDamage: boolean;
}

export interface FloatingCallout {
  id: number;
  x: number;
  y: number;
  text: string;
  tone: 'pine' | 'vermilion' | 'gilt' | 'paper';
  ttl: number;
  maxTtl: number;
}

export interface EmberParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  tone: 'vermilion' | 'gilt' | 'ash' | 'pine' | 'foam';
}

export interface AudioEvent {
  type:
    | 'gate_toggle'
    | 'beam_mode'
    | 'crossbow_fire'
    | 'enemy_hit'
    | 'enemy_sunk'
    | 'friendly_saved'
    | 'friendly_harmed'
    | 'beacon_ignite'
    | 'bell_ring'
    | 'decoy_unmasked'
    | 'fortress_hit'
    | 'victory'
    | 'defeat';
}

export interface GameState {
  stage: StageConfig;
  phase: GamePhase;
  elapsedSec: number;
  remainingSec: number;
  fortressHp: number;
  maxFortressHp: number;
  oil: number;
  maxOil: number;
  beamAngle: number;
  targetBeamAngle: number;
  beamMode: BeamMode;
  gates: Record<GateId, boolean>;
  /** Smooth sluice gate shutter animation: 0 = open, 1 = closed */
  gateShutter: Record<GateId, number>;
  /** Remaining crossbow volley charges */
  arrows: number;
  maxArrows: number;
  arrowRegenTimer: number;
  crossbowCooldown: number;
  /** Ro-Shan mountain beacon relay state */
  beaconActiveSec: number;
  beaconCooldownSec: number;
  beaconWaveRadius: number;
  beaconWaveActive: boolean;
  /** Huanhai bronze alarm bell state */
  bellCooldownSec: number;
  bellWaveRadius: number;
  bellWaveActive: boolean;
  /** Dynamic tide */
  tideLane: TideLane;
  tideSwitchTimer: number;
  /** Score & statistics */
  score: number;
  savedCount: number;
  defeatedCount: number;
  friendlyLost: number;
  decoysUnmasked: number;
  endlessWaveIndex: number;
  nextEndlessSpawnSec: number;
  nextSpawnIdx: number;
  nextEntityId: number;
  vessels: Vessel[];
  bolts: CrossbowBolt[];
  callouts: FloatingCallout[];
  particles: EmberParticle[];
  pendingAudio: AudioEvent[];
  guideMessage: string;
  screenShakeSec: number;
  hitStopSec: number;
  sealRank: '甲' | '乙' | '丙' | '失';
}

export const WORLD = {
  WIDTH: 1280,
  HEIGHT: 720,
  WALL_X: 248,
  TOWER_X: 244,
  TOWER_Y: 364,
  NORTH_GATE_Y: 214,
  SOUTH_GATE_Y: 514,
  GATE_HALF_H: 44,
  BEACON_NORTH: { x: 118, y: 122 },
  BEACON_SOUTH: { x: 118, y: 598 },
  MIN_BEAM_ANGLE: -1.06,
  MAX_BEAM_ANGLE: 1.06,
} as const;
