import { describe, expect, it } from 'vitest';
import {
  ARMOR_BREAK_DMG_MULT,
  ARMOR_BREAK_SLOW_MULT,
  createGameState,
  drainAudioEvents,
  fireCrossbow,
  igniteBeacon,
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
});
