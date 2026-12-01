import {
  WORLD,
  type BeaconId,
  type BeamMode,
  type GameState,
  type GateId,
  type StageConfig,
  type Vessel,
  type VesselKind,
} from './types';

export const ARMOR_BREAK_DMG_MULT = 1.35;
export const ARMOR_BREAK_SLOW_MULT = 0.85;
export const MAX_ACTIVE_CALLOUTS = 2;
export const CALLOUT_TTL_SEC = 1.2;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function roundHp(v: number): number {
  return Math.round(v * 100) / 100;
}

export function isFriendlyKind(kind: VesselKind): boolean {
  return kind === 'merchant' || kind === 'fisher';
}

export function isHostileKind(kind: VesselKind): boolean {
  return !isFriendlyKind(kind);
}

export function getBeamMetrics(state: GameState): { halfAngle: number; range: number; oilBurnPerSec: number } {
  const lowOilScale = state.oil <= 5 ? 0.52 : state.oil <= 18 ? 0.78 : 1;
  if (state.beamMode === 'wide') {
    return {
      halfAngle: 0.41,
      range: 690 * lowOilScale,
      oilBurnPerSec: 4.4,
    };
  }
  return {
    halfAngle: 0.175,
    range: 1030 * lowOilScale,
    oilBurnPerSec: 1.15,
  };
}

export function createGameState(stage: StageConfig): GameState {
  return {
    stage,
    phase: 'briefing',
    elapsedSec: 0,
    remainingSec: stage.durationSec,
    fortressHp: 100,
    maxFortressHp: 100,
    oil: 100,
    maxOil: 100,
    beamAngle: 0,
    targetBeamAngle: 0,
    beamMode: 'narrow',
    gates: { north: true, south: true },
    gateShutter: { north: 0, south: 0 },
    gateChainLockSec: { north: 0, south: 0 },
    gateChainCd: { north: 0, south: 0 },
    arrows: 6,
    maxArrows: 6,
    arrowRegenTimer: 0,
    crossbowCooldown: 0,
    beaconActiveSec: 0,
    beaconCooldownSec: 0,
    northBeaconSec: 0,
    southBeaconSec: 0,
    beaconLinkSec: 0,
    beaconWaveRadius: 0,
    beaconWaveActive: false,
    bellCooldownSec: 0,
    bellWaveRadius: 0,
    bellWaveActive: false,
    tideLane: stage.hasTides ? 'north' : 'calm',
    tideSwitchTimer: 16,
    score: 0,
    comboCount: 0,
    maxCombo: 0,
    comboTimerSec: 0,
    comboMultiplier: 1,
    maxComboMultiplier: 1,
    stars: 0,
    savedCount: 0,
    defeatedCount: 0,
    sunkCount: 0,
    friendlyLost: 0,
    decoysUnmasked: 0,
    bossInterruptCount: 0,
    chainBlocksCount: 0,
    bossSpawned: false,
    bossDefeated: false,
    triumphStampSec: 0,
    endlessWaveIndex: 0,
    nextEndlessSpawnSec: 1.8,
    nextSpawnIdx: 0,
    nextEntityId: 1,
    vessels: [],
    bolts: [],
    callouts: [],
    particles: [],
    armorShards: [],
    phaseShockwaves: [],
    pendingAudio: [],
    guideMessage:
      stage.id === 1
        ? '移动光标或方向键转动铜镜灯台，照亮迷雾中来船触发明灯破甲。'
        : `${stage.title}：点烽望归舟，明灯破甲御倭寇。`,
    screenShakeSec: 0,
    shakeDirX: 0,
    shakeDirY: 0,
    hitStopSec: 0,
    lastHitDamage: 0,
    lastHitCrit: false,
    sealRank: '甲',
  };
}

function triggerShake(state: GameState, duration: number, dirX = 0, dirY = 0): void {
  state.screenShakeSec = Math.max(state.screenShakeSec, duration);
  state.shakeDirX = dirX;
  state.shakeDirY = dirY;
}

export function getComboMultiplier(comboCount: number): number {
  return Math.min(3.0, 1 + Math.floor(Math.max(0, comboCount) / 2) * 0.25);
}

function bumpCombo(state: GameState, basePoints: number): number {
  state.comboCount += 1;
  state.maxCombo = Math.max(state.maxCombo, state.comboCount);
  state.comboTimerSec = 9.0;
  state.comboMultiplier = getComboMultiplier(state.comboCount);
  state.maxComboMultiplier = Math.max(state.maxComboMultiplier, state.comboMultiplier);
  const gained = Math.round(basePoints * state.comboMultiplier);
  state.score += gained;
  return gained;
}

function resetCombo(state: GameState): void {
  state.comboCount = 0;
  state.comboTimerSec = 0;
  state.comboMultiplier = 1;
}

/**
 * Single authoritative enemy-sunk counter path so no hostile kill (scout, stealth,
 * fireship, barge, decoy, or Stage 5 Boss) can ever be missed or double-counted.
 */
function recordEnemySunk(state: GameState, vessel: Vessel): boolean {
  if (!vessel.alive || !isHostileKind(vessel.kind)) return false;
  vessel.alive = false;
  state.defeatedCount += 1;
  state.sunkCount = state.defeatedCount;
  if (vessel.kind === 'boss') {
    state.bossDefeated = true;
  }
  return true;
}

/**
 * Strictly non-overlapping 2-slot tactical callout lane queue.
 * All banners sit in the unobstructed top-right safe corridor (never overlapping
 * the Boss HP bar, guide ribbon, reefs, or shipping lanes) and fade crisply in 1.2s.
 */
function addCallout(
  state: GameState,
  _x: number,
  _y: number,
  text: string,
  tone: 'pine' | 'vermilion' | 'gilt' | 'paper',
  stamp = false
): void {
  // Deduplicate identical active message by refreshing its TTL in place
  const dup = state.callouts.find((c) => c.text === text);
  if (dup) {
    dup.ttl = CALLOUT_TTL_SEC;
    dup.maxTtl = CALLOUT_TTL_SEC;
    return;
  }

  // Strictly cap queue at MAX_ACTIVE_CALLOUTS (2 slots)
  while (state.callouts.length >= MAX_ACTIVE_CALLOUTS) {
    state.callouts.shift();
  }

  // Assign the free slot (0 or 1) so two active entries NEVER overlap
  const usedSlot = state.callouts.length === 1 ? state.callouts[0].slot : -1;
  const slot: 0 | 1 = usedSlot === 0 ? 1 : 0;

  state.callouts.push({
    id: state.nextEntityId++,
    x: WORLD.CALLOUT_LANE_X,
    y: WORLD.CALLOUT_SLOT_Y[slot],
    text,
    tone,
    ttl: CALLOUT_TTL_SEC,
    maxTtl: CALLOUT_TTL_SEC,
    stamp,
    slot,
  });
}

function addBurstParticles(
  state: GameState,
  x: number,
  y: number,
  count: number,
  tone: 'vermilion' | 'gilt' | 'ash' | 'pine' | 'foam'
): void {
  for (let i = 0; i < count; i++) {
    const angle = ((Math.PI * 2) / count) * i + ((state.nextEntityId * 0.37) % 0.6);
    const speed = 38 + ((i * 23 + state.nextEntityId * 7) % 92);
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 10,
      size: 2.2 + (i % 3) * 1.4,
      life: 0.55 + (i % 4) * 0.17,
      maxLife: 0.55 + (i % 4) * 0.17,
      tone,
    });
  }
}

function addArmorShatterBurst(state: GameState, x: number, y: number, count: number): void {
  for (let i = 0; i < count; i++) {
    const angle = ((Math.PI * 2) / count) * i + ((state.nextEntityId * 0.29) % 0.45);
    const speed = 78 + ((i * 31 + state.nextEntityId * 11) % 135);
    const life = 0.85 + (i % 4) * 0.18;
    state.armorShards.push({
      x: x + Math.cos(angle) * 18,
      y: y + Math.sin(angle) * 12,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 18,
      rot: angle,
      vRot: (i % 2 === 0 ? 1 : -1) * (4.5 + (i % 5) * 1.4),
      w: 11 + (i % 4) * 4,
      h: 5 + (i % 3) * 3,
      life,
      maxLife: life,
      trimmedGilt: i % 2 === 0,
    });
    state.nextEntityId += 1;
  }
  state.phaseShockwaves.push(
    { x, y, radius: 22, maxRadius: 260, tone: 'gilt' },
    { x, y, radius: 10, maxRadius: 340, tone: 'vermilion' }
  );
}

export function spawnVessel(
  state: GameState,
  kind: VesselKind,
  lane: GateId,
  speedMul = 1,
  yOffset = 0
): Vessel {
  const baseY = kind === 'boss' ? WORLD.TOWER_Y : lane === 'north' ? WORLD.NORTH_GATE_Y : WORLD.SOUTH_GATE_Y;
  const speedMap: Record<VesselKind, number> = {
    merchant: 58,
    fisher: 68,
    raider: 86,
    decoy: 65,
    barge: 52,
    stealth: 70,
    fireship: 96,
    boss: 36,
  };
  // Under 明灯破甲 (+35% crit dmg = 1.35):
  // - raider/decoy (1.0): 1-shot sink
  // - stealth/fireship (1.35): 1-shot ONLY when Armor-Broken (+35% crit!)
  // - barge (2.35): Shot 1 leaves exact 1.0 HP (2.35 - 1.35 = 1), Shot 2 sinks cleanly
  // - boss: Phase 1 Armor 4.05 (3 crit salvos) + Phase 2 Core 5.4 (4 crit salvos)
  const hpMap: Record<VesselKind, number> = {
    merchant: 1,
    fisher: 1,
    raider: 1,
    decoy: 1,
    barge: 2.35,
    stealth: 1.35,
    fireship: 1.35,
    boss: 5.4,
  };
  const vessel: Vessel = {
    id: state.nextEntityId++,
    kind,
    lane,
    x: kind === 'boss' ? WORLD.WIDTH + 58 : WORLD.WIDTH + 38,
    y: clamp(baseY + yOffset, 120, WORLD.HEIGHT - 120),
    vx: -speedMap[kind] * speedMul,
    vy: 0,
    headingRad: 0,
    baseSpeed: speedMap[kind] * speedMul,
    hp: hpMap[kind],
    maxHp: hpMap[kind],
    disguised: kind === 'decoy',
    stealthed: kind === 'stealth',
    unlitSec: 0,
    armorBreakSec: 0,
    revealed: kind === 'boss',
    litNow: false,
    scrutinySec: 0,
    bellHoldSec: 0,
    stalledAtGate: false,
    gateRamCooldown: 1.4,
    bobPhase: (state.nextEntityId * 1.13) % (Math.PI * 2),
    hitFlashSec: 0,
    wake: [],
    alive: true,
    ...(kind === 'boss'
      ? {
          bossPhase: 1 as const,
          bossArmorHp: 4.05,
          bossMaxArmorHp: 4.05,
          bossChargeSec: 0,
          bossChargeDuration: 3.8,
          bossAttackCd: 2.2,
          bossStunSec: 0,
          bossTargetY: WORLD.TOWER_Y,
        }
      : {}),
  };
  state.vessels.push(vessel);

  if (kind === 'fireship') {
    state.pendingAudio.push({ type: 'fireship_alert' });
    addCallout(state, WORLD.WIDTH - 160, vessel.y - 24, '焚城火船逼近！', 'vermilion', true);
  } else if (kind === 'boss') {
    state.bossSpawned = true;
    state.pendingAudio.push({ type: 'boss_spawn' });
    triggerShake(state, 0.34, -1, 0);
    addCallout(state, WORLD.WIDTH * 0.56, 174, '黑漆楼船总帅来袭！', 'vermilion', true);
  }
  return vessel;
}

export function setAimPoint(state: GameState, worldX: number, worldY: number): void {
  if (!Number.isFinite(worldX) || !Number.isFinite(worldY)) return;
  const dx = Math.max(24, worldX - WORLD.TOWER_X);
  const dy = worldY - WORLD.TOWER_Y;
  state.targetBeamAngle = clamp(Math.atan2(dy, dx), WORLD.MIN_BEAM_ANGLE, WORLD.MAX_BEAM_ANGLE);
}

export function nudgeAimAngle(state: GameState, deltaRad: number): void {
  if (!Number.isFinite(deltaRad)) return;
  state.targetBeamAngle = clamp(
    state.targetBeamAngle + deltaRad,
    WORLD.MIN_BEAM_ANGLE,
    WORLD.MAX_BEAM_ANGLE
  );
}

export function toggleBeamMode(state: GameState, mode?: BeamMode): BeamMode {
  state.beamMode = mode ?? (state.beamMode === 'narrow' ? 'wide' : 'narrow');
  state.pendingAudio.push({ type: 'beam_mode' });
  addCallout(
    state,
    WORLD.TOWER_X + 74,
    WORLD.TOWER_Y - 26,
    state.beamMode === 'wide' ? '广照全湾' : '聚光远望',
    'gilt'
  );
  return state.beamMode;
}

export function toggleWatergate(state: GameState, gate: GateId): boolean {
  state.gates[gate] = !state.gates[gate];
  const isOpen = state.gates[gate];
  const gy = gate === 'north' ? WORLD.NORTH_GATE_Y : WORLD.SOUTH_GATE_Y;
  state.pendingAudio.push({ type: 'gate_toggle' });
  triggerShake(state, 0.11, isOpen ? 0 : -0.6, 0.4);
  addBurstParticles(state, WORLD.WALL_X + 6, gy - 14, 10, 'foam');
  addBurstParticles(state, WORLD.WALL_X + 6, gy + 14, 10, 'foam');

  if (!isOpen && state.gateChainCd[gate] <= 0) {
    state.gateChainLockSec[gate] = 3.8;
    state.gateChainCd[gate] = 5.5;
    addBurstParticles(state, WORLD.WALL_X + 12, gy, 10, 'gilt');
    addCallout(
      state,
      WORLD.WALL_X + 58,
      gy - 22,
      `${gate === 'north' ? '上河' : '下河'} · 铁链断闸!`,
      'vermilion',
      true
    );
  } else {
    if (isOpen) {
      state.gateChainLockSec[gate] = 0;
    }
    addCallout(
      state,
      WORLD.WALL_X + 34,
      gy - 22,
      `${gate === 'north' ? '上河' : '下河'}水门 · ${isOpen ? '开闸通航' : '闭闸断流'}`,
      isOpen ? 'pine' : 'vermilion'
    );
  }
  return isOpen;
}

function interruptBossCharge(state: GameState, boss: Vessel, source: 'salvo' | 'beacon'): void {
  if (!boss.bossChargeSec || boss.bossChargeSec <= 0) return;
  boss.bossChargeSec = 0;
  boss.bossStunSec = 2.4;
  boss.bossAttackCd = boss.bossPhase === 2 ? 7.6 : 9.6;
  boss.hitFlashSec = 0.35;
  state.bossInterruptCount += 1;
  state.oil = Math.min(state.maxOil, state.oil + 10);
  bumpCombo(state, 300);
  state.hitStopSec = Math.max(state.hitStopSec, 0.08);
  triggerShake(state, 0.28, 1, -0.3);
  state.pendingAudio.push({ type: 'boss_interrupt' });
  addBurstParticles(state, boss.x - 18, boss.y, 24, 'gilt');
  addBurstParticles(state, boss.x - 18, boss.y, 16, 'vermilion');
  addCallout(
    state,
    boss.x,
    boss.y - 102,
    source === 'beacon' ? '烽火截断蓄力!' : '截断蓄力!',
    'gilt',
    true
  );
}

export function igniteBeacon(state: GameState, which?: BeaconId): boolean {
  const northLit = state.northBeaconSec > 0;
  const southLit = state.southBeaconSec > 0;

  if (northLit && southLit) {
    addCallout(state, WORLD.BEACON_NORTH.x + 64, WORLD.TOWER_Y, '烽火连城燃正旺', 'gilt');
    return false;
  }

  if (northLit || southLit) {
    const targetTower: BeaconId = which ?? (northLit ? 'south' : 'north');
    if ((targetTower === 'north' && northLit) || (targetTower === 'south' && southLit)) {
      addCallout(state, WORLD.BEACON_NORTH.x + 64, WORLD.TOWER_Y, '请点对岸烟墩以启连城', 'gilt');
      return false;
    }
    const linkCost = 14;
    if (state.oil < linkCost) {
      addCallout(state, WORLD.TOWER_X + 60, WORLD.TOWER_Y - 40, '灯油不足 · 护商补油', 'vermilion');
      return false;
    }
    state.oil = Math.max(0, state.oil - linkCost);
    state.northBeaconSec = Math.max(state.northBeaconSec, 7.2);
    state.southBeaconSec = Math.max(state.southBeaconSec, 7.2);
    state.beaconActiveSec = Math.max(state.beaconActiveSec, 7.2);
    state.beaconLinkSec = 7.2;
    state.beaconCooldownSec = Math.max(state.beaconCooldownSec, 11.5);
    state.beaconWaveActive = true;
    state.beaconWaveRadius = 36;
    triggerShake(state, 0.26, 0, -1);
    state.pendingAudio.push({ type: 'beacon_link' });
    addBurstParticles(state, WORLD.BEACON_NORTH.x, WORLD.BEACON_NORTH.y, 26, 'gilt');
    addBurstParticles(state, WORLD.BEACON_SOUTH.x, WORLD.BEACON_SOUTH.y, 26, 'vermilion');
    addCallout(state, WORLD.WIDTH * 0.44, 174, '烽火连城!', 'gilt', true);

    for (const vessel of state.vessels) {
      if (!vessel.alive) continue;
      vessel.revealed = true;
      vessel.litNow = true;
      vessel.stealthed = false;
      vessel.unlitSec = 0;
      if (isHostileKind(vessel.kind)) {
        vessel.armorBreakSec = Math.max(vessel.armorBreakSec, 3.0);
      }
      if (vessel.disguised) {
        unmaskDecoy(state, vessel);
      }
      if (vessel.kind === 'boss' && vessel.bossChargeSec && vessel.bossChargeSec > 0) {
        interruptBossCharge(state, vessel, 'beacon');
      }
    }
    return true;
  }

  const cost = 18;
  if (state.beaconCooldownSec > 0) {
    addCallout(state, WORLD.BEACON_NORTH.x + 48, WORLD.BEACON_NORTH.y, '烽墩蓄火中', 'paper');
    return false;
  }
  if (state.oil < cost) {
    addCallout(state, WORLD.TOWER_X + 60, WORLD.TOWER_Y - 40, '灯油不足 · 护商补油', 'vermilion');
    return false;
  }
  const chosen: BeaconId = which ?? 'north';
  state.oil = Math.max(0, state.oil - cost);
  if (chosen === 'north') {
    state.northBeaconSec = 6.8;
  } else {
    state.southBeaconSec = 6.8;
  }
  state.beaconActiveSec = 6.8;
  state.beaconCooldownSec = 10.5;
  state.beaconWaveActive = true;
  state.beaconWaveRadius = 32;
  triggerShake(state, 0.22, 0.4, -0.6);
  state.pendingAudio.push({ type: 'beacon_ignite' });
  const pos = chosen === 'north' ? WORLD.BEACON_NORTH : WORLD.BEACON_SOUTH;
  addBurstParticles(state, pos.x, pos.y, 24, 'vermilion');
  addBurstParticles(state, pos.x, pos.y, 14, 'gilt');
  addCallout(
    state,
    WORLD.WIDTH * 0.46,
    170,
    chosen === 'north' ? '罗山传烽 · 再按E连城' : '宁村举火 · 再按E连城',
    'gilt'
  );

  for (const vessel of state.vessels) {
    if (!vessel.alive) continue;
    vessel.revealed = true;
    vessel.litNow = true;
    vessel.stealthed = false;
    vessel.unlitSec = 0;
    if (isHostileKind(vessel.kind)) {
      vessel.armorBreakSec = Math.max(vessel.armorBreakSec, 2.2);
    }
    if (vessel.disguised) {
      unmaskDecoy(state, vessel);
    }
    if (vessel.kind === 'boss' && vessel.bossChargeSec && vessel.bossChargeSec > 0) {
      interruptBossCharge(state, vessel, 'beacon');
    }
  }
  return true;
}

export function ringAlarmBell(state: GameState): boolean {
  if (state.bellCooldownSec > 0) {
    addCallout(state, WORLD.TOWER_X + 46, WORLD.TOWER_Y + 34, '警钟回响中', 'paper');
    return false;
  }
  state.bellCooldownSec = 8.5;
  state.bellWaveActive = true;
  state.bellWaveRadius = 26;
  state.pendingAudio.push({ type: 'bell_ring' });
  addCallout(state, WORLD.TOWER_X + 62, WORLD.TOWER_Y + 38, '环海警钟 · 民舟暂泊', 'gilt');

  for (const vessel of state.vessels) {
    if (!vessel.alive) continue;
    const dist = Math.hypot(vessel.x - WORLD.TOWER_X, vessel.y - WORLD.TOWER_Y);
    if (isFriendlyKind(vessel.kind)) {
      vessel.bellHoldSec = Math.max(vessel.bellHoldSec, 5.5);
    } else {
      vessel.bellHoldSec = Math.max(vessel.bellHoldSec, 2.3);
      if (vessel.disguised && dist <= 820) {
        unmaskDecoy(state, vessel);
      }
      if (vessel.stealthed && dist <= 640) {
        vessel.stealthed = false;
        vessel.revealed = true;
        vessel.unlitSec = 0;
        addCallout(state, vessel.x, vessel.y - 24, '钟震显形!', 'gilt', true);
      }
    }
  }
  return true;
}

function unmaskDecoy(state: GameState, vessel: Vessel): void {
  if (!vessel.disguised) return;
  vessel.disguised = false;
  vessel.revealed = true;
  vessel.armorBreakSec = Math.max(vessel.armorBreakSec, 1.8);
  vessel.baseSpeed = Math.max(vessel.baseSpeed, 78);
  state.decoysUnmasked += 1;
  bumpCombo(state, 65);
  state.pendingAudio.push({ type: 'decoy_unmasked' });
  addBurstParticles(state, vessel.x, vessel.y, 10, 'vermilion');
  addCallout(state, vessel.x, vessel.y - 24, '识破疑兵!', 'vermilion', true);
}

export function isPointInBeam(state: GameState, x: number, y: number): boolean {
  if (state.beaconActiveSec > 0) return true;
  const dx = x - WORLD.TOWER_X;
  const dy = y - WORLD.TOWER_Y;
  const dist = Math.hypot(dx, dy);
  const { halfAngle, range } = getBeamMetrics(state);
  if (dist > range) return false;
  const angle = Math.atan2(dy, dx);
  let diff = angle - state.beamAngle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff) <= halfAngle;
}

export function fireCrossbow(state: GameState, clickX?: number, clickY?: number): boolean {
  if (state.crossbowCooldown > 0 || state.arrows <= 0) {
    addCallout(
      state,
      WORLD.TOWER_X + 54,
      WORLD.TOWER_Y - 12,
      state.arrows <= 0 ? '弩箭装填中' : '连弩蓄弦中',
      'paper'
    );
    return false;
  }

  const litVessels = state.vessels.filter(
    (v) => v.alive && v.litNow && v.revealed && !v.stealthed
  );
  if (litVessels.length === 0) {
    const hasCloakedStealth = state.vessels.some((v) => v.alive && v.stealthed);
    addCallout(
      state,
      WORLD.TOWER_X + 98,
      WORLD.TOWER_Y,
      hasCloakedStealth ? '雾影隐身：须以灯束显形' : '先望后守：须先照亮来船',
      'gilt'
    );
    return false;
  }

  let target: Vessel | null = null;
  if (
    typeof clickX === 'number' &&
    typeof clickY === 'number' &&
    Number.isFinite(clickX) &&
    Number.isFinite(clickY)
  ) {
    let bestDist = 128;
    for (const v of litVessels) {
      const d = Math.hypot(v.x - clickX, v.y - clickY);
      if (d < bestDist) {
        bestDist = d;
        target = v;
      }
    }
  }

  if (!target) {
    const hostiles = litVessels
      .filter((v) => isHostileKind(v.kind) && !v.disguised)
      .sort((a, b) => {
        const aUrgent =
          (a.kind === 'boss' && (a.bossChargeSec ?? 0) > 0 ? -1000 : 0) +
          (a.kind === 'fireship' ? -240 : 0);
        const bUrgent =
          (b.kind === 'boss' && (b.bossChargeSec ?? 0) > 0 ? -1000 : 0) +
          (b.kind === 'fireship' ? -240 : 0);
        return a.x + aUrgent - (b.x + bUrgent);
      });
    if (hostiles.length > 0) {
      target = hostiles[0];
    } else {
      const suspicious = litVessels.filter((v) => v.disguised).sort((a, b) => a.x - b.x);
      if (suspicious.length > 0 && typeof clickX === 'number') {
        target = suspicious[0];
      } else {
        addCallout(state, WORLD.TOWER_X + 96, WORLD.TOWER_Y, '唯见民船，切忌误伤', 'pine');
        return false;
      }
    }
  }

  state.arrows -= 1;
  state.crossbowCooldown = state.beaconLinkSec > 0 ? 0.62 : 1.05;
  state.pendingAudio.push({ type: 'crossbow_fire' });

  const originY = WORLD.TOWER_Y + (target.y < WORLD.TOWER_Y ? -24 : 24);
  const critPowered = target.armorBreakSec > 0;
  addBurstParticles(state, WORLD.WALL_X + 10, originY, critPowered ? 9 : 6, 'gilt');

  const salvoOffsets = [
    { dy: 0, speed: 3.35, dealsDamage: true },
    { dy: -13, speed: 3.12, dealsDamage: false },
    { dy: 13, speed: 3.02, dealsDamage: false },
  ];
  for (const s of salvoOffsets) {
    state.bolts.push({
      id: state.nextEntityId++,
      x: WORLD.WALL_X + 6,
      y: originY + s.dy * 0.5,
      startX: WORLD.WALL_X + 6,
      startY: originY + s.dy * 0.5,
      targetX: target.x + (s.dealsDamage ? 0 : s.dy * 0.8),
      targetY: target.y + s.dy,
      targetVesselId: target.id,
      progress: 0,
      speed: s.speed,
      dealsDamage: s.dealsDamage,
      critPowered,
    });
  }
  return true;
}

function applyBoltImpact(state: GameState, target: Vessel, critPowered: boolean): void {
  if (!target.alive) return;
  target.hitFlashSec = 0.24;

  if (isFriendlyKind(target.kind)) {
    target.alive = false;
    state.friendlyLost += 1;
    state.fortressHp = Math.max(0, state.fortressHp - 12);
    state.score = Math.max(0, state.score - 80);
    resetCombo(state);
    triggerShake(state, 0.28, -0.7, 0.6);
    state.hitStopSec = 0.055;
    state.pendingAudio.push({ type: 'friendly_harmed' });
    addBurstParticles(state, target.x, target.y, 18, 'ash');
    addBurstParticles(state, target.x, target.y, 12, 'foam');
    addCallout(state, target.x, target.y - 20, '误伤民船！城防 -12', 'vermilion');
    return;
  }

  if (target.disguised) {
    unmaskDecoy(state, target);
  }

  const isCrit = critPowered || target.armorBreakSec > 0;
  const dmg = isCrit ? ARMOR_BREAK_DMG_MULT : 1.0;
  state.lastHitDamage = dmg;
  state.lastHitCrit = isCrit;

  if (target.kind === 'boss') {
    let extraStagger = 0;
    if (target.bossChargeSec && target.bossChargeSec > 0 && isCrit) {
      interruptBossCharge(state, target, 'salvo');
      extraStagger = 0.5;
    }
    const totalBossDmg = roundHp(dmg + extraStagger);
    if (target.bossPhase === 1 && (target.bossArmorHp ?? 0) > 0) {
      target.bossArmorHp = Math.max(0, roundHp((target.bossArmorHp ?? 0) - totalBossDmg));
      addBurstParticles(state, target.x - 16, target.y, 18, 'gilt');
      addBurstParticles(state, target.x - 16, target.y, 10, 'vermilion');
      if (target.bossArmorHp <= 0) {
        // Dramatic Phase 1 -> Phase 2 Armor-Shatter Spectacle!
        target.bossPhase = 2;
        state.hitStopSec = 0.11;
        triggerShake(state, 0.42, 1, -0.5);
        state.pendingAudio.push({ type: 'boss_phase2' });
        addArmorShatterBurst(state, target.x, target.y, 18);
        addBurstParticles(state, target.x, target.y, 34, 'vermilion');
        addBurstParticles(state, target.x, target.y, 26, 'gilt');
        addCallout(state, target.x, target.y - 102, '甲板崩裂·二阶段!', 'vermilion', true);
      } else {
        state.hitStopSec = Math.max(state.hitStopSec, 0.045);
        triggerShake(state, 0.16, 0.8, 0);
        state.pendingAudio.push({ type: 'enemy_hit' });
        addCallout(state, target.x, target.y - 98, isCrit ? '破甲! 裂漆甲' : '击中黑漆甲', 'gilt', isCrit);
      }
      return;
    }

    target.hp = Math.max(0, roundHp(target.hp - totalBossDmg));
    if (target.hp <= 0) {
      if (recordEnemySunk(state, target)) {
        state.triumphStampSec = 3.6;
        state.oil = Math.min(state.maxOil, state.oil + 25);
        bumpCombo(state, 1200);
        state.hitStopSec = 0.12;
        triggerShake(state, 0.48, 1, 0);
        state.pendingAudio.push({ type: 'boss_defeat' });
        addArmorShatterBurst(state, target.x, target.y, 22);
        addBurstParticles(state, target.x, target.y, 44, 'vermilion');
        addBurstParticles(state, target.x, target.y, 32, 'gilt');
        addBurstParticles(state, target.x, target.y, 20, 'foam');
        addCallout(state, target.x, target.y - 98, '斩灭总帅!', 'vermilion', true);
      }
    } else {
      state.hitStopSec = Math.max(state.hitStopSec, 0.05);
      triggerShake(state, 0.18, 0.9, 0);
      state.pendingAudio.push({ type: 'enemy_hit' });
      addBurstParticles(state, target.x, target.y, 18, 'vermilion');
      addBurstParticles(state, target.x, target.y, 12, 'gilt');
      addCallout(state, target.x, target.y - 98, isCrit ? '破甲! 贯总帅' : '击创旗舰', 'vermilion', isCrit);
    }
    return;
  }

  target.hp = roundHp(target.hp - dmg);
  if (target.hp <= 0) {
    if (recordEnemySunk(state, target)) {
      const ptsMap: Record<VesselKind, number> = {
        merchant: 0,
        fisher: 0,
        raider: 120,
        decoy: 160,
        stealth: 190,
        fireship: 210,
        barge: 240,
        boss: 1200,
      };
      const oilRecoverMap: Record<VesselKind, number> = {
        merchant: 0,
        fisher: 0,
        raider: 5,
        decoy: 5,
        stealth: 7,
        fireship: 7,
        barge: 9,
        boss: 25,
      };
      state.oil = Math.min(state.maxOil, state.oil + oilRecoverMap[target.kind]);
      bumpCombo(state, ptsMap[target.kind]);
      triggerShake(state, 0.24, 0.9, (target.y - WORLD.TOWER_Y) * 0.002);
      state.hitStopSec = 0.058;
      state.pendingAudio.push({ type: 'enemy_sunk' });
      addBurstParticles(state, target.x, target.y, 26, 'vermilion');
      addBurstParticles(state, target.x, target.y, 14, 'gilt');
      addBurstParticles(state, target.x, target.y, 12, 'foam');
      const sinkLabel =
        target.kind === 'stealth'
          ? '破甲! 斩雾影'
          : target.kind === 'fireship'
            ? '破甲! 熄火船'
            : target.kind === 'barge'
              ? '破甲! 碎铁舸'
              : isCrit
                ? '破甲!'
                : '弩破倭船';
      addCallout(state, target.x, target.y - 22, sinkLabel, 'vermilion', isCrit);
    }
  } else {
    triggerShake(state, 0.14, 0.65, 0);
    state.hitStopSec = 0.036;
    state.pendingAudio.push({ type: 'enemy_hit' });
    addBurstParticles(state, target.x, target.y, 14, 'gilt');
    addBurstParticles(state, target.x, target.y, 8, 'vermilion');
    addCallout(
      state,
      target.x,
      target.y - 20,
      isCrit ? '破甲! 裂铁甲' : '击裂甲板，再补一弩',
      'gilt',
      isCrit
    );
  }
}

function updateGuideMessage(state: GameState): void {
  const activeBoss = state.vessels.find((v) => v.alive && v.kind === 'boss');
  if (activeBoss) {
    if (activeBoss.bossChargeSec && activeBoss.bossChargeSec > 0) {
      state.guideMessage = '总帅重炮蓄力！照定齐射（F）或点烽火（E）截断蓄力！';
      return;
    }
    state.guideMessage =
      activeBoss.bossPhase === 1
        ? '黑漆楼船总帅压境（一阶段）！照定破甲齐射，连按 E 启烽火连城！'
        : '总帅甲板崩裂（二阶段赤金炉心）！打断红线蓄力，一举斩灭总帅！';
    return;
  }

  const activeFireship = state.vessels.find((v) => v.alive && v.kind === 'fireship');
  if (activeFireship) {
    state.guideMessage =
      '焚城火船疾驰而来！立刻照定明灯破甲点杀，或在触城前按 1/2 触发「铁链断闸」无伤拦截！';
    return;
  }

  const cloakedStealth = state.vessels.find((v) => v.alive && v.kind === 'stealth' && v.stealthed);
  if (cloakedStealth) {
    state.guideMessage =
      '暗雾中有雾影艨艟潜行（隐身免疫弩锁）——扫动铜镜光锥或点烽火（E）照出显形！';
    return;
  }

  if (state.beaconLinkSec > 0) {
    state.guideMessage = `烽火连城生效中（${Math.ceil(state.beaconLinkSec)}s）！连弩射速大增、铁链断闸与警钟冷却倍速恢复！`;
    return;
  }

  if (state.stage.id === 1) {
    const activeRaider = state.vessels.find((v) => v.alive && isHostileKind(v.kind));
    const activeFriendly = state.vessels.find((v) => v.alive && isFriendlyKind(v.kind));
    if (activeRaider && activeRaider.litNow) {
      state.guideMessage = '已挂「明灯破甲（+35%暴伤 / 减速15%）」！按 F 或点击敌船齐射连弩。';
    } else if (activeFriendly && !activeFriendly.litNow) {
      state.guideMessage = '海雾中隐约有帆影靠近——转动铜镜灯台照亮辨认！';
    } else if (state.savedCount >= 2 && state.beaconCooldownSec === 0) {
      state.guideMessage = '按 E 点燃罗山烽墩，再按 E 续点宁村烟墩可激发金色「烽火连城」光弧！';
    } else {
      state.guideMessage = '绿灯民船保水门开闸入港补油；倭船先望后守、明灯破甲击沉可回补薪火油！';
    }
    return;
  }

  if (state.oil < 25) {
    state.guideMessage = '警讯：灯油告急！切回聚光远望（Q），护商入港或击沉敌舰回补灯油。';
  } else if (state.vessels.some((v) => v.alive && v.stalledAtGate && isHostileKind(v.kind))) {
    state.guideMessage = '倭船正撞击闭闸！速以铜镜照定破甲并用城垛连弩（F）击沉。';
  } else if (state.vessels.some((v) => v.alive && v.disguised && v.litNow)) {
    state.guideMessage = '灯下疑影晃动——持续凝照或鸣警钟（R）验明真伪！';
  } else if (state.stage.hasTides) {
    state.guideMessage =
      state.tideLane === 'north'
        ? '东海大潮涌向上河水门（北道加速），善用铁链断闸与警钟节奏！'
        : '东海大潮涌向下河水门（南道加速），善用铁链断闸与警钟节奏！';
  } else {
    state.guideMessage = `${state.stage.title}：已引渡 ${state.savedCount}/${state.stage.minSaved} 舟，距破晓尚余 ${Math.ceil(state.remainingSec)} 秒。`;
  }
}

function spawnEndlessWave(state: GameState): void {
  state.endlessWaveIndex += 1;
  const idx = state.endlessWaveIndex;
  const lane: GateId = idx % 2 === 0 ? 'north' : 'south';
  const speedMul = Math.min(1.45, 0.96 + idx * 0.024);
  const roll = idx % 9;
  let kind: VesselKind;
  if (idx % 16 === 0 && !state.vessels.some((v) => v.alive && v.kind === 'boss')) {
    kind = 'boss';
  } else if (roll === 1 || roll === 5) {
    kind = idx % 4 === 0 ? 'fisher' : 'merchant';
  } else if (roll === 3 && idx >= 3) {
    kind = 'stealth';
  } else if (roll === 4 && idx >= 5) {
    kind = 'decoy';
  } else if (roll === 7 && idx >= 4) {
    kind = 'fireship';
  } else if (roll === 8 && idx >= 7) {
    kind = 'barge';
  } else {
    kind = 'raider';
  }
  spawnVessel(state, kind, lane, speedMul, ((idx * 17) % 36) - 18);
  const gap = Math.max(3.1, 6.2 - idx * 0.13);
  state.nextEndlessSpawnSec = state.elapsedSec + gap;
}

export function stepGame(state: GameState, dtRaw: number): void {
  if (state.phase !== 'playing') return;
  if (!Number.isFinite(dtRaw) || dtRaw <= 0) return;
  const dt = clamp(dtRaw, 0, 0.1);

  if (state.hitStopSec > 0) {
    state.hitStopSec = Math.max(0, state.hitStopSec - dt);
    state.screenShakeSec = Math.max(0, state.screenShakeSec - dt);
    return;
  }

  state.elapsedSec += dt;
  if (!state.stage.endless) {
    state.remainingSec = Math.max(0, state.stage.durationSec - state.elapsedSec);
  } else {
    state.remainingSec = state.elapsedSec;
  }

  const angleDelta = state.targetBeamAngle - state.beamAngle;
  state.beamAngle += angleDelta * Math.min(1, dt * 11);
  const linkRecoveryMul = state.beaconLinkSec > 0 ? 2.2 : 1.0;

  for (const gid of ['north', 'south'] as const) {
    const targetShutter = state.gates[gid] ? 0 : 1;
    state.gateShutter[gid] += (targetShutter - state.gateShutter[gid]) * Math.min(1, dt * 10);
    state.gateChainLockSec[gid] = Math.max(0, state.gateChainLockSec[gid] - dt);
    state.gateChainCd[gid] = Math.max(0, state.gateChainCd[gid] - dt * linkRecoveryMul);
  }

  state.crossbowCooldown = Math.max(0, state.crossbowCooldown - dt);
  state.northBeaconSec = Math.max(0, state.northBeaconSec - dt);
  state.southBeaconSec = Math.max(0, state.southBeaconSec - dt);
  state.beaconActiveSec = Math.max(
    0,
    Math.max(state.beaconActiveSec - dt, state.northBeaconSec, state.southBeaconSec)
  );
  state.beaconLinkSec = Math.max(0, state.beaconLinkSec - dt);
  state.beaconCooldownSec = Math.max(0, state.beaconCooldownSec - dt);
  state.bellCooldownSec = Math.max(0, state.bellCooldownSec - dt * linkRecoveryMul);
  state.screenShakeSec = Math.max(0, state.screenShakeSec - dt);
  state.triumphStampSec = Math.max(0, state.triumphStampSec - dt);

  if (state.comboCount > 0) {
    state.comboTimerSec = Math.max(0, state.comboTimerSec - dt);
    if (state.comboTimerSec <= 0) {
      resetCombo(state);
    }
  }

  if (state.beaconWaveActive) {
    state.beaconWaveRadius += 980 * dt;
    if (state.beaconWaveRadius > 1420) {
      state.beaconWaveActive = false;
      state.beaconWaveRadius = 0;
    }
  }

  if (state.arrows < state.maxArrows) {
    const regenRate = state.beaconLinkSec > 0 ? 2.0 : 1.0;
    state.arrowRegenTimer += dt * regenRate;
    if (state.arrowRegenTimer >= 3.2) {
      state.arrowRegenTimer -= 3.2;
      state.arrows += 1;
    }
  } else {
    state.arrowRegenTimer = 0;
  }

  const { oilBurnPerSec } = getBeamMetrics(state);
  const baseTrickle = 1.45;
  state.oil = clamp(state.oil + (baseTrickle - oilBurnPerSec) * dt, 0, state.maxOil);

  if (state.bellWaveActive) {
    state.bellWaveRadius += 760 * dt;
    if (state.bellWaveRadius > 1180) {
      state.bellWaveActive = false;
      state.bellWaveRadius = 0;
    }
  }

  if (state.stage.hasTides) {
    state.tideSwitchTimer -= dt;
    if (state.tideSwitchTimer <= 0) {
      state.tideSwitchTimer = 15.5;
      state.tideLane = state.tideLane === 'north' ? 'south' : 'north';
      addCallout(
        state,
        WORLD.WIDTH * 0.58,
        state.tideLane === 'north' ? WORLD.NORTH_GATE_Y : WORLD.SOUTH_GATE_Y,
        state.tideLane === 'north' ? '大潮转涌上河水门' : '大潮转涌下河水门',
        'gilt'
      );
    }
  }

  if (state.stage.endless) {
    if (state.elapsedSec >= state.nextEndlessSpawnSec) {
      spawnEndlessWave(state);
    }
  } else {
    while (
      state.nextSpawnIdx < state.stage.spawns.length &&
      state.elapsedSec >= state.stage.spawns[state.nextSpawnIdx].atSec
    ) {
      const ev = state.stage.spawns[state.nextSpawnIdx];
      spawnVessel(state, ev.kind, ev.lane, ev.speedMul ?? 1, ev.yOffset ?? 0);
      state.nextSpawnIdx += 1;
    }
  }

  for (const v of state.vessels) {
    if (!v.alive) continue;
    v.bobPhase += dt * 3.1;
    v.bellHoldSec = Math.max(0, v.bellHoldSec - dt);
    v.hitFlashSec = Math.max(0, v.hitFlashSec - dt);
    v.armorBreakSec = Math.max(0, v.armorBreakSec - dt);

    const inLight = isPointInBeam(state, v.x, v.y);
    v.litNow = inLight;

    if (inLight) {
      v.unlitSec = 0;
      const wasStealthed = v.stealthed;
      v.revealed = true;
      if (v.stealthed) {
        v.stealthed = false;
        state.pendingAudio.push({ type: 'armor_break' });
        addBurstParticles(state, v.x, v.y, 10, 'gilt');
        addCallout(state, v.x, v.y - 26, '显形·破甲!', 'gilt', true);
      }
      if (v.disguised) {
        v.scrutinySec += dt;
        if (v.scrutinySec >= 1.05) {
          unmaskDecoy(state, v);
        }
      }
      if (isHostileKind(v.kind) && !v.disguised) {
        const freshlyMarked = v.armorBreakSec <= 0 && !wasStealthed;
        v.armorBreakSec = Math.max(v.armorBreakSec, 1.15);
        if (freshlyMarked && v.kind !== 'boss') {
          state.pendingAudio.push({ type: 'armor_break' });
        }
      }
    } else if (v.kind === 'stealth') {
      v.unlitSec += dt;
      if (v.unlitSec >= 1.2) {
        v.stealthed = true;
        v.revealed = false;
      }
    }

    // Fireship blazing spark fountain (bow & stern flying embers)
    if (
      v.kind === 'fireship' &&
      Math.floor(state.elapsedSec * 28) !== Math.floor((state.elapsedSec - dt) * 28)
    ) {
      for (let s = 0; s < 2; s++) {
        state.particles.push({
          x: v.x + (s === 0 ? 22 : -14),
          y: v.y + (((state.nextEntityId * 7) % 16) - 8),
          vx: (s === 0 ? 48 : 22) + ((state.nextEntityId * 11) % 38),
          vy: -26 + ((state.nextEntityId * 5) % 44),
          size: 2.4 + (state.nextEntityId % 3) * 0.9,
          life: 0.44,
          maxLife: 0.44,
          tone: state.nextEntityId % 2 === 0 ? 'vermilion' : 'gilt',
        });
        state.nextEntityId += 1;
      }
    }

    // Boss Phase 2 exposed fiery core sparks
    if (
      v.kind === 'boss' &&
      v.bossPhase === 2 &&
      Math.floor(state.elapsedSec * 20) !== Math.floor((state.elapsedSec - dt) * 20)
    ) {
      state.particles.push({
        x: v.x + (((state.nextEntityId * 13) % 34) - 17),
        y: v.y + (((state.nextEntityId * 7) % 24) - 12),
        vx: 14 + ((state.nextEntityId * 9) % 28),
        vy: -36 - ((state.nextEntityId * 5) % 24),
        size: 2.6 + (state.nextEntityId % 3) * 0.8,
        life: 0.52,
        maxLife: 0.52,
        tone: state.nextEntityId % 3 === 0 ? 'gilt' : 'vermilion',
      });
      state.nextEntityId += 1;
    }

    if (v.kind === 'boss') {
      const slowMul = v.armorBreakSec > 0 ? ARMOR_BREAK_SLOW_MULT : 1;
      const siegeX = v.bossPhase === 2 ? 785 : 845;
      v.bossStunSec = Math.max(0, (v.bossStunSec ?? 0) - dt);

      if (v.x > siegeX) {
        v.vx = -v.baseSpeed * slowMul;
        v.x += v.vx * dt;
      } else {
        v.vx = 0;
      }

      const weaveAmp = v.bossPhase === 2 ? 155 : 120;
      const weaveFreq = v.bossPhase === 2 ? 0.62 : 0.42;
      const desiredY = WORLD.TOWER_Y + Math.sin(state.elapsedSec * weaveFreq) * weaveAmp;
      const dy = desiredY - v.y;
      v.vy = clamp(dy * 1.15, -56, 56) * slowMul * (v.bossStunSec > 0 ? 0.25 : 1);
      v.y = clamp(v.y + v.vy * dt, 160, WORLD.HEIGHT - 160);
      v.headingRad = clamp(-v.vy * 0.003, -0.18, 0.18);

      if (
        v.wake.length === 0 ||
        Math.hypot(v.x - v.wake[v.wake.length - 1].x, v.y - v.wake[v.wake.length - 1].y) >= 16
      ) {
        v.wake.push({ x: v.x + 48, y: v.y });
        if (v.wake.length > 10) v.wake.shift();
      }

      if (v.bossStunSec <= 0 && v.x <= 930) {
        if ((v.bossChargeSec ?? 0) > 0) {
          v.bossChargeSec = (v.bossChargeSec ?? 0) + dt;
          if (v.bossChargeSec >= (v.bossChargeDuration ?? 3.8)) {
            v.bossChargeSec = 0;
            v.bossAttackCd = v.bossPhase === 2 ? 8.0 : 10.4;
            state.fortressHp = Math.max(0, state.fortressHp - 22);
            resetCombo(state);
            triggerShake(state, 0.4, -1, 0);
            state.pendingAudio.push({ type: 'fortress_hit' });
            addBurstParticles(state, WORLD.WALL_X + 16, WORLD.TOWER_Y, 30, 'vermilion');
            addBurstParticles(state, WORLD.WALL_X + 16, WORLD.TOWER_Y, 16, 'gilt');
            addCallout(state, WORLD.WALL_X + 108, WORLD.TOWER_Y - 34, '总帅重炮轰城 -22', 'vermilion', true);
          }
        } else {
          v.bossAttackCd = Math.max(0, (v.bossAttackCd ?? 6) - dt);
          if (v.bossAttackCd <= 0) {
            v.bossChargeDuration = v.bossPhase === 2 ? 3.4 : 3.9;
            v.bossChargeSec = 0.01;
            state.pendingAudio.push({ type: 'boss_charge' });
            addCallout(state, v.x, v.y - 98, '总帅重炮蓄力！速打断', 'vermilion', true);
          }
        }
      }
      continue;
    }

    const targetGateY = v.lane === 'north' ? WORLD.NORTH_GATE_Y : WORLD.SOUTH_GATE_Y;
    const gateOpen = state.gates[v.lane];
    const tideMul = state.stage.hasTides && state.tideLane === v.lane ? 1.32 : 1;
    const beaconFriendBoost =
      state.beaconActiveSec > 0 && isFriendlyKind(v.kind) ? 1.24 : 1;
    const armorBreakSlow =
      isHostileKind(v.kind) && v.armorBreakSec > 0 ? ARMOR_BREAK_SLOW_MULT : 1;

    const shouldHoldForBell =
      isFriendlyKind(v.kind) && v.bellHoldSec > 0 && (!gateOpen || v.x < 395);

    let speed = v.baseSpeed * tideMul * beaconFriendBoost * armorBreakSlow;
    if (isHostileKind(v.kind) && v.bellHoldSec > 0) {
      speed *= 0.42;
    }

    let steerY = (targetGateY - v.y) * 0.65;
    let dodgingLitReef = false;
    for (const reef of state.stage.reefs) {
      const dx = v.x - reef.x;
      const dy = v.y - reef.y;
      const dist = Math.hypot(dx, dy);
      const safeRadius = reef.radius + 64;
      if (dist < safeRadius && v.x > reef.x - 16) {
        if (isFriendlyKind(v.kind)) {
          if (v.litNow || state.beaconActiveSec > 0 || v.bellHoldSec > 0) {
            const pushDir = dy === 0 ? (v.lane === 'north' ? -1 : 1) : Math.sign(dy);
            steerY += pushDir * 165;
            dodgingLitReef = true;
          } else if (dist < reef.radius + 13) {
            v.alive = false;
            state.friendlyLost += 1;
            state.fortressHp = Math.max(0, state.fortressHp - 10);
            resetCombo(state);
            triggerShake(state, 0.22, -0.5, 0.5);
            state.pendingAudio.push({ type: 'friendly_harmed' });
            addBurstParticles(state, v.x, v.y, 12, 'ash');
            addCallout(state, v.x, v.y - 20, '民船触暗礁！须明灯引渡', 'vermilion');
            break;
          }
        } else if (dist < reef.radius + 46) {
          const pushDir = dy === 0 ? 1 : Math.sign(dy);
          steerY += pushDir * 95;
        }
      }
    }
    if (!v.alive) continue;

    if (shouldHoldForBell && v.x <= 385) {
      v.vx = 0;
      v.vy = clamp(steerY, -30, 30);
      v.stalledAtGate = false;
    } else if (v.x <= WORLD.WALL_X + 26 && !gateOpen) {
      if (v.kind === 'fireship') {
        if (recordEnemySunk(state, v)) {
          if (state.gateChainLockSec[v.lane] > 0) {
            state.chainBlocksCount += 1;
            state.oil = Math.min(state.maxOil, state.oil + 6);
            bumpCombo(state, 200);
            state.hitStopSec = 0.06;
            triggerShake(state, 0.24, -1, 0);
            state.pendingAudio.push({ type: 'chain_block' });
            addBurstParticles(state, WORLD.WALL_X + 16, v.y, 24, 'gilt');
            addBurstParticles(state, WORLD.WALL_X + 16, v.y, 18, 'foam');
            addBurstParticles(state, WORLD.WALL_X + 16, v.y, 14, 'vermilion');
            addCallout(state, WORLD.WALL_X + 68, v.y - 24, '断闸!', 'gilt', true);
          } else {
            state.fortressHp = Math.max(0, state.fortressHp - 8);
            triggerShake(state, 0.22, -0.8, 0);
            state.pendingAudio.push({ type: 'fortress_hit' });
            addBurstParticles(state, WORLD.WALL_X + 12, v.y, 20, 'vermilion');
            addCallout(state, WORLD.WALL_X + 66, v.y - 20, '闭闸阻火 -8', 'vermilion');
          }
        }
        continue;
      }

      v.x = WORLD.WALL_X + 26;
      v.vx = 0;
      v.vy = 0;
      v.stalledAtGate = true;
      v.gateRamCooldown -= dt;
      if (v.gateRamCooldown <= 0) {
        if (isHostileKind(v.kind)) {
          const dmg = v.kind === 'barge' ? 9 : 5;
          v.gateRamCooldown = v.kind === 'barge' ? 2.3 : 2.6;
          state.fortressHp = Math.max(0, state.fortressHp - dmg);
          triggerShake(state, 0.16, -0.7, 0);
          state.pendingAudio.push({ type: 'fortress_hit' });
          addBurstParticles(state, WORLD.WALL_X + 10, v.y, 8, 'vermilion');
          addCallout(state, WORLD.WALL_X + 46, v.y - 16, `敌舟撞闸 -${dmg}`, 'vermilion');
        } else {
          v.gateRamCooldown = 3.2;
          addCallout(state, WORLD.WALL_X + 54, v.y - 18, '归舟候闸，请开水门！', 'gilt');
        }
      }
    } else {
      v.stalledAtGate = false;
      v.vx = -speed;
      v.vy = clamp(steerY, dodgingLitReef ? -98 : -78, dodgingLitReef ? 98 : 78);
      v.x += v.vx * dt;
      v.y = clamp(v.y + v.vy * dt, 98, WORLD.HEIGHT - 98);
      const desiredHeading = clamp(Math.atan2(-v.vy, Math.max(18, -v.vx)), -0.45, 0.45);
      v.headingRad += (desiredHeading - v.headingRad) * Math.min(1, dt * 6.5);
      if (
        v.wake.length === 0 ||
        Math.hypot(v.x - v.wake[v.wake.length - 1].x, v.y - v.wake[v.wake.length - 1].y) >= 14
      ) {
        v.wake.push({ x: v.x + 22, y: v.y });
        if (v.wake.length > 10) v.wake.shift();
      }
    }

    if (v.x <= WORLD.WALL_X - 8 && gateOpen) {
      v.alive = false;
      if (isFriendlyKind(v.kind)) {
        const oilGain = v.kind === 'merchant' ? 18 : 13;
        const pts = v.kind === 'merchant' ? 160 : 125;
        state.savedCount += 1;
        state.oil = Math.min(state.maxOil, state.oil + oilGain);
        bumpCombo(state, pts);
        if (state.stage.endless) {
          state.fortressHp = Math.min(state.maxFortressHp, state.fortressHp + 3);
        }
        state.pendingAudio.push({ type: 'friendly_saved' });
        addBurstParticles(state, WORLD.WALL_X - 18, v.y, 12, 'pine');
        addCallout(state, WORLD.WALL_X + 42, v.y - 18, `归舟入港 +${oilGain}油`, 'pine');
      } else {
        const dmg = v.kind === 'barge' ? 30 : v.kind === 'fireship' ? 28 : 22;
        state.fortressHp = Math.max(0, state.fortressHp - dmg);
        resetCombo(state);
        triggerShake(state, 0.34, -1, 0);
        state.pendingAudio.push({ type: 'fortress_hit' });
        addBurstParticles(state, WORLD.WALL_X - 10, v.y, v.kind === 'fireship' ? 28 : 18, 'vermilion');
        addCallout(
          state,
          WORLD.WALL_X + 58,
          v.y - 18,
          v.kind === 'fireship'
            ? `火船焚城 -${dmg}`
            : v.disguised
              ? `疑兵混入 -${dmg}`
              : `倭寇闯城 -${dmg}`,
          'vermilion',
          v.kind === 'fireship'
        );
      }
    }
  }

  state.vessels = state.vessels.filter((v) => v.alive);

  for (const b of state.bolts) {
    const tracked = b.targetVesselId
      ? state.vessels.find((v) => v.id === b.targetVesselId && v.alive)
      : undefined;
    if (tracked) {
      b.targetX = tracked.x;
      b.targetY = tracked.y;
    }
    b.progress += b.speed * dt;
    const t = clamp(b.progress, 0, 1);
    b.x = b.startX + (b.targetX - b.startX) * t;
    b.y = b.startY + (b.targetY - b.startY) * t - Math.sin(t * Math.PI) * 28;
    if (b.progress >= 1 && tracked && b.dealsDamage) {
      applyBoltImpact(state, tracked, b.critPowered);
    } else if (b.progress >= 1 && !b.dealsDamage) {
      addBurstParticles(state, b.targetX, b.targetY, 5, 'gilt');
    }
  }
  state.bolts = state.bolts.filter((b) => b.progress < 1);
  state.vessels = state.vessels.filter((v) => v.alive);

  if (
    state.beaconActiveSec > 0 &&
    Math.floor(state.elapsedSec * 20) !== Math.floor((state.elapsedSec - dt) * 20)
  ) {
    const sourceBeacon =
      state.southBeaconSec > 0 && (state.northBeaconSec <= 0 || state.nextEntityId % 2 === 1)
        ? WORLD.BEACON_SOUTH
        : WORLD.BEACON_NORTH;
    state.particles.push({
      x: sourceBeacon.x + (((state.nextEntityId * 13) % 24) - 12),
      y: sourceBeacon.y - 8,
      vx: -12 + ((state.nextEntityId * 7) % 24),
      vy: -42 - ((state.nextEntityId * 5) % 30),
      size: 2.5,
      life: 0.75,
      maxLife: 0.75,
      tone: state.nextEntityId % 2 === 0 ? 'vermilion' : 'gilt',
    });
    state.nextEntityId += 1;
  }

  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);

  for (const sh of state.armorShards) {
    sh.x += sh.vx * dt;
    sh.y += sh.vy * dt;
    sh.vy += 120 * dt;
    sh.rot += sh.vRot * dt;
    sh.life -= dt;
  }
  state.armorShards = state.armorShards.filter((sh) => sh.life > 0);

  for (const sw of state.phaseShockwaves) {
    sw.radius += 560 * dt;
  }
  state.phaseShockwaves = state.phaseShockwaves.filter((sw) => sw.radius < sw.maxRadius);

  // Fixed safe-lane callouts stay anchored cleanly on their assigned slot (0 or 1) and fade in 1.2s
  for (const c of state.callouts) {
    c.ttl -= dt;
  }
  state.callouts = state.callouts.filter((c) => c.ttl > 0);

  updateGuideMessage(state);

  if (state.fortressHp <= 0) {
    state.fortressHp = 0;
    state.phase = 'defeat';
    state.sealRank = '失';
    state.stars = 0;
    state.pendingAudio.push({ type: 'defeat' });
    return;
  }

  if (!state.stage.endless) {
    const allSpawned = state.nextSpawnIdx >= state.stage.spawns.length;
    const bossAlive = state.vessels.some((v) => v.alive && v.kind === 'boss');
    const stageHasBoss = state.stage.spawns.some((s) => s.kind === 'boss');
    const bossCleared = !stageHasBoss || (state.bossDefeated && !bossAlive && state.sunkCount >= 1);
    const waveClearedEarly = allSpawned && state.vessels.length === 0 && state.elapsedSec > 10;

    if ((state.remainingSec <= 0 || waveClearedEarly) && !bossAlive) {
      if (state.savedCount >= state.stage.minSaved && bossCleared) {
        state.phase = 'victory';
        state.score += Math.round(state.fortressHp * 6 + state.oil * 2 + state.maxCombo * 30);
        if (state.fortressHp >= 85 && state.friendlyLost === 0) {
          state.sealRank = '甲';
          state.stars = 3;
        } else if (state.fortressHp >= 55) {
          state.sealRank = '乙';
          state.stars = 2;
        } else {
          state.sealRank = '丙';
          state.stars = 1;
        }
        state.pendingAudio.push({ type: 'victory' });
      } else if ((state.remainingSec <= 0 || waveClearedEarly) && (!stageHasBoss || state.bossDefeated)) {
        state.phase = 'defeat';
        state.sealRank = '失';
        state.stars = 0;
        state.pendingAudio.push({ type: 'defeat' });
      }
    }
  }
}

export function drainAudioEvents(state: GameState) {
  const out = state.pendingAudio.slice();
  state.pendingAudio.length = 0;
  return out;
}
