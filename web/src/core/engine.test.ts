import { describe, expect, it } from 'vitest';
import {
  ARMOR_BREAK_DMG_MULT,
  ARMOR_BREAK_SLOW_MULT,
  CALLOUT_TTL_SEC,
  MAX_ACTIVE_CALLOUTS,
  createGameState,
  drainAudioEvents,
  fireCrossbow,
  getComboMultiplier,
  igniteBeacon,
  isFriendlyKind,
  isHostileKind,
  ringAlarmBell,
  setAimPoint,
  spawnVessel,
  stepGame,
  toggleBeamMode,
  toggleWatergate,
} from './engine';
import { CAMPAIGN_STAGES, ENDLESS_STAGE, getStageById } from './levels';
import { WORLD } from './types';

function stepSeconds(state: ReturnType<typeof createGameState>, seconds: number): void {
  const steps = Math.ceil(seconds / 0.05);
  for (let i = 0; i < steps; i++) {
    stepGame(state, 0.05);
  }
}

describe('《永昌烽灯》核心守望引擎', () => {
  it('完整内置 5 个剧情关卡与 1 个无尽守潮模式', () => {
    expect(CAMPAIGN_STAGES).toHaveLength(5);
    expect(getStageById(6).endless).toBe(true);
    for (const stage of CAMPAIGN_STAGES) {
      expect(stage.spawns.length).toBeGreaterThanOrEqual(9);
      expect(stage.briefingText.length).toBeGreaterThan(30);
      expect(stage.victoryInscription.length).toBeGreaterThan(15);
    }
  });

  it('灯束聚光/广照切换与灯油收支真实生效', () => {
    const state = createGameState(CAMPAIGN_STAGES[0]);
    state.phase = 'playing';
    state.oil = 50;

    // Narrow beam is oil-sustainable (trickle 1.45 > burn 1.15)
    stepSeconds(state, 4);
    expect(state.oil).toBeGreaterThan(50);

    // Wide beam burns oil faster than passive trickle
    toggleBeamMode(state, 'wide');
    const beforeWide = state.oil;
    stepSeconds(state, 4);
    expect(state.oil).toBeLessThan(beforeWide);
  });

  it('开闸迎归航商船补油，闭闸阻挡倭寇潜入内河', () => {
    const state = createGameState(CAMPAIGN_STAGES[0]);
    state.phase = 'playing';
    state.oil = 40;

    const merchant = spawnVessel(state, 'merchant', 'north');
    merchant.x = WORLD.WALL_X + 22;
    merchant.y = WORLD.NORTH_GATE_Y;

    stepSeconds(state, 1.2);
    expect(state.savedCount).toBe(1);
    expect(state.oil).toBeGreaterThan(55);

    // Close south gate and verify raider is stalled rather than full breach
    toggleWatergate(state, 'south');
    expect(state.gates.south).toBe(false);
    const raider = spawnVessel(state, 'raider', 'south');
    raider.x = WORLD.WALL_X + 35;
    raider.y = WORLD.SOUTH_GATE_Y;

    stepSeconds(state, 1.0);
    expect(raider.alive).toBe(true);
    expect(raider.stalledAtGate).toBe(true);
    expect(state.fortressHp).toBe(100);
  });

  it('先望后守：未照亮敌船无法盲射，照亮后连弩击沉倭船', () => {
    const state = createGameState(CAMPAIGN_STAGES[0]);
    state.phase = 'playing';
    const raider = spawnVessel(state, 'raider', 'south');
    raider.x = 680;
    raider.y = WORLD.SOUTH_GATE_Y;

    // Aim away (north) so raider is unlit
    setAimPoint(state, 700, WORLD.NORTH_GATE_Y - 120);
    stepSeconds(state, 0.5);
    expect(fireCrossbow(state)).toBe(false);

    // Aim onto south raider to illuminate & shoot
    setAimPoint(state, raider.x, raider.y);
    stepSeconds(state, 0.6);
    expect(raider.litNow).toBe(true);
    expect(fireCrossbow(state)).toBe(true);

    stepSeconds(state, 0.8);
    expect(state.defeatedCount).toBe(1);
    expect(state.vessels.filter((v) => v.id === raider.id)).toHaveLength(0);
  });

  it('第三关伪装疑兵可被铜镜持续凝照、警钟或罗山传烽识破', () => {
    const state = createGameState(CAMPAIGN_STAGES[2]);
    state.phase = 'playing';

    const decoy1 = spawnVessel(state, 'decoy', 'north');
    decoy1.x = 740;
    decoy1.y = WORLD.NORTH_GATE_Y;
    expect(decoy1.disguised).toBe(true);

    setAimPoint(state, decoy1.x, decoy1.y);
    stepSeconds(state, 1.5);
    expect(decoy1.disguised).toBe(false);
    expect(state.decoysUnmasked).toBe(1);

    const decoy2 = spawnVessel(state, 'decoy', 'south');
    decoy2.x = 720;
    decoy2.y = WORLD.SOUTH_GATE_Y;
    expect(ringAlarmBell(state)).toBe(true);
    expect(decoy2.disguised).toBe(false);

    const decoy3 = spawnVessel(state, 'decoy', 'south');
    decoy3.x = 980;
    decoy3.y = WORLD.SOUTH_GATE_Y;
    expect(igniteBeacon(state)).toBe(true);
    expect(decoy3.disguised).toBe(false);
    expect(state.beaconActiveSec).toBeGreaterThan(5);
  });

  it('第四关铁甲撞舟需连发两轮连弩击沉，且大潮航道加速生效', () => {
    const state = createGameState(CAMPAIGN_STAGES[3]);
    state.phase = 'playing';

    const barge = spawnVessel(state, 'barge', 'north');
    barge.x = 720;
    barge.y = WORLD.NORTH_GATE_Y;
    setAimPoint(state, barge.x, barge.y);
    stepSeconds(state, 0.5);

    expect(fireCrossbow(state)).toBe(true);
    stepSeconds(state, 0.7);
    expect(barge.alive).toBe(true);
    expect(barge.hp).toBe(1);

    // Wait cooldown then finish off barge
    stepSeconds(state, 0.6);
    expect(fireCrossbow(state)).toBe(true);
    stepSeconds(state, 0.7);
    expect(barge.alive).toBe(false);
    expect(state.defeatedCount).toBe(1);
  });

  it('达成归航指标守至破晓判定通关甲等，城防归零判定失守', () => {
    const state = createGameState(CAMPAIGN_STAGES[0]);
    state.phase = 'playing';
    state.savedCount = CAMPAIGN_STAGES[0].minSaved;
    state.nextSpawnIdx = CAMPAIGN_STAGES[0].spawns.length;
    state.elapsedSec = CAMPAIGN_STAGES[0].durationSec - 0.1;

    stepSeconds(state, 0.3);
    expect(state.phase).toBe('victory');
    expect(state.sealRank).toBe('甲');
    expect(drainAudioEvents(state).some((e) => e.type === 'victory')).toBe(true);

    const endless = createGameState(ENDLESS_STAGE);
    endless.phase = 'playing';
    endless.fortressHp = 10;
    const barge = spawnVessel(endless, 'barge', 'north');
    barge.x = WORLD.WALL_X;
    barge.y = WORLD.NORTH_GATE_Y;
    stepSeconds(endless, 0.5);
    expect(endless.phase).toBe('defeat');
    expect(endless.fortressHp).toBe(0);
  });

  // =========================================================================
  // V4-iter1 硬核机制专项测试
  // =========================================================================
  it('V4 雾影艨艟：暗雾隐身免疫弩锁，光锥显形并施加明灯破甲（+35%暴伤 & -15%减速）且击沉回油', () => {
    const state = createGameState(CAMPAIGN_STAGES[1]);
    state.phase = 'playing';
    state.oil = 50;

    const stealth = spawnVessel(state, 'stealth', 'south');
    stealth.x = 760;
    stealth.y = WORLD.SOUTH_GATE_Y;
    expect(stealth.stealthed).toBe(true);

    // Aim away: stealth remains cloaked and untargetable
    setAimPoint(state, 700, WORLD.NORTH_GATE_Y - 120);
    stepSeconds(state, 0.4);
    expect(stealth.stealthed).toBe(true);
    expect(fireCrossbow(state)).toBe(false);

    // Measure unlit horizontal speed vs armor-broken (-15%) speed
    const unlitVx = Math.abs(stealth.vx);
    expect(unlitVx).toBeCloseTo(stealth.baseSpeed, 1);

    // Sweep copper mirror beam onto stealth vessel -> reveals + applies 明灯破甲
    setAimPoint(state, stealth.x, stealth.y);
    stepSeconds(state, 0.55);
    expect(stealth.stealthed).toBe(false);
    expect(stealth.armorBreakSec).toBeGreaterThan(0);
    expect(Math.abs(stealth.vx)).toBeCloseTo(stealth.baseSpeed * ARMOR_BREAK_SLOW_MULT, 1);

    // Move beam away > 1.2s -> stealth re-cloaks in fog!
    setAimPoint(state, 700, WORLD.NORTH_GATE_Y - 120);
    stepSeconds(state, 1.5);
    expect(stealth.stealthed).toBe(true);

    // Illuminate again and fire: +35% crit damage (1.35) one-shots 1.35 HP stealth + recovers oil!
    setAimPoint(state, stealth.x, stealth.y);
    stepSeconds(state, 0.55);
    const oilBeforeKill = state.oil;
    expect(fireCrossbow(state)).toBe(true);
    stepSeconds(state, 0.7);
    expect(stealth.alive).toBe(false);
    expect(state.lastHitCrit).toBe(true);
    expect(state.lastHitDamage).toBe(ARMOR_BREAK_DMG_MULT);
    expect(state.oil).toBeGreaterThan(oilBeforeKill + 4);
  });

  it('V4 连城烽火：先后点燃罗山与宁村烽墩触发金色光弧，大幅提升连弩射速与铁链断闸冷却恢复', () => {
    const state = createGameState(CAMPAIGN_STAGES[2]);
    state.phase = 'playing';
    state.oil = 80;

    // Trigger chain-lock cooldown on north gate first
    toggleWatergate(state, 'north');
    expect(state.gateChainCd.north).toBeGreaterThan(4);

    // Ignite Ro-Shan (north), then Ningcun (south) -> activates Linked Beacon Arc!
    expect(igniteBeacon(state, 'north')).toBe(true);
    expect(state.northBeaconSec).toBeGreaterThan(5);
    expect(state.beaconLinkSec).toBe(0);

    expect(igniteBeacon(state, 'south')).toBe(true);
    expect(state.beaconLinkSec).toBeGreaterThan(6);
    expect(drainAudioEvents(state).some((e) => e.type === 'beacon_link')).toBe(true);

    // Verify faster crossbow fire cooldown (0.62s vs 1.05s) & accelerated gate chain cooldown recovery
    const raider = spawnVessel(state, 'raider', 'south');
    raider.x = 700;
    raider.y = WORLD.SOUTH_GATE_Y;
    stepSeconds(state, 0.1);
    expect(fireCrossbow(state)).toBe(true);
    expect(state.crossbowCooldown).toBeLessThan(0.7);

    const cdBefore = state.gateChainCd.north;
    stepSeconds(state, 1.0);
    // Recovers at 2.2x speed while beaconLinkSec > 0
    expect(cdBefore - state.gateChainCd.north).toBeGreaterThan(1.9);
  });

  it('V4 焚城火船与潮汐铁链断闸：闭闸铁链无伤截灭火船，开闸闯城则造成重创', () => {
    const state = createGameState(CAMPAIGN_STAGES[3]);
    state.phase = 'playing';
    state.oil = 60;

    // Timed Iron-Chain Sluice Lock on south gate
    toggleWatergate(state, 'south');
    expect(state.gateChainLockSec.south).toBeGreaterThan(3);

    const fire1 = spawnVessel(state, 'fireship', 'south');
    fire1.x = WORLD.WALL_X + 34;
    fire1.y = WORLD.SOUTH_GATE_Y;

    stepSeconds(state, 0.5);
    expect(fire1.alive).toBe(false);
    expect(state.fortressHp).toBe(100);
    expect(state.chainBlocksCount).toBe(1);
    expect(state.callouts.some((c) => c.text.includes('断闸'))).toBe(true);

    // Open north gate: unstopped fireship slams fortress for heavy -28 damage
    const fire2 = spawnVessel(state, 'fireship', 'north');
    fire2.x = WORLD.WALL_X + 10;
    fire2.y = WORLD.NORTH_GATE_Y;
    stepSeconds(state, 0.6);
    expect(fire2.alive).toBe(false);
    expect(state.fortressHp).toBe(72);
  });

  it('V4 第五关旗舰 Boss《黑漆楼船总帅》：双阶段护甲、炮击蓄力打断、击沉刻章与终局通关', () => {
    const state = createGameState(CAMPAIGN_STAGES[4]);
    state.phase = 'playing';
    state.nextSpawnIdx = CAMPAIGN_STAGES[4].spawns.length;
    state.savedCount = CAMPAIGN_STAGES[4].minSaved;

    const boss = spawnVessel(state, 'boss', 'north');
    boss.x = 840;
    boss.y = WORLD.TOWER_Y;
    expect(boss.bossPhase).toBe(1);
    expect(boss.bossArmorHp).toBeGreaterThan(3.5);
    expect(state.bossSpawned).toBe(true);

    // Trigger cannon charge telegraph and interrupt it with illuminated crossbow salvo!
    boss.bossAttackCd = 0.05;
    setAimPoint(state, boss.x, boss.y);
    stepSeconds(state, 0.4);
    expect(boss.bossChargeSec).toBeGreaterThan(0);

    expect(fireCrossbow(state)).toBe(true);
    stepSeconds(state, 0.6);
    expect(state.bossInterruptCount).toBeGreaterThanOrEqual(1);
    expect(boss.bossChargeSec).toBe(0);
    expect(boss.bossStunSec).toBeGreaterThan(1.0);
    expect(state.callouts.some((c) => c.text.includes('截断蓄力'))).toBe(true);

    // Link beacons for rapid fire and shatter Phase 1 armor -> Phase 2 -> sink Boss!
    state.oil = 100;
    igniteBeacon(state, 'north');
    igniteBeacon(state, 'south');
    let shots = 0;
    while (boss.alive && shots < 14) {
      state.arrows = state.maxArrows;
      state.crossbowCooldown = 0;
      setAimPoint(state, boss.x, boss.y);
      fireCrossbow(state);
      stepSeconds(state, 0.55);
      shots += 1;
    }

    expect(boss.alive).toBe(false);
    expect(boss.bossPhase).toBe(2);
    expect(state.bossDefeated).toBe(true);
    expect(state.triumphStampSec).toBeGreaterThan(0);
    expect(state.comboMultiplier).toBeGreaterThan(1);

    // Advance past dawn -> Stage 5 victory with 3-star rating!
    state.elapsedSec = CAMPAIGN_STAGES[4].durationSec;
    stepSeconds(state, 0.3);
    expect(state.phase).toBe('victory');
    expect(state.stars).toBe(3);
    expect(state.sealRank).toBe('甲');
  });

  it('V4 全部 5 关配置含差异化舰种与独立星级/连击倍率结算', () => {
    expect(CAMPAIGN_STAGES[1].spawns.some((s) => s.kind === 'stealth')).toBe(true);
    expect(CAMPAIGN_STAGES[3].spawns.some((s) => s.kind === 'fireship')).toBe(true);
    expect(CAMPAIGN_STAGES[4].spawns.some((s) => s.kind === 'boss')).toBe(true);

    // 2-star victory when fortress HP is between 55 and 84
    const s2 = createGameState(CAMPAIGN_STAGES[1]);
    s2.phase = 'playing';
    s2.fortressHp = 70;
    s2.savedCount = CAMPAIGN_STAGES[1].minSaved;
    s2.nextSpawnIdx = CAMPAIGN_STAGES[1].spawns.length;
    s2.elapsedSec = CAMPAIGN_STAGES[1].durationSec - 0.1;
    stepSeconds(s2, 0.3);
    expect(s2.phase).toBe('victory');
    expect(s2.stars).toBe(2);
    expect(s2.sealRank).toBe('乙');
  });

  it('V4 边界与异常：Boss 未打断重炮扣血清连击、存活时锁定胜负、灯油不足拒燃、清波未达归航立即判负', () => {
    // 1) Uninterrupted Boss cannon salvo deals -22 HP & resets combo; Stage 5 cannot win while Boss lives
    const s5 = createGameState(CAMPAIGN_STAGES[4]);
    s5.phase = 'playing';
    s5.savedCount = CAMPAIGN_STAGES[4].minSaved;
    s5.nextSpawnIdx = CAMPAIGN_STAGES[4].spawns.length;
    s5.elapsedSec = CAMPAIGN_STAGES[4].durationSec + 1;
    s5.comboCount = 6;
    s5.comboMultiplier = 1.75;
    s5.comboTimerSec = 8;

    const boss = spawnVessel(s5, 'boss', 'north');
    boss.x = 840;
    boss.y = WORLD.TOWER_Y;
    boss.bossChargeDuration = 1.0;
    boss.bossChargeSec = 0.85;
    stepSeconds(s5, 0.35);
    expect(s5.fortressHp).toBe(78);
    expect(s5.comboCount).toBe(0);
    expect(s5.comboMultiplier).toBe(1);
    expect(s5.phase).toBe('playing'); // Locked in sudden-death while Boss still lives!

    // 2) Insufficient oil rejects fresh ignite & second linked ignite cleanly without negative oil
    s5.oil = 10;
    expect(igniteBeacon(s5, 'north')).toBe(false);
    expect(s5.oil).toBe(10);
    s5.oil = 22;
    expect(igniteBeacon(s5, 'north')).toBe(true);
    expect(s5.oil).toBe(4);
    expect(igniteBeacon(s5, 'south')).toBe(false); // Needs 14 oil to link
    expect(s5.oil).toBe(4);
    expect(s5.beaconLinkSec).toBe(0);

    // 3) Passive closed watergate (chain lock expired) reduces fireship hit from -28 to -8
    const s4 = createGameState(CAMPAIGN_STAGES[3]);
    s4.phase = 'playing';
    toggleWatergate(s4, 'south');
    s4.gateChainLockSec.south = 0; // Chain slam window expired
    const fire = spawnVessel(s4, 'fireship', 'south');
    fire.x = WORLD.WALL_X + 24;
    fire.y = WORLD.SOUTH_GATE_Y;
    stepSeconds(s4, 0.3);
    expect(fire.alive).toBe(false);
    expect(s4.fortressHp).toBe(92);

    // 4) All waves cleared with insufficient savedCount immediately resolves defeat (no empty-sea soft-lock)
    const s1 = createGameState(CAMPAIGN_STAGES[0]);
    s1.phase = 'playing';
    s1.elapsedSec = 25;
    s1.savedCount = 1;
    s1.nextSpawnIdx = CAMPAIGN_STAGES[0].spawns.length;
    stepSeconds(s1, 0.15);
    expect(s1.phase).toBe('defeat');
    expect(s1.stars).toBe(0);
  });

  // =========================================================================
  // V5-iter2 冠军迭代回归与全自动 5 关机器人通关验证
  // =========================================================================
  it('V5 击沉计数严格一致性（含 Boss/火船断闸/各类倭舰）+ 2 槽无叠压飘字队列 + Boss 破甲碎裂演出', () => {
    const state = createGameState(CAMPAIGN_STAGES[4]);
    state.phase = 'playing';
    state.oil = 100;

    // Rapid-fire multiple announcements -> queue must NEVER exceed MAX_ACTIVE_CALLOUTS (2) and slots must be distinct
    toggleWatergate(state, 'south');
    igniteBeacon(state, 'north');
    igniteBeacon(state, 'south');
    ringAlarmBell(state);
    expect(state.callouts.length).toBeLessThanOrEqual(MAX_ACTIVE_CALLOUTS);
    if (state.callouts.length === 2) {
      expect(state.callouts[0].slot).not.toBe(state.callouts[1].slot);
      expect(state.callouts[0].y).not.toBe(state.callouts[1].y);
    }
    for (const c of state.callouts) {
      expect(c.maxTtl).toBeLessThanOrEqual(CALLOUT_TTL_SEC);
    }

    // 1) Fireship intercepted by Iron-Chain Lock counts cleanly (+1)
    const f1 = spawnVessel(state, 'fireship', 'south');
    f1.x = WORLD.WALL_X + 30;
    f1.y = WORLD.SOUTH_GATE_Y;
    stepSeconds(state, 0.4);
    expect(state.defeatedCount).toBe(1);
    expect(state.sunkCount).toBe(1);

    // 2) Raider & Stealth killed by bolts count cleanly (+2 -> total 3)
    const r1 = spawnVessel(state, 'raider', 'north');
    r1.x = 680;
    r1.y = WORLD.NORTH_GATE_Y;
    setAimPoint(state, r1.x, r1.y);
    stepSeconds(state, 0.2);
    expect(fireCrossbow(state)).toBe(true);
    stepSeconds(state, 0.65);

    const st1 = spawnVessel(state, 'stealth', 'north');
    st1.x = 700;
    st1.y = WORLD.NORTH_GATE_Y;
    setAimPoint(state, st1.x, st1.y);
    stepSeconds(state, 0.25);
    state.crossbowCooldown = 0;
    expect(fireCrossbow(state)).toBe(true);
    stepSeconds(state, 0.65);
    expect(state.defeatedCount).toBe(3);
    expect(state.sunkCount).toBe(3);

    // 3) Boss Phase 1 -> Phase 2 triggers armorShards & phaseShockwaves, then Boss kill counts cleanly (+1 -> total 4)
    const boss = spawnVessel(state, 'boss', 'north');
    boss.x = 820;
    boss.y = WORLD.TOWER_Y;
    let sawShards = false;
    let shots = 0;
    while (boss.alive && shots < 14) {
      state.arrows = state.maxArrows;
      state.crossbowCooldown = 0;
      setAimPoint(state, boss.x, boss.y);
      stepSeconds(state, 0.15);
      fireCrossbow(state);
      stepSeconds(state, 0.45);
      if (state.armorShards.length > 0 && state.phaseShockwaves.length > 0) {
        sawShards = true;
      }
      shots += 1;
    }
    expect(sawShards).toBe(true);
    expect(boss.alive).toBe(false);
    expect(state.bossDefeated).toBe(true);
    expect(state.defeatedCount).toBe(4);
    expect(state.sunkCount).toBe(4);
  });

  it('V5 全自动确定性机器人真实通关全部 5 个关卡（含亲手击沉第 5 关 Boss）与无尽模式稳定性', () => {
    const assertNoNaN = (st: ReturnType<typeof createGameState>): void => {
      expect(Number.isFinite(st.fortressHp)).toBe(true);
      expect(Number.isFinite(st.oil)).toBe(true);
      expect(Number.isFinite(st.score)).toBe(true);
      expect(Number.isFinite(st.beamAngle)).toBe(true);
      for (const v of st.vessels) {
        expect(Number.isFinite(v.x)).toBe(true);
        expect(Number.isFinite(v.y)).toBe(true);
        expect(Number.isFinite(v.hp)).toBe(true);
      }
    };

    // Real zero-cheat AI Player Bot using ONLY public player control functions
    const runBotTick = (st: ReturnType<typeof createGameState>): void => {
      // 1) Watergate control: open for approaching friendlies, close for close hostiles
      for (const lane of ['north', 'south'] as const) {
        const laneHostileNear = st.vessels.some(
          (v) => v.alive && isHostileKind(v.kind) && v.kind !== 'boss' && v.lane === lane && v.x < 430
        );
        const laneFriendlyNear = st.vessels.some(
          (v) => v.alive && isFriendlyKind(v.kind) && v.lane === lane && v.x < 460
        );
        const wantOpen = !laneHostileNear && (laneFriendlyNear || true);
        if (st.gates[lane] !== wantOpen) {
          toggleWatergate(st, lane);
        }
        // If both hostile and friendly are close on same lane, ring bell to pause friendly safely!
        if (laneHostileNear && laneFriendlyNear && st.bellCooldownSec <= 0) {
          ringAlarmBell(st);
        }
      }

      // 2) Target prioritization for copper-mirror aiming:
      //    a) Charging Boss -> b) Friendly near reef -> c) Unmasked/cloaked closest hostile -> d) Decoy -> e) Boss
      const chargingBoss = st.vessels.find(
        (v) => v.alive && v.kind === 'boss' && (v.bossChargeSec ?? 0) > 0
      );
      const reefEndangeredFriendlies = st.vessels
        .filter(
          (v) =>
            v.alive &&
            isFriendlyKind(v.kind) &&
            st.stage.reefs.some(
              (r) => Math.hypot(v.x - r.x, v.y - r.y) < r.radius + 115 && v.x > r.x - 10
            )
        )
        .sort((a, b) => {
          const da = Math.min(...st.stage.reefs.map((r) => Math.hypot(a.x - r.x, a.y - r.y) - r.radius));
          const db = Math.min(...st.stage.reefs.map((r) => Math.hypot(b.x - r.x, b.y - r.y) - r.radius));
          return da - db;
        });
      const reefEndangeredFriendly = reefEndangeredFriendlies[0];
      // When two friendlies approach opposite-lane reefs simultaneously, ignite beacon or widen beam!
      if (reefEndangeredFriendlies.length >= 2 && st.beaconActiveSec <= 0) {
        if (st.oil >= 22 && st.beaconCooldownSec <= 0) {
          igniteBeacon(st, 'north');
        } else if (st.beamMode !== 'wide' && st.oil > 25) {
          toggleBeamMode(st, 'wide');
        }
      }
      const urgentHostiles = st.vessels
        .filter((v) => v.alive && isHostileKind(v.kind) && v.kind !== 'boss' && !v.disguised)
        .sort((a, b) => {
          const aScore = a.x - (a.kind === 'fireship' ? 280 : a.kind === 'stealth' ? 120 : 0);
          const bScore = b.x - (b.kind === 'fireship' ? 280 : b.kind === 'stealth' ? 120 : 0);
          return aScore - bScore;
        });
      const decoys = st.vessels
        .filter((v) => v.alive && v.disguised)
        .sort((a, b) => a.x - b.x);
      const anyBoss = st.vessels.find((v) => v.alive && v.kind === 'boss');

      const focus =
        chargingBoss ?? reefEndangeredFriendly ?? urgentHostiles[0] ?? decoys[0] ?? anyBoss;
      if (focus) {
        setAimPoint(st, focus.x, focus.y);
      }

      // 3) Smart oil & beam-mode discipline: narrow saves oil, wide briefly only if oil abundant & crowded
      const wantWide = st.oil > 72 && st.vessels.length >= 4 && !anyBoss;
      if (wantWide && st.beamMode !== 'wide') toggleBeamMode(st, 'wide');
      if (!wantWide && st.beamMode !== 'narrow') toggleBeamMode(st, 'narrow');

      // 4) Ring bell when decoys are within 780px
      if (decoys.length > 0 && decoys[0].x < 880 && st.bellCooldownSec <= 0) {
        ringAlarmBell(st);
      }

      // 5) Linked Beacons synergy when Boss is active or multiple hostiles threaten & oil is healthy
      if (anyBoss && st.oil >= 40 && st.beaconLinkSec <= 0) {
        if (st.northBeaconSec <= 0 && st.beaconCooldownSec <= 0) {
          igniteBeacon(st, 'north');
        } else if (st.northBeaconSec > 0 && st.southBeaconSec <= 0 && st.oil >= 24) {
          igniteBeacon(st, 'south');
        }
      }

      // 6) Fire crossbow whenever an exposed hostile (or Boss) is illuminated and armor-broken!
      const shootable = st.vessels.some(
        (v) => v.alive && isHostileKind(v.kind) && !v.disguised && !v.stealthed && v.litNow && v.revealed
      );
      if (shootable && st.crossbowCooldown <= 0 && st.arrows > 0) {
        fireCrossbow(st);
      }
    };

    for (const stage of CAMPAIGN_STAGES) {
      const st = createGameState(stage);
      st.phase = 'playing';
      const maxSteps = Math.ceil((stage.durationSec + 60) / 0.05);
      for (let i = 0; i < maxSteps && st.phase === 'playing'; i++) {
        runBotTick(st);
        stepGame(st, 0.05);
        expect(st.callouts.length).toBeLessThanOrEqual(MAX_ACTIVE_CALLOUTS);
        if (i % 40 === 0) assertNoNaN(st);
      }

      assertNoNaN(st);
      expect(st.phase).toBe('victory');
      expect(st.savedCount).toBeGreaterThanOrEqual(stage.minSaved);
      expect(st.sunkCount).toBeGreaterThan(0);
      expect(st.sunkCount).toBe(st.defeatedCount);
      expect(st.stars).toBe(3);

      if (stage.id === 5) {
        expect(st.bossSpawned).toBe(true);
        expect(st.bossDefeated).toBe(true);
        expect(st.sunkCount).toBeGreaterThanOrEqual(4);
      }
    }

    // Also verify Endless Mode runs stably through waves 1-6+ with zero crashes / NaN
    const endless = createGameState(ENDLESS_STAGE);
    endless.phase = 'playing';
    for (let i = 0; i < 900 && endless.phase === 'playing'; i++) {
      runBotTick(endless);
      stepGame(endless, 0.05);
      expect(endless.callouts.length).toBeLessThanOrEqual(MAX_ACTIVE_CALLOUTS);
    }
    assertNoNaN(endless);
    expect(endless.endlessWaveIndex).toBeGreaterThanOrEqual(6);
    expect(endless.sunkCount).toBe(endless.defeatedCount);
  });

  it('V5 边界与异常：防双弩重复计杀、敌舰闯城不误计、Boss 关零击沉拒判胜、飘字去重与过期、非有限输入兜底', () => {
    const s = createGameState(CAMPAIGN_STAGES[3]);
    s.phase = 'playing';
    s.oil = 100;

    // 1) Non-finite / negative dt and NaN aim coordinates never poison state
    const prevElapsed = s.elapsedSec;
    const prevAngle = s.targetBeamAngle;
    stepGame(s, Number.NaN);
    stepGame(s, -0.5);
    setAimPoint(s, Number.NaN, Number.POSITIVE_INFINITY);
    expect(s.elapsedSec).toBe(prevElapsed);
    expect(s.targetBeamAngle).toBe(prevAngle);
    expect(Number.isFinite(s.beamAngle)).toBe(true);

    // 2) Duplicate lethal bolts arriving on the same raider increment sunkCount strictly ONCE
    const r = spawnVessel(s, 'raider', 'north');
    r.x = 640;
    r.y = WORLD.NORTH_GATE_Y;
    setAimPoint(s, r.x, r.y);
    stepSeconds(s, 0.2);
    expect(fireCrossbow(s)).toBe(true);
    s.crossbowCooldown = 0;
    expect(fireCrossbow(s)).toBe(true); // 2 simultaneous salvos targeting the same 1-HP raider
    stepSeconds(s, 0.7);
    expect(r.alive).toBe(false);
    expect(s.sunkCount).toBe(1);
    expect(s.defeatedCount).toBe(1);

    // 3) Hostile breaching an OPEN watergate damages fortress but MUST NOT increment sunkCount
    const breach = spawnVessel(s, 'raider', 'north');
    breach.x = WORLD.WALL_X;
    breach.y = WORLD.NORTH_GATE_Y;
    stepSeconds(s, 0.35);
    expect(breach.alive).toBe(false);
    expect(s.sunkCount).toBe(1);
    expect(s.fortressHp).toBe(78);

    // 4) Callout deduplication refreshes in place without doubling, and fades cleanly after CALLOUT_TTL_SEC
    s.callouts = [];
    toggleBeamMode(s, 'wide');
    toggleBeamMode(s, 'wide');
    expect(s.callouts.length).toBe(1);
    expect(s.callouts[0].y).toBe(WORLD.CALLOUT_SLOT_Y[0]);
    stepSeconds(s, CALLOUT_TTL_SEC + 0.15);
    expect(s.callouts.length).toBe(0);

    // 5) Stage 5 Boss-victory invariant: corrupted state with bossDefeated=true yet sunkCount=0 MUST NOT win
    const s5 = createGameState(CAMPAIGN_STAGES[4]);
    s5.phase = 'playing';
    s5.savedCount = CAMPAIGN_STAGES[4].minSaved;
    s5.nextSpawnIdx = CAMPAIGN_STAGES[4].spawns.length;
    s5.elapsedSec = CAMPAIGN_STAGES[4].durationSec;
    s5.bossDefeated = true;
    s5.sunkCount = 0;
    s5.defeatedCount = 0;
    stepSeconds(s5, 0.15);
    expect(s5.phase).toBe('defeat');
    expect(s5.stars).toBe(0);
  });

  it('V6.2 峰值连击倍率在连击衰减清零后保持锁定且上限为 3.0x', () => {
    expect(getComboMultiplier(0)).toBe(1);
    expect(getComboMultiplier(2)).toBe(1.25);
    expect(getComboMultiplier(16)).toBe(3.0);
    expect(getComboMultiplier(30)).toBe(3.0);

    const state = createGameState(CAMPAIGN_STAGES[0]);
    state.phase = 'playing';
    state.oil = 100;
    // Sink 2 raiders consecutively to earn combo >= 2 (1.25x+)
    for (let i = 0; i < 2; i++) {
      const r = spawnVessel(state, 'raider', 'north');
      r.x = 640 + i * 20;
      r.y = WORLD.NORTH_GATE_Y;
      setAimPoint(state, r.x, r.y);
      stepSeconds(state, 0.2);
      state.crossbowCooldown = 0;
      expect(fireCrossbow(state)).toBe(true);
      stepSeconds(state, 0.65);
    }
    expect(state.maxCombo).toBeGreaterThanOrEqual(2);
    expect(state.maxComboMultiplier).toBeGreaterThanOrEqual(1.25);

    // Let combo timer expire completely -> active combo resets to 1.00x while peak remains >= 1.25x
    stepSeconds(state, 9.5);
    expect(state.comboCount).toBe(0);
    expect(state.comboMultiplier).toBe(1);
    expect(state.maxComboMultiplier).toBeGreaterThanOrEqual(1.25);
  });
});
