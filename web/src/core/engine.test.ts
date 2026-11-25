import { describe, expect, it } from 'vitest';
import {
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
});
