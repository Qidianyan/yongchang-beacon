import { getBeamMetrics, isFriendlyKind } from '../core/engine';
import { WORLD, type GameState, type Vessel } from '../core/types';

// 明代黑大漆 × 朱砂木刻版画 × 泥金海防长卷（严禁蓝/深青/青/紫！）
const PALETTE = {
  lacquer: '#100D0C',
  lacquerMid: '#1C1613',
  vermilion: '#D63218',
  vermilionGlow: '#F2643A',
  vermilionDeep: '#8F1E0C',
  gilt: '#E5B85B',
  giltBright: '#F6DC93',
  malachite: '#2A6041',
  malachiteGlow: '#6BC28B',
  ivory: '#F2EAD9',
  ash: '#9E907C',
} as const;

interface SpriteAssets {
  mapBg: HTMLImageElement;
  merchant: HTMLImageElement;
  raider: HTMLImageElement;
  beacon: HTMLImageElement;
}

function loadImg(src: string): HTMLImageElement {
  const img = new Image();
  img.decoding = 'async';
  img.src = src;
  return img;
}

function isImgReady(img: HTMLImageElement): boolean {
  return img.complete && img.naturalWidth > 0;
}

export class InkRenderer {
  private readonly fallbackSeaCanvas: HTMLCanvasElement;
  private readonly fogCanvas: HTMLCanvasElement;
  private readonly fogCtx: CanvasRenderingContext2D;
  private readonly sprites: SpriteAssets;
  private readonly rainSeeds: Array<{ x: number; y: number; len: number; speed: number }> = [];
  private readonly mistMotes: Array<{ r: number; a: number; speed: number; size: number }> = [];

  constructor() {
    this.sprites = {
      mapBg: loadImg('./art/fortress_map_bg.png'),
      merchant: loadImg('./art/merchant_junk.png'),
      raider: loadImg('./art/raider_skiff.png'),
      beacon: loadImg('./art/beacon_tower.png'),
    };

    this.fallbackSeaCanvas = document.createElement('canvas');
    this.fallbackSeaCanvas.width = WORLD.WIDTH;
    this.fallbackSeaCanvas.height = WORLD.HEIGHT;
    this.buildFallbackLacquerSea();

    this.fogCanvas = document.createElement('canvas');
    this.fogCanvas.width = WORLD.WIDTH;
    this.fogCanvas.height = WORLD.HEIGHT;
    const fCtx = this.fogCanvas.getContext('2d');
    if (!fCtx) {
      throw new Error('Failed to initialize offscreen fog canvas context');
    }
    this.fogCtx = fCtx;

    for (let i = 0; i < 110; i++) {
      this.rainSeeds.push({
        x: (i * 97) % WORLD.WIDTH,
        y: (i * 53) % WORLD.HEIGHT,
        len: 18 + (i % 4) * 8,
        speed: 480 + (i % 5) * 70,
      });
    }
    for (let i = 0; i < 36; i++) {
      this.mistMotes.push({
        r: 90 + ((i * 83) % 760),
        a: (((i * 37) % 100) / 100 - 0.5) * 0.72,
        speed: 0.4 + (i % 5) * 0.16,
        size: 1.4 + (i % 3) * 0.9,
      });
    }
  }

  public areAssetsReady(): boolean {
    return (
      isImgReady(this.sprites.mapBg) &&
      isImgReady(this.sprites.merchant) &&
      isImgReady(this.sprites.raider) &&
      isImgReady(this.sprites.beacon)
    );
  }

  private buildFallbackLacquerSea(): void {
    const ctx = this.fallbackSeaCanvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, WORLD.WIDTH, WORLD.HEIGHT);
    grad.addColorStop(0, '#1B1512');
    grad.addColorStop(0.5, '#120E0D');
    grad.addColorStop(1, '#0C0908');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WORLD.WIDTH, WORLD.HEIGHT);

    ctx.strokeStyle = 'rgba(229, 184, 91, 0.06)';
    ctx.lineWidth = 1.1;
    for (let y = 30; y < WORLD.HEIGHT; y += 30) {
      for (let x = WORLD.WALL_X; x < WORLD.WIDTH + 30; x += 56) {
        const off = ((y / 30) % 2) * 28;
        ctx.beginPath();
        ctx.arc(x + off, y, 20, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D, state: GameState, clockSec: number): void {
    ctx.save();

    if (state.screenShakeSec > 0) {
      const amp = Math.min(9.5, state.screenShakeSec * 28);
      ctx.translate(Math.sin(clockSec * 64) * amp, Math.cos(clockSec * 51) * amp * 0.72);
    }

    // Layer 0: Hand-painted Ming Black Lacquer Fortress & Maritime Map Texture
    if (isImgReady(this.sprites.mapBg)) {
      ctx.drawImage(this.sprites.mapBg, 0, 0, WORLD.WIDTH, WORLD.HEIGHT);
      const seaTint = ctx.createLinearGradient(WORLD.WALL_X - 10, 0, WORLD.WIDTH, 0);
      seaTint.addColorStop(0, 'rgba(16, 13, 12, 0.22)');
      seaTint.addColorStop(0.25, 'rgba(16, 13, 12, 0.34)');
      seaTint.addColorStop(1, 'rgba(12, 9, 8, 0.48)');
      ctx.fillStyle = seaTint;
      ctx.fillRect(WORLD.WALL_X - 10, 0, WORLD.WIDTH - WORLD.WALL_X + 10, WORLD.HEIGHT);
    } else {
      ctx.drawImage(this.fallbackSeaCanvas, 0, 0);
    }

    // Layer 1: Dynamic water shimmer, tide currents & churning reef surf
    this.drawDynamicWater(ctx, state, clockSec);
    this.drawReefs(ctx, state, clockSec);

    // Layer 2: Copper-mirror water illumination wash beneath ships
    this.drawBeamBaseWash(ctx, state, clockSec);

    // Layer 3: Vessels (real hand-painted RGBA sprites + curved wake ribbons)
    for (const v of state.vessels) {
      if (v.alive) {
        this.drawVessel(ctx, v, state, clockSec);
      }
    }

    // Layer 4: Dynamic ink sea fog with soft destination-out copper-mirror light carving
    this.drawVolumetricFog(ctx, state, clockSec);

    // Layer 5: Additive volumetric gilt-gold light beam + floating illuminated mist motes
    this.drawVolumetricBeamHighlights(ctx, state, clockSec);

    // Layer 6: Re-draw bright vessel tactical telemetry & lanterns cleanly above fog
    for (const v of state.vessels) {
      if (v.alive && (v.litNow || state.beaconActiveSec > 0)) {
        this.drawVesselTacticalOverlay(ctx, v, clockSec);
      }
    }

    // Layer 7: Interactive Fortress Watergate Sluices + Real Hand-Painted Beacon Towers
    this.drawFortressInteractiveStructures(ctx, state, clockSec);

    // Layer 8: Shockwaves (Bell & Beacon Fire), Flaming 3-Bolt Salvos, Particles & Storm Rain
    this.drawShockwaves(ctx, state);
    this.drawCrossbowBolts(ctx, state);
    this.drawParticles(ctx, state);
    if (state.stage.hasStorm) {
      this.drawStormRain(ctx, clockSec);
    }

    // Layer 9: Brush Callouts & Lacquer Gold-Leaf Frame Vignette
    this.drawCallouts(ctx, state);
    this.drawLacquerVignette(ctx, state);

    ctx.restore();
  }

  private drawDynamicWater(ctx: CanvasRenderingContext2D, state: GameState, clockSec: number): void {
    ctx.save();
    ctx.strokeStyle = 'rgba(229, 184, 91, 0.11)';
    ctx.lineWidth = 1.25;
    for (let i = 0; i < 18; i++) {
      const y = 58 + i * 36;
      const span = WORLD.WIDTH - WORLD.WALL_X;
      const rx = WORLD.WIDTH - ((clockSec * (16 + (i % 3) * 7) + i * 87) % span);
      ctx.beginPath();
      ctx.moveTo(rx - 26, y);
      ctx.quadraticCurveTo(rx, y - 4.5, rx + 26, y);
      ctx.stroke();
    }

    if (state.stage.hasTides && state.tideLane !== 'calm') {
      const laneY = state.tideLane === 'north' ? WORLD.NORTH_GATE_Y : WORLD.SOUTH_GATE_Y;
      const grad = ctx.createLinearGradient(WORLD.WALL_X, laneY, WORLD.WIDTH, laneY);
      grad.addColorStop(0, 'rgba(229, 184, 91, 0.2)');
      grad.addColorStop(0.55, 'rgba(242, 234, 217, 0.1)');
      grad.addColorStop(1, 'rgba(229, 184, 91, 0.02)');
      ctx.fillStyle = grad;
      ctx.fillRect(WORLD.WALL_X + 8, laneY - 46, WORLD.WIDTH - WORLD.WALL_X - 8, 92);

      ctx.strokeStyle = 'rgba(246, 220, 147, 0.36)';
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 9; i++) {
        const span = WORLD.WIDTH - WORLD.WALL_X;
        const rx = WORLD.WIDTH - ((clockSec * 175 + i * 135) % span);
        const ry = laneY - 28 + (i % 3) * 28;
        ctx.beginPath();
        ctx.moveTo(rx + 46, ry);
        ctx.lineTo(rx - 26, ry);
        ctx.lineTo(rx - 14, ry - 6);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private drawReefs(ctx: CanvasRenderingContext2D, state: GameState, clockSec: number): void {
    for (const reef of state.stage.reefs) {
      const pulse = 0.5 + 0.5 * Math.sin(clockSec * 2.5 + reef.x * 0.02);
      const pulse2 = 0.5 + 0.5 * Math.cos(clockSec * 1.9 + reef.y * 0.02);
      ctx.save();
      ctx.translate(reef.x, reef.y);

      ctx.strokeStyle = `rgba(242, 234, 217, ${0.22 + pulse * 0.18})`;
      ctx.lineWidth = 1.7;
      ctx.setLineDash([12, 8]);
      ctx.lineDashOffset = -clockSec * 18;
      ctx.beginPath();
      ctx.arc(0, 0, reef.radius + 9 + pulse * 6, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(229, 184, 91, ${0.14 + pulse2 * 0.14})`;
      ctx.lineWidth = 1.1;
      ctx.setLineDash([7, 11]);
      ctx.lineDashOffset = clockSec * 12;
      ctx.beginPath();
      ctx.arc(0, 0, reef.radius + 18 + pulse2 * 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#1E1815';
      ctx.strokeStyle = '#9C8B74';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      const spikes = 11;
      for (let i = 0; i < spikes; i++) {
        const a = (Math.PI * 2 * i) / spikes;
        const r = reef.radius * (0.7 + ((i * 31 + Math.round(reef.x)) % 35) / 100);
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r * 0.85;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(242, 234, 217, 0.22)';
      ctx.beginPath();
      ctx.ellipse(-5, -5, reef.radius * 0.36, reef.radius * 0.2, -0.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(242, 234, 217, 0.56)';
      ctx.font = 'bold 12px "Songti SC", serif';
      ctx.textAlign = 'center';
      ctx.fillText('暗礁', 0, 4);
      ctx.restore();
    }
  }

  private drawBeamBaseWash(ctx: CanvasRenderingContext2D, state: GameState, clockSec: number): void {
    const { halfAngle, range } = getBeamMetrics(state);
    const flicker = 0.94 + Math.sin(clockSec * 15) * 0.05;

    ctx.save();
    ctx.translate(WORLD.TOWER_X, WORLD.TOWER_Y);
    ctx.rotate(state.beamAngle);

    const beamGrad = ctx.createRadialGradient(0, 0, 14, 0, 0, range);
    beamGrad.addColorStop(0, `rgba(246, 220, 147, ${0.42 * flicker})`);
    beamGrad.addColorStop(0.42, `rgba(229, 184, 91, ${0.22 * flicker})`);
    beamGrad.addColorStop(0.82, `rgba(214, 50, 24, ${0.08 * flicker})`);
    beamGrad.addColorStop(1, 'rgba(229, 184, 91, 0)');

    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, range, -halfAngle, halfAngle);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    if (state.beaconActiveSec > 0) {
      const alpha = Math.min(0.28, state.beaconActiveSec * 0.085);
      const fireWash = ctx.createRadialGradient(
        WORLD.BEACON_NORTH.x,
        WORLD.BEACON_NORTH.y,
        30,
        WORLD.WIDTH * 0.5,
        WORLD.HEIGHT * 0.5,
        WORLD.WIDTH
      );
      fireWash.addColorStop(0, `rgba(242, 100, 58, ${alpha * 1.45})`);
      fireWash.addColorStop(0.5, `rgba(229, 184, 91, ${alpha * 0.85})`);
      fireWash.addColorStop(1, 'rgba(214, 50, 24, 0.04)');
      ctx.fillStyle = fireWash;
      ctx.fillRect(0, 0, WORLD.WIDTH, WORLD.HEIGHT);
    }
  }

  private drawVessel(ctx: CanvasRenderingContext2D, v: Vessel, state: GameState, clockSec: number): void {
    const bob = Math.sin(v.bobPhase) * 2.4;
    const isApparentFriendly = isFriendlyKind(v.kind) || v.disguised;
    const clearlyVisible = v.litNow || state.beaconActiveSec > 0;

    if (v.wake.length >= 2) {
      ctx.save();
      for (let i = 1; i < v.wake.length; i++) {
        const p0 = v.wake[i - 1];
        const p1 = v.wake[i];
        const ratio = i / v.wake.length;
        const alpha = (clearlyVisible ? 0.34 : 0.11) * ratio;
        ctx.strokeStyle = isApparentFriendly
          ? `rgba(242, 234, 217, ${alpha})`
          : `rgba(242, 100, 58, ${alpha * 0.9})`;
        ctx.lineWidth = 1.4 + ratio * 2.4;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y - 5 * ratio);
        ctx.lineTo(p1.x, p1.y - 7 * ratio);
        ctx.moveTo(p0.x, p0.y + 5 * ratio);
        ctx.lineTo(p1.x, p1.y + 7 * ratio);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.save();
    ctx.translate(v.x, v.y + bob);
    ctx.rotate(v.headingRad);

    if (!v.revealed && !clearlyVisible) {
      ctx.fillStyle = 'rgba(22, 18, 16, 0.82)';
      ctx.strokeStyle = 'rgba(229, 184, 91, 0.16)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 26, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return;
    }

    ctx.fillStyle = 'rgba(8, 6, 5, 0.56)';
    ctx.beginPath();
    ctx.ellipse(3, 5, v.kind === 'barge' ? 40 : 32, v.kind === 'barge' ? 19 : 14, 0, 0, Math.PI * 2);
    ctx.fill();

    const sprite = isApparentFriendly ? this.sprites.merchant : this.sprites.raider;
    const size =
      v.kind === 'merchant'
        ? 86
        : v.kind === 'fisher'
          ? 70
          : v.kind === 'barge'
            ? 104
            : v.disguised
              ? 78
              : 86;

    if (isImgReady(sprite)) {
      ctx.save();
      if (!clearlyVisible) {
        ctx.globalAlpha = 0.68;
      }
      ctx.drawImage(sprite, -size / 2, -size / 2, size, size);

      if (v.kind === 'barge') {
        ctx.strokeStyle = 'rgba(229, 184, 91, 0.72)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, size * 0.45, size * 0.28, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (v.hitFlashSec > 0) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = `rgba(246, 220, 147, ${Math.min(0.85, v.hitFlashSec * 4)})`;
        ctx.beginPath();
        ctx.arc(0, 0, size * 0.36, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else {
      ctx.fillStyle = isApparentFriendly ? PALETTE.ivory : PALETTE.vermilion;
      ctx.beginPath();
      ctx.ellipse(0, 0, 26, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const lanternX = -size * 0.34;
    if (isApparentFriendly) {
      const flicker = v.disguised ? 0.38 + 0.62 * Math.abs(Math.sin(clockSec * 16 + v.id)) : 0.92;
      const g = ctx.createRadialGradient(lanternX, 0, 1, lanternX, 0, 15);
      g.addColorStop(0, `rgba(107, 194, 139, ${0.95 * flicker})`);
      g.addColorStop(1, 'rgba(42, 96, 65, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lanternX, 0, 15, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const g = ctx.createRadialGradient(lanternX, 0, 1, lanternX, 0, 18);
      g.addColorStop(0, 'rgba(242, 100, 58, 0.95)');
      g.addColorStop(1, 'rgba(214, 50, 24, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lanternX, 0, 18, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawVolumetricFog(ctx: CanvasRenderingContext2D, state: GameState, clockSec: number): void {
    const fCtx = this.fogCtx;
    fCtx.clearRect(0, 0, WORLD.WIDTH, WORLD.HEIGHT);

    const beaconClear = state.beaconActiveSec > 0 ? Math.min(0.7, state.beaconActiveSec * 0.22) : 0;
    const baseOpacity = Math.max(0.16, state.stage.fogDensity - beaconClear);

    const fogGrad = fCtx.createLinearGradient(WORLD.WALL_X - 24, 0, WORLD.WIDTH, 0);
    fogGrad.addColorStop(0, `rgba(16, 13, 12, ${baseOpacity * 0.38})`);
    fogGrad.addColorStop(0.22, `rgba(19, 15, 13, ${baseOpacity * 0.94})`);
    fogGrad.addColorStop(1, `rgba(12, 9, 8, ${Math.min(0.92, baseOpacity + 0.08)})`);
    fCtx.fillStyle = fogGrad;
    fCtx.fillRect(WORLD.WALL_X - 16, 0, WORLD.WIDTH - WORLD.WALL_X + 16, WORLD.HEIGHT);

    for (let i = 0; i < 16; i++) {
      const span = WORLD.WIDTH - WORLD.WALL_X;
      const cx =
        WORLD.WALL_X +
        60 +
        (((i * 151 - clockSec * (13 + (i % 4) * 5)) % span) + span) % span;
      const cy = 60 + ((i * 113) % (WORLD.HEIGHT - 120));
      const r = 105 + (i % 4) * 34;
      const puff = fCtx.createRadialGradient(cx, cy, 12, cx, cy, r);
      puff.addColorStop(0, `rgba(158, 144, 124, ${0.14 * baseOpacity})`);
      puff.addColorStop(1, 'rgba(158, 144, 124, 0)');
      fCtx.fillStyle = puff;
      fCtx.beginPath();
      fCtx.arc(cx, cy, r, 0, Math.PI * 2);
      fCtx.fill();
    }

    const { halfAngle, range } = getBeamMetrics(state);
    fCtx.save();
    fCtx.globalCompositeOperation = 'destination-out';
    fCtx.translate(WORLD.TOWER_X, WORLD.TOWER_Y);
    fCtx.rotate(state.beamAngle);

    for (const pass of [
      { multA: 1.24, multR: 1.05, alpha: 0.52 },
      { multA: 1.02, multR: 1.0, alpha: 0.96 },
    ]) {
      const carve = fCtx.createRadialGradient(0, 0, 12, 0, 0, range * pass.multR);
      carve.addColorStop(0, `rgba(0, 0, 0, ${pass.alpha})`);
      carve.addColorStop(0.74, `rgba(0, 0, 0, ${pass.alpha * 0.88})`);
      carve.addColorStop(1, 'rgba(0, 0, 0, 0)');
      fCtx.fillStyle = carve;
      fCtx.beginPath();
      fCtx.moveTo(0, 0);
      fCtx.arc(0, 0, range * pass.multR, -halfAngle * pass.multA, halfAngle * pass.multA);
      fCtx.closePath();
      fCtx.fill();
    }

    fCtx.restore();
    fCtx.save();
    fCtx.globalCompositeOperation = 'destination-out';
    for (const gy of [WORLD.NORTH_GATE_Y, WORLD.SOUTH_GATE_Y]) {
      const gateHole = fCtx.createRadialGradient(WORLD.WALL_X + 20, gy, 10, WORLD.WALL_X + 20, gy, 142);
      gateHole.addColorStop(0, 'rgba(0, 0, 0, 0.88)');
      gateHole.addColorStop(1, 'rgba(0, 0, 0, 0)');
      fCtx.fillStyle = gateHole;
      fCtx.beginPath();
      fCtx.arc(WORLD.WALL_X + 20, gy, 142, 0, Math.PI * 2);
      fCtx.fill();
    }
    fCtx.restore();

    ctx.drawImage(this.fogCanvas, 0, 0);
  }

  private drawVolumetricBeamHighlights(ctx: CanvasRenderingContext2D, state: GameState, clockSec: number): void {
    const { halfAngle, range } = getBeamMetrics(state);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(WORLD.TOWER_X, WORLD.TOWER_Y);
    ctx.rotate(state.beamAngle);

    const shaft = ctx.createRadialGradient(0, 0, 8, 0, 0, range * 0.92);
    shaft.addColorStop(0, 'rgba(246, 220, 147, 0.34)');
    shaft.addColorStop(0.32, 'rgba(229, 184, 91, 0.14)');
    shaft.addColorStop(0.75, 'rgba(214, 50, 24, 0.04)');
    shaft.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shaft;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, range * 0.92, -halfAngle * 0.95, halfAngle * 0.95);
    ctx.closePath();
    ctx.fill();

    for (const m of this.mistMotes) {
      if (m.r > range * 0.88 || Math.abs(m.a) > halfAngle * 0.88) continue;
      const dr = (m.r + clockSec * 14 * m.speed) % (range * 0.88);
      const px = Math.cos(m.a) * dr;
      const py = Math.sin(m.a) * dr;
      const alpha = (1 - dr / range) * (0.28 + 0.22 * Math.sin(clockSec * 4 + m.r));
      ctx.fillStyle = `rgba(246, 220, 147, ${alpha})`;
      ctx.beginPath();
      ctx.arc(px, py, m.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawVesselTacticalOverlay(ctx: CanvasRenderingContext2D, v: Vessel, clockSec: number): void {
    const bob = Math.sin(v.bobPhase) * 2.4;
    ctx.save();
    ctx.translate(v.x, v.y + bob);

    const isApparentFriendly = isFriendlyKind(v.kind) || v.disguised;
    const radius = v.kind === 'barge' ? 44 : 36;

    ctx.strokeStyle = isApparentFriendly
      ? 'rgba(107, 194, 139, 0.62)'
      : 'rgba(242, 100, 58, 0.82)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    if (v.disguised && v.scrutinySec > 0.05) {
      const pct = Math.min(1, v.scrutinySec / 1.05);
      ctx.strokeStyle = PALETTE.vermilionGlow;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, radius + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
      ctx.stroke();
    }

    if (v.maxHp > 1) {
      for (let i = 0; i < v.maxHp; i++) {
        ctx.fillStyle = i < v.hp ? PALETTE.vermilionGlow : 'rgba(242, 234, 217, 0.2)';
        ctx.fillRect(-15 + i * 16, -radius - 11, 13, 5);
        ctx.strokeStyle = PALETTE.gilt;
        ctx.lineWidth = 0.8;
        ctx.strokeRect(-15 + i * 16, -radius - 11, 13, 5);
      }
    }

    const tag =
      v.kind === 'merchant'
        ? '归航商船'
        : v.kind === 'fisher'
          ? '避风渔舟'
          : v.disguised
            ? '疑影民舟?'
            : v.kind === 'barge'
              ? '铁甲撞舟'
              : '倭寇快船';
    ctx.font = 'bold 11.5px "Songti SC", serif';
    ctx.textAlign = 'center';
    const tw = ctx.measureText(tag).width;
    const ly = -radius - (v.maxHp > 1 ? 18 : 9);
    ctx.fillStyle = 'rgba(16, 13, 12, 0.82)';
    ctx.fillRect(-tw / 2 - 6, ly - 11, tw + 12, 16);
    ctx.fillStyle = isApparentFriendly ? PALETTE.ivory : PALETTE.vermilionGlow;
    ctx.fillText(tag, 0, ly + 1);

    if (v.bellHoldSec > 0 && isFriendlyKind(v.kind)) {
      const pulse = 0.68 + 0.32 * Math.sin(clockSec * 9);
      ctx.fillStyle = `rgba(246, 220, 147, ${pulse})`;
      ctx.fillText('听钟暂泊', 0, radius + 16);
    }

    ctx.restore();
  }

  private drawFortressInteractiveStructures(ctx: CanvasRenderingContext2D, state: GameState, clockSec: number): void {
    ctx.save();

    for (const gate of [
      { id: 'north' as const, y: WORLD.NORTH_GATE_Y, label: '上河水门' },
      { id: 'south' as const, y: WORLD.SOUTH_GATE_Y, label: '下河水门' },
    ]) {
      const shutter = state.gateShutter[gate.id];
      const isOpen = state.gates[gate.id];

      ctx.fillStyle = '#382E28';
      ctx.strokeStyle = 'rgba(229, 184, 91, 0.5)';
      ctx.lineWidth = 1.4;
      ctx.fillRect(WORLD.WALL_X - 24, gate.y - 46, 32, 11);
      ctx.strokeRect(WORLD.WALL_X - 24, gate.y - 46, 32, 11);
      ctx.fillRect(WORLD.WALL_X - 24, gate.y + 35, 32, 11);
      ctx.strokeRect(WORLD.WALL_X - 24, gate.y + 35, 32, 11);

      if (shutter > 0.03) {
        const leafH = 35 * shutter;
        ctx.fillStyle = PALETTE.vermilionDeep;
        ctx.strokeStyle = PALETTE.gilt;
        ctx.lineWidth = 1.8;
        ctx.fillRect(WORLD.WALL_X - 10, gate.y - 35, 16, leafH);
        ctx.strokeRect(WORLD.WALL_X - 10, gate.y - 35, 16, leafH);
        ctx.fillRect(WORLD.WALL_X - 10, gate.y + 35 - leafH, 16, leafH);
        ctx.strokeRect(WORLD.WALL_X - 10, gate.y + 35 - leafH, 16, leafH);

        ctx.fillStyle = PALETTE.giltBright;
        if (shutter > 0.5) {
          for (let dy = -24; dy <= 24; dy += 16) {
            ctx.beginPath();
            ctx.arc(WORLD.WALL_X - 2, gate.y + dy, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      const lampColor = isOpen ? PALETTE.malachiteGlow : PALETTE.vermilionGlow;
      for (const py of [gate.y - 40, gate.y + 40]) {
        const halo = ctx.createRadialGradient(WORLD.WALL_X + 6, py, 1, WORLD.WALL_X + 6, py, 14);
        halo.addColorStop(0, lampColor);
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(WORLD.WALL_X + 6, py, 14, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.font = 'bold 11.5px "Songti SC", serif';
      ctx.textAlign = 'right';
      const txt = `${gate.label}·${isOpen ? '开闸' : '闭闸'}`;
      const tw = ctx.measureText(txt).width;
      ctx.fillStyle = 'rgba(16, 13, 12, 0.85)';
      ctx.fillRect(WORLD.WALL_X - 30 - tw - 10, gate.y - 10, tw + 12, 19);
      ctx.strokeStyle = isOpen ? 'rgba(107, 194, 139, 0.65)' : 'rgba(242, 100, 58, 0.78)';
      ctx.lineWidth = 1;
      ctx.strokeRect(WORLD.WALL_X - 30 - tw - 10, gate.y - 10, tw + 12, 19);
      ctx.fillStyle = isOpen ? PALETTE.malachiteGlow : PALETTE.vermilionGlow;
      ctx.fillText(txt, WORLD.WALL_X - 35, gate.y + 4);
    }

    if (isImgReady(this.sprites.beacon)) {
      ctx.drawImage(this.sprites.beacon, WORLD.TOWER_X - 48, WORLD.TOWER_Y - 48, 96, 96);
    } else {
      ctx.fillStyle = '#3B3029';
      ctx.strokeStyle = PALETTE.gilt;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(WORLD.TOWER_X, WORLD.TOWER_Y, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(WORLD.TOWER_X, WORLD.TOWER_Y);
    ctx.rotate(state.beamAngle);
    ctx.fillStyle = PALETTE.gilt;
    ctx.strokeStyle = PALETTE.lacquer;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(9, -14);
    ctx.lineTo(27, -20);
    ctx.lineTo(27, 20);
    ctx.lineTo(9, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const coreGlow = ctx.createRadialGradient(6, 0, 2, 6, 0, 22);
    coreGlow.addColorStop(0, state.oil > 12 ? '#FFF6D8' : PALETTE.vermilionGlow);
    coreGlow.addColorStop(0.5, state.oil > 12 ? 'rgba(229, 184, 91, 0.7)' : 'rgba(214, 50, 24, 0.7)');
    coreGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = coreGlow;
    ctx.beginPath();
    ctx.arc(6, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const towers = [
      { pos: WORLD.BEACON_NORTH, label: '罗山烽墩' },
      { pos: WORLD.BEACON_SOUTH, label: '宁村烟墩' },
    ];
    for (const t of towers) {
      const lit = state.beaconActiveSec > 0;
      if (isImgReady(this.sprites.beacon)) {
        ctx.drawImage(this.sprites.beacon, t.pos.x - 34, t.pos.y - 34, 68, 68);
      } else {
        ctx.fillStyle = '#3A2F28';
        ctx.fillRect(t.pos.x - 18, t.pos.y - 18, 36, 36);
      }

      if (lit) {
        const flare = 24 + Math.sin(clockSec * 20) * 6;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const glow = ctx.createRadialGradient(t.pos.x, t.pos.y, 4, t.pos.x, t.pos.y, flare * 2.6);
        glow.addColorStop(0, 'rgba(255, 240, 190, 0.96)');
        glow.addColorStop(0.4, 'rgba(242, 100, 58, 0.76)');
        glow.addColorStop(1, 'rgba(214, 50, 24, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(t.pos.x, t.pos.y, flare * 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.font = 'bold 11.5px "Songti SC", serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(16, 13, 12, 0.84)';
      ctx.fillRect(t.pos.x - 30, t.pos.y + 28, 60, 17);
      ctx.fillStyle = lit ? PALETTE.giltBright : PALETTE.ivory;
      ctx.fillText(t.label, t.pos.x, t.pos.y + 41);
    }

    ctx.restore();
  }

  private drawShockwaves(ctx: CanvasRenderingContext2D, state: GameState): void {
    if (state.bellWaveActive) {
      const alpha = Math.max(0, 1 - state.bellWaveRadius / 1180);
      ctx.save();
      ctx.strokeStyle = `rgba(246, 220, 147, ${alpha * 0.85})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(WORLD.TOWER_X, WORLD.TOWER_Y, state.bellWaveRadius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(214, 50, 24, ${alpha * 0.5})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(WORLD.TOWER_X, WORLD.TOWER_Y, Math.max(6, state.bellWaveRadius - 22), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (state.beaconWaveActive) {
      const alpha = Math.max(0, 1 - state.beaconWaveRadius / 1420);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(242, 100, 58, ${alpha * 0.9})`;
      ctx.lineWidth = 12 * alpha + 2;
      ctx.beginPath();
      ctx.arc(WORLD.BEACON_NORTH.x, WORLD.BEACON_NORTH.y, state.beaconWaveRadius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(246, 220, 147, ${alpha * 0.72})`;
      ctx.lineWidth = 5 * alpha + 1;
      ctx.beginPath();
      ctx.arc(WORLD.BEACON_SOUTH.x, WORLD.BEACON_SOUTH.y, state.beaconWaveRadius * 0.92, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawCrossbowBolts(ctx: CanvasRenderingContext2D, state: GameState): void {
    ctx.save();
    for (const b of state.bolts) {
      const dx = b.targetX - b.startX;
      const dy = b.targetY - b.startY;
      const angle = Math.atan2(dy, dx);
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(angle);

      const tailGrad = ctx.createLinearGradient(-44, 0, 10, 0);
      tailGrad.addColorStop(0, 'rgba(214, 50, 24, 0)');
      tailGrad.addColorStop(0.55, 'rgba(242, 100, 58, 0.9)');
      tailGrad.addColorStop(1, '#FFF5D6');
      ctx.strokeStyle = tailGrad;
      ctx.lineWidth = b.dealsDamage ? 3.6 : 2.2;
      ctx.beginPath();
      ctx.moveTo(-44, 0);
      ctx.lineTo(12, 0);
      ctx.stroke();

      ctx.fillStyle = PALETTE.ivory;
      ctx.beginPath();
      ctx.moveTo(16, 0);
      ctx.lineTo(7, -3.8);
      ctx.lineTo(7, 3.8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D, state: GameState): void {
    ctx.save();
    for (const p of state.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle =
        p.tone === 'vermilion'
          ? `rgba(242, 100, 58, ${alpha})`
          : p.tone === 'gilt'
            ? `rgba(246, 220, 147, ${alpha})`
            : p.tone === 'pine'
              ? `rgba(107, 194, 139, ${alpha})`
              : p.tone === 'foam'
                ? `rgba(242, 234, 217, ${alpha * 0.9})`
                : `rgba(158, 144, 124, ${alpha * 0.72})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawStormRain(ctx: CanvasRenderingContext2D, clockSec: number): void {
    ctx.save();
    ctx.strokeStyle = 'rgba(242, 234, 217, 0.2)';
    ctx.lineWidth = 1.25;
    for (const r of this.rainSeeds) {
      const rx = ((r.x - clockSec * r.speed * 0.48) % WORLD.WIDTH + WORLD.WIDTH) % WORLD.WIDTH;
      const ry = ((r.y + clockSec * r.speed) % WORLD.HEIGHT + WORLD.HEIGHT) % WORLD.HEIGHT;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - r.len * 0.46, ry + r.len);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawCallouts(ctx: CanvasRenderingContext2D, state: GameState): void {
    ctx.save();
    ctx.font = 'bold 14.5px "Songti SC", "STSong", serif';
    ctx.textAlign = 'center';
    for (const c of state.callouts) {
      const alpha = Math.min(1, c.ttl / (c.maxTtl * 0.45));
      const color =
        c.tone === 'pine'
          ? `rgba(107, 194, 139, ${alpha})`
          : c.tone === 'vermilion'
            ? `rgba(242, 100, 58, ${alpha})`
            : c.tone === 'gilt'
              ? `rgba(246, 220, 147, ${alpha})`
              : `rgba(242, 234, 217, ${alpha})`;

      const textWidth = ctx.measureText(c.text).width;
      ctx.fillStyle = `rgba(16, 13, 12, ${alpha * 0.84})`;
      ctx.fillRect(c.x - textWidth / 2 - 10, c.y - 15, textWidth + 20, 22);
      ctx.strokeStyle = `rgba(229, 184, 91, ${alpha * 0.42})`;
      ctx.lineWidth = 1;
      ctx.strokeRect(c.x - textWidth / 2 - 10, c.y - 15, textWidth + 20, 22);
      ctx.fillStyle = color;
      ctx.fillText(c.text, c.x, c.y);
    }
    ctx.restore();
  }

  private drawLacquerVignette(ctx: CanvasRenderingContext2D, state: GameState): void {
    ctx.save();
    const edgeGrad = ctx.createRadialGradient(
      WORLD.WIDTH * 0.52,
      WORLD.HEIGHT * 0.5,
      WORLD.HEIGHT * 0.44,
      WORLD.WIDTH * 0.52,
      WORLD.HEIGHT * 0.5,
      WORLD.WIDTH * 0.68
    );
    edgeGrad.addColorStop(0, 'rgba(16, 13, 12, 0)');
    edgeGrad.addColorStop(1, 'rgba(12, 9, 8, 0.52)');
    ctx.fillStyle = edgeGrad;
    ctx.fillRect(0, 0, WORLD.WIDTH, WORLD.HEIGHT);

    if (!state.stage.endless && state.phase === 'playing' && state.remainingSec <= 12) {
      const dawnAlpha = ((12 - state.remainingSec) / 12) * 0.28;
      const dawnGrad = ctx.createLinearGradient(WORLD.WIDTH, 0, WORLD.WIDTH * 0.35, 0);
      dawnGrad.addColorStop(0, `rgba(246, 220, 147, ${dawnAlpha})`);
      dawnGrad.addColorStop(0.5, `rgba(214, 50, 24, ${dawnAlpha * 0.45})`);
      dawnGrad.addColorStop(1, 'rgba(214, 50, 24, 0)');
      ctx.fillStyle = dawnGrad;
      ctx.fillRect(0, 0, WORLD.WIDTH, WORLD.HEIGHT);
    }
    ctx.restore();
  }
}
