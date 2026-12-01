export type BeamMode = 'narrow' | 'wide';
export type GateId = 'north' | 'south';
export type BeaconId = 'north' | 'south';
export type VesselKind =
  | 'merchant'
  | 'fisher'
  | 'raider'
  | 'decoy'
  | 'barge'
  | 'stealth'
  | 'fireship'
  | 'boss';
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
  /** True for stealth ships while cloaked in dark fog (immune to crossbow lock) */
  stealthed: boolean;
  /** Time continuously outside light beam; stealth ships re-cloak after 1.2s */
  unlitSec: number;
  /** Remaining duration of Beacon Armor-Break mark (+35% crit dmg & -15% speed) */
  armorBreakSec: number;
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
  /** Multi-phase Stage 5 Flagship Boss state */
  bossPhase?: 1 | 2;
  bossArmorHp?: number;
  bossMaxArmorHp?: number;
  bossChargeSec?: number;
  bossChargeDuration?: number;
  bossAttackCd?: number;
  bossStunSec?: number;
  bossTargetY?: number;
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
  /** Whether the target carried Beacon Armor-Break when fired (or on impact) */
  critPowered: boolean;
}

export interface FloatingCallout {
  id: number;
  x: number;
  y: number;
  text: string;
  tone: 'pine' | 'vermilion' | 'gilt' | 'paper';
  ttl: number;
  maxTtl: number;
  /** Render as carved vermilion/gilt woodblock seal stamp */
  stamp?: boolean;
  /** Fixed non-overlapping safe lane slot (0 or 1; max 2 active simultaneously) */
  slot: 0 | 1;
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

export interface ArmorShard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  w: number;
  h: number;
  life: number;
  maxLife: number;
  trimmedGilt: boolean;
}

export interface PhaseShockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  tone: 'vermilion' | 'gilt';
}

export interface AudioEvent {
  type:
    | 'gate_toggle'
    | 'beam_mode'
    | 'crossbow_fire'
    | 'enemy_hit'
    | 'enemy_sunk'
    | 'armor_break'
    | 'chain_block'
    | 'beacon_link'
    | 'fireship_alert'
    | 'boss_spawn'
    | 'boss_charge'
    | 'boss_interrupt'
    | 'boss_phase2'
    | 'boss_defeat'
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
  /** Active iron-chain slam window per watergate (intercepts fireships cleanly) */
  gateChainLockSec: Record<GateId, number>;
  /** Cooldown before next zero-damage iron-chain slam on that watergate */
  gateChainCd: Record<GateId, number>;
  /** Remaining crossbow volley charges */
  arrows: number;
  maxArrows: number;
  arrowRegenTimer: number;
  crossbowCooldown: number;
  /** Dual mountain beacon relay state (Ro-Shan North + Ningcun South -> Linked Beacon Arc) */
  beaconActiveSec: number;
  beaconCooldownSec: number;
  northBeaconSec: number;
  southBeaconSec: number;
  beaconLinkSec: number;
  beaconWaveRadius: number;
  beaconWaveActive: boolean;
  /** Huanhai bronze alarm bell state */
  bellCooldownSec: number;
  bellWaveRadius: number;
  bellWaveActive: boolean;
  /** Dynamic tide */
  tideLane: TideLane;
  tideSwitchTimer: number;
  /** Score, combo & star statistics */
  score: number;
  comboCount: number;
  maxCombo: number;
  comboTimerSec: number;
  comboMultiplier: number;
  maxComboMultiplier: number;
  stars: 0 | 1 | 2 | 3;
  savedCount: number;
  /** Total hostile vessels sunk/destroyed (kept strictly in sync with sunkCount) */
  defeatedCount: number;
  sunkCount: number;
  friendlyLost: number;
  decoysUnmasked: number;
  bossInterruptCount: number;
  chainBlocksCount: number;
  bossSpawned: boolean;
  bossDefeated: boolean;
  /** Full-screen vermilion triumph seal stamp timer after defeating Stage 5 Boss */
  triumphStampSec: number;
  endlessWaveIndex: number;
  nextEndlessSpawnSec: number;
  nextSpawnIdx: number;
  nextEntityId: number;
  vessels: Vessel[];
  bolts: CrossbowBolt[];
  callouts: FloatingCallout[];
  particles: EmberParticle[];
  armorShards: ArmorShard[];
  phaseShockwaves: PhaseShockwave[];
  pendingAudio: AudioEvent[];
  guideMessage: string;
  screenShakeSec: number;
  shakeDirX: number;
  shakeDirY: number;
  hitStopSec: number;
  lastHitDamage: number;
  lastHitCrit: boolean;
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
  CALLOUT_LANE_X: 1116,
  CALLOUT_SLOT_Y: [106, 142] as readonly [number, number],
} as const;
