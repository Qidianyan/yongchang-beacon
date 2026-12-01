import './style.css';
import {
  createGameState,
  drainAudioEvents,
  fireCrossbow,
  getComboMultiplier,
  igniteBeacon,
  nudgeAimAngle,
  ringAlarmBell,
  setAimPoint,
  stepGame,
  toggleBeamMode,
  toggleWatergate,
} from './core/engine';
import { CAMPAIGN_STAGES, ENDLESS_STAGE, getStageById } from './core/levels';
import { WORLD, type GamePhase, type GameState } from './core/types';
import { InkRenderer } from './render/inkCanvas';
import { Soundscape, type MusicThreatLevel } from './audio/soundscape';

interface DesktopBridge {
  quit?: () => void;
}

declare global {
  interface Window {
    yongchangDesktop?: DesktopBridge;
    __YONGCHANG_STATE__?: () => GameState;
    __YONGCHANG_ART_READY__?: () => boolean;
  }
}

const BEST_ENDLESS_KEY = 'yongchang_beacon_best_endless_v1';
const STAGE_STARS_KEY = 'yongchang_beacon_stage_stars_v4';

function mustGet<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing required DOM node #${id}`);
  return el as T;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function formatStars(stars: number): string {
  const clamped = Math.max(0, Math.min(3, Math.round(stars)));
  return '★'.repeat(clamped) + '☆'.repeat(3 - clamped);
}

function loadBestEndless(): number {
  try {
    const raw = window.localStorage.getItem(BEST_ENDLESS_KEY);
    return raw ? Math.max(0, Number.parseInt(raw, 10) || 0) : 0;
  } catch {
    return 0;
  }
}

function saveBestEndless(score: number): number {
  const best = Math.max(loadBestEndless(), Math.round(score));
  try {
    window.localStorage.setItem(BEST_ENDLESS_KEY, String(best));
  } catch {
    // Storage unavailable in restricted frames
  }
  return best;
}

function loadStageStars(): Record<number, number> {
  try {
    const raw = window.localStorage.getItem(STAGE_STARS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, number>;
    const out: Record<number, number> = {};
    for (const [k, v] of Object.entries(parsed)) {
      out[Number(k)] = Math.max(0, Math.min(3, Number(v) || 0));
    }
    return out;
  } catch {
    return {};
  }
}

function saveStageStars(stageId: number, stars: number): void {
  const map = loadStageStars();
  map[stageId] = Math.max(map[stageId] ?? 0, Math.max(0, Math.min(3, stars)));
  try {
    window.localStorage.setItem(STAGE_STARS_KEY, JSON.stringify(map));
  } catch {
    // Storage unavailable in restricted frames
  }
}

// Progressive fallback for closedby="any" on browsers without native HTMLDialogElement.closedBy
function installDialogLightDismissFallback(): void {
  if ('closedBy' in HTMLDialogElement.prototype) return;
  const isOutside = (e: PointerEvent, dialog: HTMLDialogElement): boolean => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  document.querySelectorAll<HTMLDialogElement>('dialog[closedby="any"]').forEach((dialog) => {
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => {
      pressedOutside = isOutside(e, dialog);
    });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && isOutside(e, dialog)) dialog.close();
    });
  });
}

function getPhase(s: GameState): GamePhase {
  return s.phase;
}

function bootstrap(): void {
  installDialogLightDismissFallback();

  const canvas = mustGet<HTMLCanvasElement>('game-canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const renderer = new InkRenderer();
  const audio = new Soundscape();

  // DOM references
  const titleOverlay = mustGet<HTMLElement>('title-overlay');
  const chapterList = mustGet<HTMLElement>('chapter-list');
  const hudTop = mustGet<HTMLElement>('hud-top');
  const hudBottom = mustGet<HTMLElement>('hud-bottom');
  const hudGuide = mustGet<HTMLElement>('hud-guide');
  const hudGuideText = mustGet<HTMLElement>('hud-guide-text');
  const hudStageSeal = mustGet<HTMLElement>('hud-stage-seal');
  const hudStageTitle = mustGet<HTMLElement>('hud-stage-title');
  const hudStageSub = mustGet<HTMLElement>('hud-stage-sub');
  const barFortress = mustGet<HTMLElement>('bar-fortress');
  const valFortress = mustGet<HTMLElement>('val-fortress');
  const barOil = mustGet<HTMLElement>('bar-oil');
  const valOil = mustGet<HTMLElement>('val-oil');
  const valSaved = mustGet<HTMLElement>('val-saved');
  const valDefeated = mustGet<HTMLElement>('val-defeated');
  const valTimer = mustGet<HTMLElement>('val-timer');
  const pillCombo = mustGet<HTMLElement>('pill-combo');
  const valCombo = mustGet<HTMLElement>('val-combo');
  const lblBestEndless = mustGet<HTMLElement>('lbl-best-endless');

  const cmdBeam = mustGet<HTMLButtonElement>('cmd-beam');
  const lblBeamMode = mustGet<HTMLElement>('lbl-beam-mode');
  const lblBeamCost = mustGet<HTMLElement>('lbl-beam-cost');
  const cmdGateNorth = mustGet<HTMLButtonElement>('cmd-gate-north');
  const lblGateNorth = mustGet<HTMLElement>('lbl-gate-north');
  const cmdGateSouth = mustGet<HTMLButtonElement>('cmd-gate-south');
  const lblGateSouth = mustGet<HTMLElement>('lbl-gate-south');
  const cmdCrossbow = mustGet<HTMLButtonElement>('cmd-crossbow');
  const lblCrossbow = mustGet<HTMLElement>('lbl-crossbow');
  const lblCrossbowSub = mustGet<HTMLElement>('lbl-crossbow-sub');
  const cmdBell = mustGet<HTMLButtonElement>('cmd-bell');
  const lblBell = mustGet<HTMLElement>('lbl-bell');
  const cmdBeacon = mustGet<HTMLButtonElement>('cmd-beacon');
  const lblBeacon = mustGet<HTMLElement>('lbl-beacon');
  const lblBeaconSub = mustGet<HTMLElement>('lbl-beacon-sub');

  const btnMute = mustGet<HTMLButtonElement>('btn-mute');
  const btnCodex = mustGet<HTMLButtonElement>('btn-codex');
  const btnPause = mustGet<HTMLButtonElement>('btn-pause');
  const btnStartPrimary = mustGet<HTMLButtonElement>('btn-start-primary');
  const btnStartEndless = mustGet<HTMLButtonElement>('btn-start-endless');
  const btnTitleCodex = mustGet<HTMLButtonElement>('btn-title-codex');
  const btnTitleExit = mustGet<HTMLButtonElement>('btn-title-exit');

  const stageDialog = mustGet<HTMLDialogElement>('stage-dialog');
  const stageDialogEyebrow = mustGet<HTMLElement>('stage-dialog-eyebrow');
  const stageDialogTitle = mustGet<HTMLElement>('stage-dialog-title');
  const stageDialogBody = mustGet<HTMLElement>('stage-dialog-body');
  const stageDialogStats = mustGet<HTMLElement>('stage-dialog-stats');
  const stageDialogTip = mustGet<HTMLElement>('stage-dialog-tip');
  const stageDialogPrimary = mustGet<HTMLButtonElement>('stage-dialog-primary');
  const stageDialogSecondary = mustGet<HTMLButtonElement>('stage-dialog-secondary');

  const pauseDialog = mustGet<HTMLDialogElement>('pause-dialog');
  const codexDialog = mustGet<HTMLDialogElement>('codex-dialog');
  const exitDialog = mustGet<HTMLDialogElement>('exit-dialog');

  let selectedChapterId = 1;
  let state: GameState = createGameState(CAMPAIGN_STAGES[0]);
  state.phase = 'title';
  let resultModalShown = false;
  let wasPlayingBeforeCodex = false;
  const heldKeys = new Set<string>();
  let prevGamepadButtons: boolean[] = [];

  window.__YONGCHANG_STATE__ = () => state;
  window.__YONGCHANG_ART_READY__ = () => renderer.areAssetsReady();

  function refreshBestEndlessLabel(): void {
    const best = loadBestEndless();
    lblBestEndless.textContent =
      best > 0 ? `无尽守潮最高录：${best} 分` : '无尽守潮最高录：尚未登楼';
  }

  function renderChapterChips(): void {
    const starMap = loadStageStars();
    chapterList.innerHTML = '';
    for (const stage of CAMPAIGN_STAGES) {
      const earned = starMap[stage.id] ?? 0;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chapter-chip${stage.id === selectedChapterId ? ' is-selected' : ''}`;
      btn.dataset.stageId = String(stage.id);
      btn.innerHTML = `
        <div class="chapter-chip-head">
          <span class="chapter-chip-num">第${stage.sealChar}关</span>
          <span class="chapter-chip-stars" aria-label="星级 ${earned}/3">${formatStars(earned)}</span>
        </div>
        <strong class="chapter-chip-name">${stage.title}</strong>
        <span class="chapter-chip-meta">${stage.subtitle}</span>
      `;
      btn.addEventListener('click', () => {
        selectedChapterId = stage.id;
        renderChapterChips();
      });
      chapterList.appendChild(btn);
    }
  }

  function syncVisibility(): void {
    const onTitle = state.phase === 'title';
    titleOverlay.hidden = !onTitle;
    hudTop.hidden = onTitle;
    hudBottom.hidden = onTitle;
    hudGuide.hidden = onTitle || state.phase !== 'playing';
  }

  function openStageBriefing(stageId: number): void {
    audio.unlock();
    state = createGameState(getStageById(stageId));
    state.phase = 'briefing';
    resultModalShown = false;
    syncVisibility();

    stageDialogEyebrow.textContent = `${state.stage.historicalYear} · 守夜短笺`;
    stageDialogTitle.textContent = state.stage.endless
      ? `${state.stage.title} · 长夜无尽`
      : `第${state.stage.sealChar}关 · ${state.stage.title}`;
    stageDialogBody.textContent = state.stage.briefingText;
    stageDialogStats.hidden = true;
    stageDialogTip.textContent = state.stage.tacticalTip;
    stageDialogPrimary.textContent = '燃灯守夜';
    stageDialogSecondary.hidden = true;

    if (!stageDialog.open) stageDialog.showModal();
    const sheet = stageDialog.querySelector<HTMLElement>('.dialog-sheet');
    if (sheet) sheet.scrollTop = 0;
  }

  function openStageResult(): void {
    resultModalShown = true;
    const isVictory = state.phase === 'victory';
    if (state.stage.endless) {
      saveBestEndless(state.score);
      refreshBestEndlessLabel();
    } else if (isVictory) {
      saveStageStars(state.stage.id, state.stars);
      renderChapterChips();
    }

    const starRibbon = state.stage.endless ? '' : ` · ${formatStars(state.stars)}`;
    stageDialogEyebrow.textContent = isVictory
      ? `天明守安 · 永昌碑评【${state.sealRank}等】${starRibbon}`
      : state.stage.endless
        ? '无尽守潮 · 刻碑结榜'
        : '城灯暂黯 · 守夜未竟';
    stageDialogTitle.textContent = isVictory
      ? `${state.stage.title} · 守望功成`
      : state.stage.endless
        ? `无尽守潮 · 得分 ${state.score}`
        : `${state.stage.title} · 永昌失守`;
    stageDialogBody.textContent = isVictory
      ? state.stage.victoryInscription
      : state.stage.defeatInscription;

    const peakComboMult = Math.max(
      state.maxComboMultiplier,
      getComboMultiplier(state.maxCombo)
    );
    stageDialogStats.hidden = false;
    stageDialogStats.innerHTML = `
      <div class="stat-box"><span>归航入港</span><strong>${state.savedCount} 舟</strong></div>
      <div class="stat-box"><span>击沉倭舰</span><strong>${state.sunkCount} 艘</strong></div>
      <div class="stat-box"><span>最高连击</span><strong>${state.maxCombo} 连 (${peakComboMult.toFixed(2)}×)</strong></div>
      <div class="stat-box"><span>守夜功绩</span><strong>${state.score}</strong></div>
    `;
    stageDialogTip.textContent = isVictory
      ? state.stage.id < CAMPAIGN_STAGES.length
        ? '东海曙光已现，可续守下一更夜，或随时挑战无尽守潮模式。'
        : '五夜长守与斩灭黑漆楼船总帅圆满功成！现可开启无尽守潮模式挑战最高石录。'
      : '提示：雾影艨艟须先以铜镜照出显形；焚城火船可明灯破甲点杀或按 1/2 铁链断闸无伤截断；第 5 关总帅蓄力时齐射或点烽即可打断！';

    if (isVictory && !state.stage.endless) {
      stageDialogPrimary.textContent =
        state.stage.id < CAMPAIGN_STAGES.length ? '续守下一关' : '挑战无尽守潮';
      stageDialogSecondary.hidden = false;
      stageDialogSecondary.textContent = '重守本夜';
    } else {
      stageDialogPrimary.textContent = '重整灯油 · 再战本关';
      stageDialogSecondary.hidden = true;
    }

    if (!stageDialog.open) stageDialog.showModal();
    const sheet = stageDialog.querySelector<HTMLElement>('.dialog-sheet');
    if (sheet) sheet.scrollTop = 0;
  }

  function returnToTitle(): void {
    state = createGameState(getStageById(selectedChapterId));
    state.phase = 'title';
    resultModalShown = false;
    refreshBestEndlessLabel();
    renderChapterChips();
    syncVisibility();
  }

  function triggerGracefulExit(): void {
    audio.suspend();
    if (state.phase === 'playing') {
      state.phase = 'paused';
    }
    if (window.yongchangDesktop && typeof window.yongchangDesktop.quit === 'function') {
      window.yongchangDesktop.quit();
      return;
    }
    if (!exitDialog.open) {
      exitDialog.showModal();
    }
  }

  function openPauseMenu(): void {
    if (state.phase !== 'playing') return;
    state.phase = 'paused';
    if (!pauseDialog.open) pauseDialog.showModal();
  }

  function openCodex(): void {
    wasPlayingBeforeCodex = state.phase === 'playing';
    if (wasPlayingBeforeCodex) {
      state.phase = 'paused';
    }
    if (!codexDialog.open) codexDialog.showModal();
    const sheet = codexDialog.querySelector<HTMLElement>('.dialog-sheet');
    if (sheet) sheet.scrollTop = 0;
  }

  // Native <dialog> close listeners (read and reset returnValue per modern-web-guidance)
  stageDialog.addEventListener('close', () => {
    const choice = stageDialog.returnValue;
    stageDialog.returnValue = '';

    if (state.phase === 'briefing') {
      if (choice === 'menu') {
        returnToTitle();
      } else {
        state.phase = 'playing';
        syncVisibility();
      }
      return;
    }

    if (state.phase === 'victory') {
      if (choice === 'primary') {
        const nextId =
          state.stage.id < CAMPAIGN_STAGES.length ? state.stage.id + 1 : ENDLESS_STAGE.id;
        selectedChapterId = Math.min(nextId, CAMPAIGN_STAGES.length);
        openStageBriefing(nextId);
      } else if (choice === 'secondary') {
        openStageBriefing(state.stage.id);
      } else {
        returnToTitle();
      }
      return;
    }

    if (state.phase === 'defeat') {
      if (choice === 'primary') {
        openStageBriefing(state.stage.id);
      } else {
        returnToTitle();
      }
    }
  });

  pauseDialog.addEventListener('close', () => {
    const choice = pauseDialog.returnValue;
    pauseDialog.returnValue = '';
    if (choice === 'restart') {
      openStageBriefing(state.stage.id);
    } else if (choice === 'codex') {
      wasPlayingBeforeCodex = true;
      if (!codexDialog.open) codexDialog.showModal();
    } else if (choice === 'menu') {
      returnToTitle();
    } else if (choice === 'exit') {
      triggerGracefulExit();
    } else if (state.phase === 'paused') {
      state.phase = 'playing';
    }
  });

  codexDialog.addEventListener('close', () => {
    codexDialog.returnValue = '';
    if (wasPlayingBeforeCodex && state.phase === 'paused') {
      state.phase = 'playing';
    }
    wasPlayingBeforeCodex = false;
  });

  exitDialog.addEventListener('close', () => {
    exitDialog.returnValue = '';
    audio.unlock();
    returnToTitle();
  });

  // Button wiring
  btnStartPrimary.addEventListener('click', () => openStageBriefing(selectedChapterId));
  btnStartEndless.addEventListener('click', () => openStageBriefing(ENDLESS_STAGE.id));
  btnTitleCodex.addEventListener('click', () => openCodex());
  btnTitleExit.addEventListener('click', () => triggerGracefulExit());

  btnPause.addEventListener('click', () => openPauseMenu());
  btnCodex.addEventListener('click', () => openCodex());
  btnMute.addEventListener('click', () => {
    audio.unlock();
    const muted = audio.toggleMute();
    btnMute.textContent = muted ? '已静音' : '鸣琴';
  });

  cmdBeam.addEventListener('click', () => {
    if (state.phase !== 'playing') return;
    audio.unlock();
    toggleBeamMode(state);
  });
  cmdGateNorth.addEventListener('click', () => {
    if (state.phase !== 'playing') return;
    audio.unlock();
    toggleWatergate(state, 'north');
  });
  cmdGateSouth.addEventListener('click', () => {
    if (state.phase !== 'playing') return;
    audio.unlock();
    toggleWatergate(state, 'south');
  });
  cmdCrossbow.addEventListener('click', () => {
    if (state.phase !== 'playing') return;
    audio.unlock();
    fireCrossbow(state);
  });
  cmdBell.addEventListener('click', () => {
    if (state.phase !== 'playing') return;
    audio.unlock();
    ringAlarmBell(state);
  });
  cmdBeacon.addEventListener('click', () => {
    if (state.phase !== 'playing') return;
    audio.unlock();
    igniteBeacon(state);
  });

  // Canvas pointer & touch aiming/firing/gate/beacon clicking
  function clientToWorld(clientX: number, clientY: number): { x: number; y: number } {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * WORLD.WIDTH,
      y: ((clientY - rect.top) / rect.height) * WORLD.HEIGHT,
    };
  }

  canvas.addEventListener('pointermove', (e) => {
    if (state.phase !== 'playing') return;
    const pt = clientToWorld(e.clientX, e.clientY);
    setAimPoint(state, pt.x, pt.y);
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (state.phase !== 'playing') return;
    audio.unlock();
    const pt = clientToWorld(e.clientX, e.clientY);
    setAimPoint(state, pt.x, pt.y);

    if (e.button === 2) {
      toggleBeamMode(state);
      return;
    }

    if (pt.x <= WORLD.WALL_X + 38) {
      if (Math.abs(pt.y - WORLD.NORTH_GATE_Y) <= 58) {
        toggleWatergate(state, 'north');
        return;
      }
      if (Math.abs(pt.y - WORLD.SOUTH_GATE_Y) <= 58) {
        toggleWatergate(state, 'south');
        return;
      }
      if (Math.hypot(pt.x - WORLD.BEACON_NORTH.x, pt.y - WORLD.BEACON_NORTH.y) <= 48) {
        igniteBeacon(state, 'north');
        return;
      }
      if (Math.hypot(pt.x - WORLD.BEACON_SOUTH.x, pt.y - WORLD.BEACON_SOUTH.y) <= 48) {
        igniteBeacon(state, 'south');
        return;
      }
    }

    fireCrossbow(state, pt.x, pt.y);
  });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // Keyboard controls
  window.addEventListener('keydown', (e) => {
    if (
      e.repeat &&
      ['KeyQ', 'Digit1', 'Digit2', 'KeyF', 'KeyR', 'KeyE', 'KeyM', 'Space', 'KeyP'].includes(e.code)
    ) {
      return;
    }
    heldKeys.add(e.code);

    if (e.code === 'KeyM') {
      audio.unlock();
      const muted = audio.toggleMute();
      btnMute.textContent = muted ? '已静音' : '鸣琴';
      return;
    }

    if (e.code === 'KeyH' && !stageDialog.open && !pauseDialog.open && !exitDialog.open) {
      if (codexDialog.open) codexDialog.close();
      else openCodex();
      return;
    }

    if (state.phase !== 'playing') return;

    audio.unlock();
    switch (e.code) {
      case 'KeyQ':
        toggleBeamMode(state);
        break;
      case 'Digit1':
        toggleWatergate(state, 'north');
        break;
      case 'Digit2':
        toggleWatergate(state, 'south');
        break;
      case 'KeyF':
        fireCrossbow(state);
        break;
      case 'KeyR':
        ringAlarmBell(state);
        break;
      case 'KeyE':
        igniteBeacon(state);
        break;
      case 'Space':
      case 'KeyP':
      case 'Escape':
        e.preventDefault();
        openPauseMenu();
        break;
    }
  });

  window.addEventListener('keyup', (e) => {
    heldKeys.delete(e.code);
  });

  function pollGamepad(dt: number): void {
    if (typeof navigator.getGamepads !== 'function') return;
    const pads = navigator.getGamepads();
    const pad = pads.find((p): p is Gamepad => Boolean(p && p.connected));
    if (!pad) return;

    const pressed = pad.buttons.map((b) => b.pressed);
    const justPressed = (idx: number): boolean =>
      Boolean(pressed[idx]) && !Boolean(prevGamepadButtons[idx]);

    if (state.phase === 'playing') {
      const axisY = Math.abs(pad.axes[1] ?? 0) > 0.2 ? (pad.axes[1] ?? 0) : 0;
      const dpadUp = pressed[12] ? -1 : 0;
      const dpadDown = pressed[13] ? 1 : 0;
      const aimDir = axisY !== 0 ? axisY : dpadUp + dpadDown;
      if (aimDir !== 0) {
        nudgeAimAngle(state, aimDir * 1.45 * dt);
      }

      if (justPressed(0)) fireCrossbow(state); // A
      if (justPressed(2)) toggleWatergate(state, 'north'); // X
      if (justPressed(1)) toggleWatergate(state, 'south'); // B
      if (justPressed(3)) igniteBeacon(state); // Y
      if (justPressed(4)) toggleBeamMode(state); // LB
      if (justPressed(5)) ringAlarmBell(state); // RB
      if (justPressed(9)) openPauseMenu(); // Start
    }

    prevGamepadButtons = pressed;
  }

  function syncHud(): void {
    if (state.phase === 'title') return;

    hudStageSeal.textContent = state.stage.sealChar;
    hudStageTitle.textContent = state.stage.title;
    hudStageSub.textContent = state.stage.subtitle;

    const hpRatio = Math.max(0, Math.min(1, state.fortressHp / state.maxFortressHp));
    barFortress.style.transform = `scaleX(${hpRatio.toFixed(4)})`;
    valFortress.textContent = String(Math.round(state.fortressHp));

    const oilRatio = Math.max(0, Math.min(1, state.oil / state.maxOil));
    barOil.style.transform = `scaleX(${oilRatio.toFixed(4)})`;
    valOil.textContent = String(Math.round(state.oil));

    valSaved.textContent = state.stage.endless
      ? `${state.savedCount} 舟`
      : `${state.savedCount} / ${state.stage.minSaved}`;
    valDefeated.textContent = String(state.sunkCount);
    valTimer.textContent = formatClock(state.remainingSec);

    if (state.comboCount >= 2) {
      pillCombo.hidden = false;
      valCombo.textContent = `${state.comboCount}连 ×${state.comboMultiplier.toFixed(2)}`;
    } else {
      pillCombo.hidden = true;
    }

    hudGuideText.textContent = state.guideMessage;

    // Order cards state
    lblBeamMode.textContent = state.beamMode === 'wide' ? '广照全湾' : '聚光远望';
    lblBeamCost.textContent = state.beamMode === 'wide' ? '破甲宽扫 · 高耗油' : '明灯破甲+35% · 省油';

    lblGateNorth.textContent =
      state.gateChainLockSec.north > 0
        ? '铁链断闸'
        : state.gates.north
          ? '开闸'
          : '闭闸';
    cmdGateNorth.classList.toggle('order-open', state.gates.north);
    cmdGateNorth.classList.toggle('order-closed', !state.gates.north);

    lblGateSouth.textContent =
      state.gateChainLockSec.south > 0
        ? '铁链断闸'
        : state.gates.south
          ? '开闸'
          : '闭闸';
    cmdGateSouth.classList.toggle('order-open', state.gates.south);
    cmdGateSouth.classList.toggle('order-closed', !state.gates.south);

    lblCrossbow.textContent =
      state.crossbowCooldown > 0
        ? `${state.crossbowCooldown.toFixed(1)}s`
        : `${state.arrows}/${state.maxArrows} 箭`;
    lblCrossbowSub.textContent =
      state.beaconLinkSec > 0
        ? '烽火连城 · 极速齐射!'
        : state.arrows > 0
          ? '照定破甲 +35% 暴伤'
          : '弩匣自动补箭中…';
    cmdCrossbow.classList.toggle('is-cooling', state.crossbowCooldown > 0 || state.arrows <= 0);

    lblBell.textContent =
      state.bellCooldownSec > 0 ? `${Math.ceil(state.bellCooldownSec)}s` : '可鸣';
    cmdBell.classList.toggle('is-cooling', state.bellCooldownSec > 0);

    const oneBeaconLit = (state.northBeaconSec > 0) !== (state.southBeaconSec > 0);
    if (state.beaconLinkSec > 0) {
      lblBeacon.textContent = `连城 ${Math.ceil(state.beaconLinkSec)}s`;
      lblBeaconSub.textContent = '双墩光弧 · 射速冷却倍增';
      cmdBeacon.classList.remove('is-cooling');
    } else if (oneBeaconLit) {
      lblBeacon.textContent = '再按E连城(14油)';
      lblBeaconSub.textContent = '续点对岸烟墩激金色光弧';
      cmdBeacon.classList.toggle('is-cooling', state.oil < 14);
    } else if (state.beaconCooldownSec > 0) {
      lblBeacon.textContent = `蓄火 ${Math.ceil(state.beaconCooldownSec)}s`;
      lblBeaconSub.textContent = '双墩燃烽 · 焚雾破甲';
      cmdBeacon.classList.add('is-cooling');
    } else {
      lblBeacon.textContent = '耗18油';
      lblBeaconSub.textContent = '连按 E 启「烽火连城」';
      cmdBeacon.classList.toggle('is-cooling', state.oil < 18);
    }
  }

  let lastTs = performance.now();
  let clockSec = 0;

  function frame(now: number): void {
    const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
    lastTs = now;
    clockSec += dt;

    if (state.phase === 'title') {
      state.beamAngle = Math.sin(clockSec * 0.48) * 0.52;
      state.targetBeamAngle = state.beamAngle;
      state.beaconActiveSec = 1.5;
      state.northBeaconSec = 1.5;
    } else if (state.phase === 'playing') {
      if (heldKeys.has('ArrowUp') || heldKeys.has('KeyW')) {
        nudgeAimAngle(state, -1.35 * dt);
      }
      if (heldKeys.has('ArrowDown') || heldKeys.has('KeyS')) {
        nudgeAimAngle(state, 1.35 * dt);
      }
      pollGamepad(dt);
      stepGame(state, dt);

      const events = drainAudioEvents(state);
      for (const ev of events) {
        audio.handleEvent(ev);
      }
      const hostileRatio = Math.min(1, state.vessels.length / 4);
      const activeBoss = state.vessels.find((v) => v.alive && v.kind === 'boss');
      const threat: MusicThreatLevel = activeBoss
        ? activeBoss.bossPhase === 2
          ? 'boss_phase2'
          : 'boss'
        : state.vessels.some((v) => v.alive && v.kind === 'fireship')
          ? 'fireship'
          : 'normal';
      audio.tickMusic(dt, hostileRatio, state.stage.hasStorm, threat);

      const nextPhase = getPhase(state);
      if ((nextPhase === 'victory' || nextPhase === 'defeat') && !resultModalShown) {
        syncVisibility();
        syncHud();
        openStageResult();
      }
    }

    syncHud();
    renderer.render(ctx!, state, clockSec);
    requestAnimationFrame(frame);
  }

  refreshBestEndlessLabel();
  renderChapterChips();
  syncVisibility();
  requestAnimationFrame(frame);
}

bootstrap();
