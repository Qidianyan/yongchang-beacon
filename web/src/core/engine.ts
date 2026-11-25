import {
  WORLD,
  type BeamMode,
  type GameState,
  type GateId,
  type StageConfig,
  type Vessel,
  type VesselKind,
} from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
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
    arrows: 6,
    maxArrows: 6,
    arrowRegenTimer: 0,
    crossbowCooldown: 0,
    beaconActiveSec: 0,
    beaconCooldownSec: 0,
    beaconWaveRadius: 0,
    beaconWaveActive: false,
    bellCooldownSec: 0,
    bellWaveRadius: 0,
    bellWaveActive: false,
    tideLane: stage.hasTides ? 'north' : 'calm',
    tideSwitchTimer: 16,
    score: 0,
    savedCount: 0,
    defeatedCount: 0,
    friendlyLost: 0,
    decoysUnmasked: 0,
    endlessWaveIndex: 0,
    nextEndlessSpawnSec: 1.8,
    nextSpawnIdx: 0,
    nextEntityId: 1,
    vessels: [],
    bolts: [],
    callouts: [],
    particles: [],
    pendingAudio: [],
    guideMessage:
      stage.id === 1
        ? '移动光标或方向键转动铜镜灯台，照亮迷雾中来船。'
        : `${stage.title}：点烽望归舟，闭闸御倭寇。`,
    screenShakeSec: 0,
    hitStopSec: 0,
    sealRank: '甲',
  };
}

function addCallout(
  state: GameState,
  x: number,
  y: number,
  text: string,
  tone: 'pine' | 'vermilion' | 'gilt' | 'paper'
): void {
  state.callouts.push({
    id: state.nextEntityId++,
    x,
    y,
    text,
    tone,
    ttl: 1.8,
    maxTtl: 1.8,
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

export function spawnVessel(
  state: GameState,
  kind: VesselKind,
  lane: GateId,
  speedMul = 1,
  yOffset = 0
): Vessel {
  const baseY = lane === 'north' ? WORLD.NORTH_GATE_Y : WORLD.SOUTH_GATE_Y;
  const speedMap: Record<VesselKind, number> = {
    merchant: 58,
    fisher: 68,
    raider: 84,
    decoy: 65,
    barge: 52,
  };
  const hpMap: Record<VesselKind, number> = {
    merchant: 1,
    fisher: 1,
    raider: 1,
    decoy: 1,
    barge: 2,
  };
  const vessel: Vessel = {
    id: state.nextEntityId++,
    kind,
    lane,
    x: WORLD.WIDTH + 38,
    y: clamp(baseY + yOffset, 120, WORLD.HEIGHT - 120),
    vx: -speedMap[kind] * speedMul,
    vy: 0,
    headingRad: 0,
    baseSpeed: speedMap[kind] * speedMul,
    hp: hpMap[kind],
    maxHp: hpMap[kind],
    disguised: kind === 'decoy',
    revealed: false,
    litNow: false,
    scrutinySec: 0,
    bellHoldSec: 0,
    stalledAtGate: false,
    gateRamCooldown: 1.4,
    bobPhase: (state.nextEntityId * 1.13) % (Math.PI * 2),
    hitFlashSec: 0,
    wake: [],
    alive: true,
  };
  state.vessels.push(vessel);
  return vessel;
}

export function setAimPoint(state: GameState, worldX: number, worldY: number): void {
  const dx = Math.max(24, worldX - WORLD.TOWER_X);
  const dy = worldY - WORLD.TOWER_Y;
  state.targetBeamAngle = clamp(Math.atan2(dy, dx), WORLD.MIN_BEAM_ANGLE, WORLD.MAX_BEAM_ANGLE);
}

export function nudgeAimAngle(state: GameState, deltaRad: number): void {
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
  state.screenShakeSec = Math.max(state.screenShakeSec, 0.1);
  // Water splash burst when heavy iron-wood sluice slams into canal or lifts
  addBurstParticles(state, WORLD.WALL_X + 6, gy - 14, 10, 'foam');
  addBurstParticles(state, WORLD.WALL_X + 6, gy + 14, 10, 'foam');
  addCallout(
    state,
    WORLD.WALL_X + 34,
    gy - 22,
    `${gate === 'north' ? '上河' : '下河'}水门 · ${isOpen ? '开闸通航' : '闭闸断流'}`,
    isOpen ? 'pine' : 'vermilion'
  );
  return isOpen;
}

export function igniteBeacon(state: GameState): boolean {
  const cost = 22;
  if (state.beaconCooldownSec > 0) {
    addCallout(state, WORLD.BEACON_NORTH.x + 48, WORLD.BEACON_NORTH.y, '烽墩蓄火中', 'paper');
    return false;
  }
  if (state.oil < cost) {
    addCallout(state, WORLD.TOWER_X + 60, WORLD.TOWER_Y - 40, '灯油不足 · 护商补油', 'vermilion');
    return false;
  }
  state.oil = Math.max(0, state.oil - cost);
  state.beaconActiveSec = 6.2;
  state.beaconCooldownSec = 11.5;
  state.beaconWaveActive = true;
  state.beaconWaveRadius = 32;
  state.screenShakeSec = Math.max(state.screenShakeSec, 0.22);
  state.pendingAudio.push({ type: 'beacon_ignite' });
  addBurstParticles(state, WORLD.BEACON_NORTH.x, WORLD.BEACON_NORTH.y, 24, 'vermilion');
  addBurstParticles(state, WORLD.BEACON_SOUTH.x, WORLD.BEACON_SOUTH.y, 24, 'gilt');
  addCallout(state, WORLD.WIDTH * 0.46, 130, '罗山传烽 · 全湾尽明', 'gilt');

  for (const vessel of state.vessels) {
    if (!vessel.alive) continue;
    vessel.revealed = true;
    vessel.litNow = true;
    if (vessel.disguised) {
      unmaskDecoy(state, vessel);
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
    }
  }
  return true;
}

function unmaskDecoy(state: GameState, vessel: Vessel): void {
  if (!vessel.disguised) return;
  vessel.disguised = false;
  vessel.revealed = true;
  vessel.baseSpeed = Math.max(vessel.baseSpeed, 78);
  state.decoysUnmasked += 1;
  state.score += 65;
  state.pendingAudio.push({ type: 'decoy_unmasked' });
  addBurstParticles(state, vessel.x, vessel.y, 10, 'vermilion');
  addCallout(state, vessel.x, vessel.y - 24, '识破伪灯疑兵！', 'vermilion');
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

  const litVessels = state.vessels.filter((v) => v.alive && v.litNow && v.revealed);
  if (litVessels.length === 0) {
    addCallout(state, WORLD.TOWER_X + 90, WORLD.TOWER_Y, '先望后守：须先照亮来船', 'gilt');
    return false;
  }

  let target: Vessel | null = null;
  if (typeof clickX === 'number' && typeof clickY === 'number') {
    let bestDist = 110;
    for (const v of litVessels) {
      const d = Math.hypot(v.x - clickX, v.y - clickY);
      if (d < bestDist) {
        bestDist = d;
        target = v;
      }
    }
  }

  if (!target) {
    // Keyboard / gamepad fire prioritizes unmasked hostiles closest to wall
    const hostiles = litVessels
      .filter((v) => isHostileKind(v.kind) && !v.disguised)
      .sort((a, b) => a.x - b.x);
    if (hostiles.length > 0) {
      target = hostiles[0];
    } else {
      const suspicious = litVessels.filter((v) => v.disguised).sort((a, b) => a.x - b.x);
      if (suspicious.length > 0 && typeof clickX === 'number') {
        target = suspicious[0];
      } else {
        addCallout(state, WORLD.TOWER_X + 96, WORLD.TOWER_Y, '光束内唯见民船，切忌误伤', 'pine');
        return false;
      }
    }
  }

  state.arrows -= 1;
  state.crossbowCooldown = 1.05;
  state.pendingAudio.push({ type: 'crossbow_fire' });

  const originY = WORLD.TOWER_Y + (target.y < WORLD.TOWER_Y ? -24 : 24);
  addBurstParticles(state, WORLD.WALL_X + 10, originY, 6, 'gilt');

  // 3-bolt Ming repeating crossbow salvo (primary deals hit; two flanking bolts add volley drama)
  const salvoOffsets = [
    { dy: 0, speed: 3.25, dealsDamage: true },
    { dy: -13, speed: 3.05, dealsDamage: false },
    { dy: 13, speed: 2.95, dealsDamage: false },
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
    });
  }
  return true;
}

function applyBoltImpact(state: GameState, target: Vessel): void {
  if (!target.alive) return;
  target.hitFlashSec = 0.22;

  if (isFriendlyKind(target.kind)) {
    target.alive = false;
    state.friendlyLost += 1;
    state.fortressHp = Math.max(0, state.fortressHp - 12);
    state.score = Math.max(0, state.score - 80);
    state.screenShakeSec = 0.28;
    state.hitStopSec = 0.055;
    state.pendingAudio.push({ type: 'friendly_harmed' });
    addBurstParticles(state, target.x, target.y, 18, 'ash');
    addBurstParticles(state, target.x, target.y, 12, 'foam');
    addCallout(state, target.x, target.y - 20, '误伤归航民船！城心受损 -12', 'vermilion');
    return;
  }

  if (target.disguised) {
    unmaskDecoy(state, target);
  }

  target.hp -= 1;
  if (target.hp <= 0) {
    target.alive = false;
    state.defeatedCount += 1;
    const pts = target.kind === 'barge' ? 220 : target.kind === 'decoy' ? 160 : 120;
    state.score += pts;
    state.screenShakeSec = Math.max(state.screenShakeSec, 0.24);
    state.hitStopSec = 0.055;
    state.pendingAudio.push({ type: 'enemy_sunk' });
    addBurstParticles(state, target.x, target.y, 26, 'vermilion');
    addBurstParticles(state, target.x, target.y, 14, 'gilt');
    addBurstParticles(state, target.x, target.y, 12, 'foam');
    addCallout(
      state,
      target.x,
      target.y - 20,
      target.kind === 'barge' ? '击沉铁甲撞舟！' : '弩破倭船！',
      'vermilion'
    );
  } else {
    state.screenShakeSec = Math.max(state.screenShakeSec, 0.14);
    state.hitStopSec = 0.035;
    state.pendingAudio.push({ type: 'enemy_hit' });
    addBurstParticles(state, target.x, target.y, 14, 'gilt');
    addBurstParticles(state, target.x, target.y, 8, 'vermilion');
    addCallout(state, target.x, target.y - 20, '击裂甲板，再补一弩！', 'gilt');
  }
}

function updateGuideMessage(state: GameState): void {
  if (state.stage.id === 1) {
    const activeRaider = state.vessels.find((v) => v.alive && isHostileKind(v.kind));
    const activeFriendly = state.vessels.find((v) => v.alive && isFriendlyKind(v.kind));
    if (activeRaider && activeRaider.litNow) {
      state.guideMessage = '已照定倭寇快船！按 F / 点击敌船齐射连弩，或按 1/2 闭闸阻截。';
    } else if (activeFriendly && !activeFriendly.litNow) {
      state.guideMessage = '海雾中隐约有帆影靠近——转动铜镜灯台照亮辨认！';
    } else if (state.savedCount >= 2 && state.beaconCooldownSec === 0) {
      state.guideMessage = '可按 E 点燃罗山烽火台照破全湾迷雾，或按 R 鸣响警钟。';
    } else {
      state.guideMessage = '绿灯民船保水门开闸入港补油；赤旗倭船先照亮再齐射连弩！';
    }
    return;
  }

  if (state.oil < 25) {
    state.guideMessage = '警讯：灯油告急！切回聚光远望（Q），速护民船入港补油。';
  } else if (state.vessels.some((v) => v.alive && v.stalledAtGate && isHostileKind(v.kind))) {
    state.guideMessage = '倭船正撞击闭闸！速以铜镜照定并用城垛连弩（F）击沉。';
  } else if (state.vessels.some((v) => v.alive && v.disguised && v.litNow)) {
    state.guideMessage = '灯下疑影晃动——持续凝照或鸣警钟（R）验明真伪！';
  } else if (state.stage.hasTides) {
    state.guideMessage =
      state.tideLane === 'north'
        ? '东海大潮涌向上河水门（北道加速），留意闭闸与警钟节奏！'
        : '东海大潮涌向下河水门（南道加速），留意闭闸与警钟节奏！';
  } else {
    state.guideMessage = `${state.stage.title}：已引渡 ${state.savedCount}/${state.stage.minSaved} 舟，距破晓尚余 ${Math.ceil(state.remainingSec)} 秒。`;
  }
}

function spawnEndlessWave(state: GameState): void {
  state.endlessWaveIndex += 1;
  const idx = state.endlessWaveIndex;
  const lane: GateId = idx % 2 === 0 ? 'north' : 'south';
  const speedMul = Math.min(1.45, 0.96 + idx * 0.025);
  const roll = idx % 7;
  let kind: VesselKind;
  if (roll === 1 || roll === 4) {
    kind = idx % 4 === 0 ? 'fisher' : 'merchant';
  } else if (roll === 3 && idx >= 4) {
    kind = 'decoy';
  } else if (roll === 6 && idx >= 6) {
    kind = 'barge';
  } else {
    kind = 'raider';
  }
  spawnVessel(state, kind, lane, speedMul, ((idx * 17) % 36) - 18);
  const gap = Math.max(3.2, 6.4 - idx * 0.14);
  state.nextEndlessSpawnSec = state.elapsedSec + gap;
}

export function stepGame(state: GameState, dtRaw: number): void {
  if (state.phase !== 'playing') return;
  const dt = clamp(dtRaw, 0, 0.1);

  // Brief impact hit-stop freeze for combat punch while screen shake continues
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

  // Smooth copper-mirror rotation & watergate sluice shutter motion
  const angleDelta = state.targetBeamAngle - state.beamAngle;
  state.beamAngle += angleDelta * Math.min(1, dt * 11);
  for (const gid of ['north', 'south'] as const) {
    const targetShutter = state.gates[gid] ? 0 : 1;
    state.gateShutter[gid] += (targetShutter - state.gateShutter[gid]) * Math.min(1, dt * 10);
  }

  // Timers & resource regeneration
  state.crossbowCooldown = Math.max(0, state.crossbowCooldown - dt);
  state.beaconActiveSec = Math.max(0, state.beaconActiveSec - dt);
  state.beaconCooldownSec = Math.max(0, state.beaconCooldownSec - dt);
  state.bellCooldownSec = Math.max(0, state.bellCooldownSec - dt);
  state.screenShakeSec = Math.max(0, state.screenShakeSec - dt);

  if (state.beaconWaveActive) {
    state.beaconWaveRadius += 980 * dt;
    if (state.beaconWaveRadius > 1420) {
      state.beaconWaveActive = false;
      state.beaconWaveRadius = 0;
    }
  }

  if (state.arrows < state.maxArrows) {
    state.arrowRegenTimer += dt;
    if (state.arrowRegenTimer >= 3.2) {
      state.arrowRegenTimer -= 3.2;
      state.arrows += 1;
    }
  } else {
    state.arrowRegenTimer = 0;
  }

  // Oil economy: fortress base reserve + beam drain
  const { oilBurnPerSec } = getBeamMetrics(state);
  const baseTrickle = 1.45;
  state.oil = clamp(state.oil + (baseTrickle - oilBurnPerSec) * dt, 0, state.maxOil);

  // Bell acoustic wave animation
  if (state.bellWaveActive) {
    state.bellWaveRadius += 760 * dt;
    if (state.bellWaveRadius > 1180) {
      state.bellWaveActive = false;
      state.bellWaveRadius = 0;
    }
  }

  // Dynamic tides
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

  // Spawning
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

  // Update vessels
  for (const v of state.vessels) {
    if (!v.alive) continue;
    v.bobPhase += dt * 3.1;
    v.bellHoldSec = Math.max(0, v.bellHoldSec - dt);
    v.hitFlashSec = Math.max(0, v.hitFlashSec - dt);

    const inLight = isPointInBeam(state, v.x, v.y);
    v.litNow = inLight;
    if (inLight) {
      v.revealed = true;
      if (v.disguised) {
        v.scrutinySec += dt;
        if (v.scrutinySec >= 1.05) {
          unmaskDecoy(state, v);
        }
      }
    }

    const targetGateY = v.lane === 'north' ? WORLD.NORTH_GATE_Y : WORLD.SOUTH_GATE_Y;
    const gateOpen = state.gates[v.lane];
    const tideMul =
      state.stage.hasTides && state.tideLane === v.lane ? 1.32 : 1;
    const beaconFriendBoost =
      state.beaconActiveSec > 0 && isFriendlyKind(v.kind) ? 1.24 : 1;

    // Friendly holding safely outside closed gate when alarm bell active
    const shouldHoldForBell =
      isFriendlyKind(v.kind) && v.bellHoldSec > 0 && (!gateOpen || v.x < 395);

    let speed = v.baseSpeed * tideMul * beaconFriendBoost;
    if (isHostileKind(v.kind) && v.bellHoldSec > 0) {
      speed *= 0.42;
    }

    // Steer toward gate and avoid reefs if illuminated
    let steerY = (targetGateY - v.y) * 0.65;
    for (const reef of state.stage.reefs) {
      const dx = v.x - reef.x;
      const dy = v.y - reef.y;
      const dist = Math.hypot(dx, dy);
      const safeRadius = reef.radius + 54;
      if (dist < safeRadius && v.x > reef.x - 16) {
        if (isFriendlyKind(v.kind)) {
          if (v.litNow || state.beaconActiveSec > 0 || v.bellHoldSec > 0) {
            // Guided safely around reef!
            const pushDir = dy === 0 ? (v.lane === 'north' ? -1 : 1) : Math.sign(dy);
            steerY += pushDir * 140;
          } else if (dist < reef.radius + 13) {
            // Struck unlit reef in fog!
            v.alive = false;
            state.friendlyLost += 1;
            state.fortressHp = Math.max(0, state.fortressHp - 10);
            state.screenShakeSec = 0.22;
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
      // Blocked by closed watergate sluice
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
          state.screenShakeSec = 0.16;
          state.pendingAudio.push({ type: 'fortress_hit' });
          addBurstParticles(state, WORLD.WALL_X + 10, v.y, 8, 'vermilion');
          addCallout(state, WORLD.WALL_X + 46, v.y - 16, `敌舟撞闸 -${dmg}`, 'vermilion');
        } else {
          // Stranded merchant outside closed gate
          v.gateRamCooldown = 3.2;
          addCallout(state, WORLD.WALL_X + 54, v.y - 18, '归舟候闸，请开水门！', 'gilt');
        }
      }
    } else {
      v.stalledAtGate = false;
      v.vx = -speed;
      v.vy = clamp(steerY, -78, 78);
      v.x += v.vx * dt;
      v.y = clamp(v.y + v.vy * dt, 98, WORLD.HEIGHT - 98);
      // Smoothly bank heading angle along real sailing direction (0 = straight West/Left)
      const desiredHeading = clamp(Math.atan2(-v.vy, Math.max(18, -v.vx)), -0.45, 0.45);
      v.headingRad += (desiredHeading - v.headingRad) * Math.min(1, dt * 6.5);
      if (v.wake.length === 0 || Math.hypot(v.x - v.wake[v.wake.length - 1].x, v.y - v.wake[v.wake.length - 1].y) >= 14) {
        v.wake.push({ x: v.x + 22, y: v.y });
        if (v.wake.length > 10) v.wake.shift();
      }
    }

    // Entered open watergate into Yongchang inner canal!
    if (v.x <= WORLD.WALL_X - 8 && gateOpen) {
      v.alive = false;
      if (isFriendlyKind(v.kind)) {
        const oilGain = v.kind === 'merchant' ? 18 : 13;
        const pts = v.kind === 'merchant' ? 160 : 125;
        state.savedCount += 1;
        state.oil = Math.min(state.maxOil, state.oil + oilGain);
        state.score += pts;
        if (state.stage.endless) {
          state.fortressHp = Math.min(state.maxFortressHp, state.fortressHp + 3);
        }
        state.pendingAudio.push({ type: 'friendly_saved' });
        addBurstParticles(state, WORLD.WALL_X - 18, v.y, 12, 'pine');
        addCallout(state, WORLD.WALL_X + 42, v.y - 18, `归舟入港 +${oilGain}灯油`, 'pine');
      } else {
        const dmg = v.kind === 'barge' ? 30 : 22;
        state.fortressHp = Math.max(0, state.fortressHp - dmg);
        state.screenShakeSec = 0.34;
        state.pendingAudio.push({ type: 'fortress_hit' });
        addBurstParticles(state, WORLD.WALL_X - 10, v.y, 18, 'vermilion');
        addCallout(
          state,
          WORLD.WALL_X + 52,
          v.y - 18,
          v.disguised ? `疑兵混入水门！城防 -${dmg}` : `倭寇闯入内河！城防 -${dmg}`,
          'vermilion'
        );
      }
    }
  }

  state.vessels = state.vessels.filter((v) => v.alive);

  // Update crossbow bolts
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
      applyBoltImpact(state, tracked);
    } else if (b.progress >= 1 && !b.dealsDamage) {
      addBurstParticles(state, b.targetX, b.targetY, 5, 'gilt');
    }
  }
  state.bolts = state.bolts.filter((b) => b.progress < 1);
  state.vessels = state.vessels.filter((v) => v.alive);

  // Ambient beacon sparks while active
  if (state.beaconActiveSec > 0 && Math.floor(state.elapsedSec * 20) !== Math.floor((state.elapsedSec - dt) * 20)) {
    state.particles.push({
      x: WORLD.BEACON_NORTH.x + (((state.nextEntityId * 13) % 24) - 12),
      y: WORLD.BEACON_NORTH.y - 8,
      vx: -12 + ((state.nextEntityId * 7) % 24),
      vy: -42 - ((state.nextEntityId * 5) % 30),
      size: 2.5,
      life: 0.75,
      maxLife: 0.75,
      tone: state.nextEntityId % 2 === 0 ? 'vermilion' : 'gilt',
    });
    state.nextEntityId += 1;
  }

  // Update particles & callouts
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);

  for (const c of state.callouts) {
    c.y -= 18 * dt;
    c.ttl -= dt;
  }
  state.callouts = state.callouts.filter((c) => c.ttl > 0);

  updateGuideMessage(state);

  // Check defeat / victory
  if (state.fortressHp <= 0) {
    state.fortressHp = 0;
    state.phase = 'defeat';
    state.sealRank = '失';
    state.pendingAudio.push({ type: 'defeat' });
    return;
  }

  if (!state.stage.endless) {
    const allSpawned = state.nextSpawnIdx >= state.stage.spawns.length;
    const waveClearedEarly = allSpawned && state.vessels.length === 0 && state.elapsedSec > 10;
    if (state.remainingSec <= 0 || waveClearedEarly) {
      if (state.savedCount >= state.stage.minSaved) {
        state.phase = 'victory';
        state.score += Math.round(state.fortressHp * 6 + state.oil * 2);
        state.sealRank =
          state.fortressHp >= 85 && state.friendlyLost === 0
            ? '甲'
            : state.fortressHp >= 55
              ? '乙'
              : '丙';
        state.pendingAudio.push({ type: 'victory' });
      } else {
        state.phase = 'defeat';
        state.sealRank = '失';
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
