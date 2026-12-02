-- 《永昌烽灯 · Beacon of Yongchang》 V6 Final Edition
-- Native LÖVE2D v11.5 (LuaJIT 2.1) edition for 2026 OSGJ Dora Open Source Community Award
-- Theme: 「守 · 望」 (Watch & Guard) — Ming Black Lacquer x Vermilion Woodblock x Burnished Gold Leaf
-- Features: Dynamic Fog-of-War, Beacon Armor-Break (+35% Crit / -15% Slow), Linked Beacon Arc,
--           4 Hostile Archetypes (Scout / Fog Stealth / Fireship / Armored Barge), Iron-Chain Sluice Lock,
--           Stage 5 Multi-Phase Flagship Boss (Telegraphed Cannon Interrupt + Triumph Stamp), Combo & 3-Star Rating
-- Code License: GNU AGPL-3.0-or-later | Original Non-Code Assets: CC BY 4.0

local WORLD_W = 1280
local WORLD_H = 720
local WALL_X = 248
local TOWER_X = 244
local TOWER_Y = 364
local NORTH_GATE_Y = 214
local SOUTH_GATE_Y = 514
local BEACON_N = { x = 118, y = 122 }
local BEACON_S = { x = 118, y = 598 }
local ARMOR_BREAK_DMG = 1.35
local ARMOR_BREAK_SLOW = 0.85

-- Ming Black Lacquer x Vermilion Woodblock x Burnished Gold-Leaf palette (strictly zero blue/cyan/purple)
local C = {
  lacquer    = { 0.063, 0.051, 0.047, 1.0 }, -- #100D0C
  lacquerMid = { 0.110, 0.086, 0.075, 1.0 },
  vermilion  = { 0.839, 0.196, 0.094, 1.0 }, -- #D63218
  vermilionD = { 0.561, 0.118, 0.047, 1.0 },
  vermilionG = { 0.949, 0.392, 0.227, 1.0 },
  gilt       = { 0.898, 0.722, 0.357, 1.0 }, -- #E5B85B
  giltBright = { 0.965, 0.863, 0.576, 1.0 },
  malachite  = { 0.165, 0.376, 0.255, 1.0 }, -- #2A6041
  malachiteG = { 0.420, 0.761, 0.545, 1.0 },
  ivory      = { 0.949, 0.918, 0.851, 1.0 }, -- #F2EAD9
  mist       = { 0.620, 0.565, 0.486, 1.0 },
  stone      = { 0.280, 0.235, 0.200, 1.0 },
}

local STAGES = {
  {
    id = 1,
    name = "Stage 1: First Beacon Night (Chu Ye Dian Feng)",
    duration = 72,
    minSaved = 4,
    fogAlpha = 0.64,
    hasTides = false,
    hasStorm = false,
    endless = false,
    reefs = { { x = 760, y = 362, r = 34 } },
    spawns = {
      { at = 2,  kind = "fisher",   lane = "north", sm = 1.0 },
      { at = 9,  kind = "raider",   lane = "south", sm = 0.85 },
      { at = 17, kind = "merchant", lane = "south", sm = 1.0 },
      { at = 24, kind = "raider",   lane = "north", sm = 0.92 },
      { at = 32, kind = "fisher",   lane = "north", sm = 1.0 },
      { at = 39, kind = "raider",   lane = "south", sm = 1.0 },
      { at = 46, kind = "merchant", lane = "south", sm = 1.0 },
      { at = 54, kind = "raider",   lane = "north", sm = 1.0 },
      { at = 60, kind = "fisher",   lane = "north", sm = 1.0 },
    },
  },
  {
    id = 2,
    name = "Stage 2: Twin Reef & Fog Shadows (Shuang Jiao Yin Du)",
    duration = 84,
    minSaved = 5,
    fogAlpha = 0.74,
    hasTides = false,
    hasStorm = false,
    endless = false,
    reefs = {
      { x = 690, y = 226, r = 38 },
      { x = 820, y = 492, r = 40 },
      { x = 520, y = 365, r = 30 },
    },
    spawns = {
      { at = 2,  kind = "merchant", lane = "north", sm = 1.0 },
      { at = 8,  kind = "stealth",  lane = "south", sm = 1.0 },
      { at = 15, kind = "fisher",   lane = "south", sm = 1.0 },
      { at = 21, kind = "raider",   lane = "north", sm = 1.0 },
      { at = 28, kind = "merchant", lane = "north", sm = 1.0 },
      { at = 34, kind = "stealth",  lane = "south", sm = 1.04 },
      { at = 41, kind = "fisher",   lane = "south", sm = 1.0 },
      { at = 47, kind = "raider",   lane = "north", sm = 1.08 },
      { at = 53, kind = "merchant", lane = "north", sm = 1.0 },
      { at = 59, kind = "stealth",  lane = "north", sm = 1.0 },
      { at = 65, kind = "fisher",   lane = "south", sm = 1.0 },
      { at = 70, kind = "raider",   lane = "south", sm = 1.0 },
    },
  },
  {
    id = 3,
    name = "Stage 3: Fog Decoys & Linked Beacons (Mi Wu Yi Bing)",
    duration = 92,
    minSaved = 5,
    fogAlpha = 0.82,
    hasTides = false,
    hasStorm = false,
    endless = false,
    reefs = {
      { x = 640, y = 245, r = 34 },
      { x = 760, y = 475, r = 34 },
    },
    spawns = {
      { at = 2,  kind = "merchant", lane = "north", sm = 1.0 },
      { at = 9,  kind = "decoy",    lane = "south", sm = 1.0 },
      { at = 17, kind = "fisher",   lane = "south", sm = 1.0 },
      { at = 23, kind = "stealth",  lane = "north", sm = 1.0 },
      { at = 31, kind = "decoy",    lane = "north", sm = 1.0 },
      { at = 38, kind = "merchant", lane = "south", sm = 1.0 },
      { at = 45, kind = "decoy",    lane = "south", sm = 1.05 },
      { at = 52, kind = "stealth",  lane = "north", sm = 1.06 },
      { at = 58, kind = "merchant", lane = "north", sm = 1.0 },
      { at = 64, kind = "decoy",    lane = "north", sm = 1.05 },
      { at = 70, kind = "fisher",   lane = "south", sm = 1.0 },
      { at = 75, kind = "raider",   lane = "south", sm = 1.1 },
      { at = 80, kind = "merchant", lane = "north", sm = 1.0 },
    },
  },
  {
    id = 4,
    name = "Stage 4: Iron-Chain Sluice & Fireships (Chao Xi Duan Zha)",
    duration = 98,
    minSaved = 6,
    fogAlpha = 0.80,
    hasTides = true,
    hasStorm = false,
    endless = false,
    reefs = {
      { x = 740, y = 228, r = 34 },
      { x = 610, y = 365, r = 36 },
      { x = 810, y = 496, r = 34 },
    },
    spawns = {
      { at = 2,  kind = "merchant", lane = "north", sm = 1.0 },
      { at = 8,  kind = "fireship", lane = "south", sm = 1.0 },
      { at = 15, kind = "barge",    lane = "north", sm = 1.0 },
      { at = 22, kind = "fisher",   lane = "south", sm = 1.0 },
      { at = 29, kind = "fireship", lane = "north", sm = 1.0 },
      { at = 36, kind = "merchant", lane = "north", sm = 1.0 },
      { at = 43, kind = "stealth",  lane = "south", sm = 1.0 },
      { at = 50, kind = "merchant", lane = "south", sm = 1.0 },
      { at = 57, kind = "fireship", lane = "south", sm = 1.05 },
      { at = 60, kind = "fisher",   lane = "north", sm = 1.0 },
      { at = 64, kind = "barge",    lane = "south", sm = 1.0 },
      { at = 71, kind = "fisher",   lane = "north", sm = 1.0 },
      { at = 76, kind = "raider",   lane = "north", sm = 1.12 },
      { at = 82, kind = "merchant", lane = "north", sm = 1.0 },
      { at = 86, kind = "merchant", lane = "south", sm = 1.0 },
    },
  },
  {
    id = 5,
    name = "Stage 5: Typhoon Watch & Black Lacquer Flagship Boss",
    duration = 112,
    minSaved = 7,
    fogAlpha = 0.86,
    hasTides = true,
    hasStorm = true,
    endless = false,
    reefs = {
      { x = 660, y = 216, r = 36 },
      { x = 860, y = 360, r = 40 },
      { x = 685, y = 506, r = 36 },
    },
    spawns = {
      { at = 2,  kind = "merchant", lane = "north", sm = 1.0 },
      { at = 6,  kind = "raider",   lane = "south", sm = 1.08 },
      { at = 12, kind = "stealth",  lane = "north", sm = 1.0 },
      { at = 18, kind = "fisher",   lane = "south", sm = 1.0 },
      { at = 24, kind = "fireship", lane = "south", sm = 1.0 },
      { at = 30, kind = "merchant", lane = "north", sm = 1.0 },
      { at = 36, kind = "decoy",    lane = "south", sm = 1.0 },
      { at = 40, kind = "boss",     lane = "north", sm = 1.0 },
      { at = 48, kind = "merchant", lane = "south", sm = 1.0 },
      { at = 56, kind = "fireship", lane = "north", sm = 1.0 },
      { at = 63, kind = "fisher",   lane = "north", sm = 1.0 },
      { at = 70, kind = "stealth",  lane = "south", sm = 1.0 },
      { at = 77, kind = "merchant", lane = "south", sm = 1.0 },
      { at = 84, kind = "barge",    lane = "north", sm = 1.0 },
      { at = 91, kind = "merchant", lane = "north", sm = 1.0 },
      { at = 96, kind = "fisher",   lane = "south", sm = 1.0 },
    },
  },
  {
    id = 6,
    name = "Endless Watch (Wu Jin Shou Chao)",
    duration = 99999,
    minSaved = 0,
    fogAlpha = 0.78,
    hasTides = true,
    hasStorm = true,
    endless = true,
    reefs = {
      { x = 700, y = 224, r = 34 },
      { x = 840, y = 362, r = 36 },
      { x = 710, y = 498, r = 34 },
    },
    spawns = {},
  },
}

local game = {}
local sfx = {}
local art = {}
local fonts = {}
local stageStars = {}
local muted = false
local clockSec = 0
local drumTimer = 0

local function clamp(v, lo, hi)
  if v < lo then return lo end
  if v > hi then return hi end
  return v
end

local function roundHp(v)
  return math.floor(v * 100 + 0.5) / 100
end

local function isFriendly(kind)
  return kind == "merchant" or kind == "fisher"
end

local function tryLoadImage(path)
  local ok, img = pcall(love.graphics.newImage, path)
  if ok then return img end
  return nil
end

local function buildTone(freqStart, freqEnd, dur, amp, waveType)
  local rate = 22050
  local count = math.floor(rate * dur)
  local sd = love.sound.newSoundData(count, rate, 16, 1)
  local phase = 0
  for i = 0, count - 1 do
    local t = i / count
    local freq = freqStart + (freqEnd - freqStart) * t
    phase = phase + (2 * math.pi * freq) / rate
    local env = (1 - t) * (1 - t)
    local sample = 0
    if waveType == "bell" then
      sample = (math.sin(phase) + 0.45 * math.sin(phase * 2.02) + 0.25 * math.sin(phase * 2.76)) * 0.55
    elseif waveType == "drum" then
      sample = math.sin(phase) * 0.85 + (math.random() * 2 - 1) * 0.18 * (1 - t)
    elseif waveType == "noise" then
      sample = (math.random() * 2 - 1) * 0.65
    else
      sample = math.sin(phase) + 0.25 * math.sin(phase * 2)
    end
    sd:setSample(i, clamp(sample * env * amp, -0.95, 0.95))
  end
  return love.audio.newSource(sd, "static")
end

local function playSfx(name)
  if muted then return end
  local src = sfx[name]
  if src then
    src:stop()
    src:play()
  end
end

local function triggerShake(dur, dx, dy)
  game.shake = math.max(game.shake, dur)
  game.shakeDirX = dx or 0
  game.shakeDirY = dy or 0
end

local function bumpCombo(basePts)
  game.comboCount = game.comboCount + 1
  if game.comboCount > game.maxCombo then game.maxCombo = game.comboCount end
  game.comboTimer = 9.0
  game.comboMult = math.min(3.0, 1.0 + math.floor(game.comboCount / 2) * 0.25)
  if game.comboMult > (game.maxComboMult or 1.0) then
    game.maxComboMult = game.comboMult
  end
  game.score = game.score + math.floor(basePts * game.comboMult + 0.5)
end

local function resetCombo()
  game.comboCount = 0
  game.comboTimer = 0
  game.comboMult = 1.0
end

-- Strictly non-overlapping 2-slot safe-lane notice queue (max 2 active, crisp 1.2s fade)
local NOTICE_LANE_X = 1104
local NOTICE_SLOT_Y = { 106, 142 }
local MAX_NOTICES = 2
local NOTICE_TTL = 1.2

local function recordEnemySunk(v)
  if (not v.alive) or isFriendly(v.kind) then return false end
  v.alive = false
  game.defeated = game.defeated + 1
  game.sunkCount = game.defeated
  if v.kind == "boss" then
    game.bossDefeated = true
  end
  return true
end

local function addNotice(text, tone, stamp)
  for _, existing in ipairs(game.notices) do
    if existing.text == text then
      existing.ttl = NOTICE_TTL
      existing.maxTtl = NOTICE_TTL
      return
    end
  end
  while #game.notices >= MAX_NOTICES do
    table.remove(game.notices, 1)
  end
  local slot = 1
  if #game.notices == 1 and game.notices[1].slot == 1 then
    slot = 2
  end
  table.insert(game.notices, {
    text = text,
    tone = tone or C.ivory,
    ttl = NOTICE_TTL,
    maxTtl = NOTICE_TTL,
    stamp = stamp or false,
    slot = slot,
    x = NOTICE_LANE_X,
    y = NOTICE_SLOT_Y[slot],
  })
end

local function addArmorShatter(x, y, count)
  for i = 1, count do
    local a = (math.pi * 2 * i) / count + math.random() * 0.35
    local spd = 75 + math.random() * 130
    local shLife = 0.85 + math.random() * 0.35
    table.insert(game.armorShards, {
      x = x + math.cos(a) * 18,
      y = y + math.sin(a) * 12,
      vx = math.cos(a) * spd,
      vy = math.sin(a) * spd - 16,
      rot = a,
      vRot = (i % 2 == 0 and 1 or -1) * (4.5 + math.random() * 4),
      w = 10 + (i % 4) * 3,
      h = 5 + (i % 3) * 2,
      life = shLife,
      maxLife = shLife,
      gilt = (i % 2 == 0),
    })
  end
  table.insert(game.phaseShockwaves, { x = x, y = y, r = 20, maxR = 260, tone = C.giltBright })
  table.insert(game.phaseShockwaves, { x = x, y = y, r = 10, maxR = 340, tone = C.vermilionG })
end

local function addParticles(x, y, count, tone)
  for i = 1, count do
    local a = (math.pi * 2 * i) / count + math.random() * 0.4
    local spd = 40 + math.random() * 95
    table.insert(game.particles, {
      x = x,
      y = y,
      vx = math.cos(a) * spd,
      vy = math.sin(a) * spd,
      size = 2 + math.random() * 3,
      life = 0.45 + math.random() * 0.35,
      maxLife = 0.8,
      tone = tone or C.giltBright,
    })
  end
end

local function getBeamParams()
  local lowScale = game.oil <= 5 and 0.52 or (game.oil <= 18 and 0.78 or 1.0)
  if game.beamMode == "wide" then
    return 0.41, 690 * lowScale, 4.4
  end
  return 0.175, 1030 * lowScale, 1.15
end

local function isPointInBeam(x, y)
  if game.beaconActive > 0 then return true end
  local dx = x - TOWER_X
  local dy = y - TOWER_Y
  local dist = math.sqrt(dx * dx + dy * dy)
  local halfA, range = getBeamParams()
  if dist > range then return false end
  local a = math.atan2(dy, dx)
  local diff = a - game.beamAngle
  while diff > math.pi do diff = diff - math.pi * 2 end
  while diff < -math.pi do diff = diff + math.pi * 2 end
  return math.abs(diff) <= halfA
end

local function startStage(stageIdx)
  local stage = STAGES[stageIdx] or STAGES[1]
  game = {
    stageIdx = stageIdx,
    stage = stage,
    phase = "playing",
    elapsed = 0,
    remaining = stage.duration,
    fortressHp = 100,
    oil = 100,
    beamAngle = 0,
    targetAngle = 0,
    beamMode = "narrow",
    gates = { north = true, south = true },
    gateShutter = { north = 0, south = 0 },
    gateChainLock = { north = 0, south = 0 },
    gateChainCd = { north = 0, south = 0 },
    arrows = 6,
    maxArrows = 6,
    arrowRegen = 0,
    crossbowCd = 0,
    beaconActive = 0,
    northBeaconSec = 0,
    southBeaconSec = 0,
    beaconLinkSec = 0,
    beaconCd = 0,
    beaconWaveR = 0,
    beaconWaveOn = false,
    bellCd = 0,
    bellRadius = 0,
    bellActive = false,
    tideLane = stage.hasTides and "north" or "calm",
    tideTimer = 16,
    score = 0,
    comboCount = 0,
    maxCombo = 0,
    comboTimer = 0,
    comboMult = 1.0,
    maxComboMult = 1.0,
    stars = 0,
    saved = 0,
    defeated = 0,
    sunkCount = 0,
    friendlyLost = 0,
    bossSpawned = false,
    bossDefeated = false,
    triumphStamp = 0,
    nextSpawn = 1,
    endlessWave = 0,
    nextEndlessAt = 2.0,
    nextId = 1,
    shake = 0,
    shakeDirX = 0,
    shakeDirY = 0,
    hitStop = 0,
    vessels = {},
    bolts = {},
    particles = {},
    armorShards = {},
    phaseShockwaves = {},
    notices = {},
  }
  addNotice("Watchtower Lit: " .. stage.name, C.giltBright)
end

local function spawnVessel(kind, lane, sm)
  local speeds = { merchant = 58, fisher = 68, raider = 86, decoy = 65, barge = 52, stealth = 70, fireship = 96, boss = 36 }
  local hps = { merchant = 1, fisher = 1, raider = 1, decoy = 1, barge = 2.35, stealth = 1.35, fireship = 1.35, boss = 5.4 }
  local yBase = (kind == "boss") and TOWER_Y or (lane == "north" and NORTH_GATE_Y or SOUTH_GATE_Y)
  game.nextId = game.nextId + 1
  local v = {
    id = game.nextId,
    kind = kind,
    lane = lane,
    x = (kind == "boss") and (WORLD_W + 58) or (WORLD_W + 34),
    y = yBase,
    heading = 0,
    baseSpeed = (speeds[kind] or 65) * (sm or 1),
    hp = hps[kind] or 1,
    maxHp = hps[kind] or 1,
    disguised = (kind == "decoy"),
    stealthed = (kind == "stealth"),
    unlitSec = 0,
    armorBreak = 0,
    revealed = (kind == "boss"),
    litNow = false,
    scrutiny = 0,
    bellHold = 0,
    stalled = false,
    ramCd = 1.4,
    hitFlash = 0,
    wake = {},
    alive = true,
  }
  if kind == "boss" then
    v.bossPhase = 1
    v.bossArmorHp = 4.05
    v.bossMaxArmorHp = 4.05
    v.bossCharge = 0
    v.bossChargeDur = 3.8
    v.bossAttackCd = 2.2
    v.bossStun = 0
    game.bossSpawned = true
    playSfx("boss")
    triggerShake(0.32, -1, 0)
    addNotice("BLACK LACQUER FLAGSHIP BOSS!", C.vermilionG, true, WORLD_W * 0.55, 138)
  elseif kind == "fireship" then
    playSfx("drum")
    addNotice("FIRESHIP INCOMING!", C.vermilionG, true, WORLD_W - 210, yBase - 24)
  end
  table.insert(game.vessels, v)
end

local function unmaskDecoy(v)
  if not v.disguised then return end
  v.disguised = false
  v.revealed = true
  v.armorBreak = math.max(v.armorBreak, 1.8)
  v.baseSpeed = math.max(v.baseSpeed, 78)
  bumpCombo(65)
  playSfx("bell")
  addParticles(v.x, v.y, 12, C.vermilionG)
  addNotice("DECOY UNMASKED!", C.vermilionG, true, v.x, v.y - 26)
end

local function interruptBossCharge(boss)
  if not boss.bossCharge or boss.bossCharge <= 0 then return end
  boss.bossCharge = 0
  boss.bossStun = 2.4
  boss.bossAttackCd = (boss.bossPhase == 2) and 7.6 or 9.6
  boss.hitFlash = 0.35
  game.oil = math.min(100, game.oil + 10)
  bumpCombo(300)
  game.hitStop = math.max(game.hitStop, 0.08)
  triggerShake(0.26, 1, -0.3)
  playSfx("bell")
  addParticles(boss.x - 18, boss.y, 24, C.giltBright)
  addNotice("CHARGE INTERRUPTED!", C.giltBright, true, boss.x, boss.y - 48)
end

local function toggleGate(lane)
  game.gates[lane] = not game.gates[lane]
  playSfx("gate")
  triggerShake(0.1, game.gates[lane] and 0 or -0.6, 0.3)
  local gy = lane == "north" and NORTH_GATE_Y or SOUTH_GATE_Y
  addParticles(WALL_X + 6, gy, 12, C.ivory)
  if (not game.gates[lane]) and game.gateChainCd[lane] <= 0 then
    game.gateChainLock[lane] = 3.8
    game.gateChainCd[lane] = 5.5
    addParticles(WALL_X + 12, gy, 10, C.giltBright)
    addNotice("IRON CHAIN LOCK!", C.vermilionG, true, WALL_X + 95, gy - 20)
  else
    if game.gates[lane] then game.gateChainLock[lane] = 0 end
    local label = lane == "north" and "North Watergate" or "South Watergate"
    addNotice(label .. ": " .. (game.gates[lane] and "OPEN" or "CLOSED"),
      game.gates[lane] and C.malachiteG or C.vermilionG)
  end
end

local function triggerBeacon(which)
  local nLit = game.northBeaconSec > 0
  local sLit = game.southBeaconSec > 0
  if nLit and sLit then
    addNotice("Linked Beacons already roaring!", C.giltBright)
    return
  end

  -- Second adjacent beacon triggers Linked Beacon Arc synergy!
  if nLit or sLit then
    local target = which or (nLit and "south" or "north")
    if (target == "north" and nLit) or (target == "south" and sLit) then
      addNotice("Ignite the opposite beacon to link!", C.giltBright)
      return
    end
    if game.oil < 14 then
      addNotice("Need 14 Oil to Link Beacons", C.vermilionG)
      return
    end
    game.oil = game.oil - 14
    game.northBeaconSec = math.max(game.northBeaconSec, 7.2)
    game.southBeaconSec = math.max(game.southBeaconSec, 7.2)
    game.beaconActive = math.max(game.beaconActive, 7.2)
    game.beaconLinkSec = 7.2
    game.beaconCd = math.max(game.beaconCd, 11.5)
    game.beaconWaveOn = true
    game.beaconWaveR = 34
    triggerShake(0.24, 0, -1)
    playSfx("beacon")
    addParticles(BEACON_N.x, BEACON_N.y, 22, C.giltBright)
    addParticles(BEACON_S.x, BEACON_S.y, 22, C.vermilionG)
    addNotice("LINKED BEACONS! FIRE RATE UP!", C.giltBright, true, WORLD_W * 0.48, 132)
    for _, v in ipairs(game.vessels) do
      if v.alive then
        v.revealed = true
        v.litNow = true
        v.stealthed = false
        v.unlitSec = 0
        if not isFriendly(v.kind) then v.armorBreak = math.max(v.armorBreak, 3.0) end
        if v.disguised then unmaskDecoy(v) end
        if v.kind == "boss" and v.bossCharge and v.bossCharge > 0 then interruptBossCharge(v) end
      end
    end
    return
  end

  if game.beaconCd > 0 then
    addNotice("Beacon Relay cooling...", C.mist)
    return
  end
  if game.oil < 18 then
    addNotice("Not enough Lamp Oil (need 18)", C.vermilionG)
    return
  end
  local chosen = which or "north"
  game.oil = game.oil - 18
  if chosen == "north" then game.northBeaconSec = 6.8 else game.southBeaconSec = 6.8 end
  game.beaconActive = 6.8
  game.beaconCd = 10.5
  game.beaconWaveOn = true
  game.beaconWaveR = 28
  triggerShake(0.2, 0.4, -0.6)
  playSfx("beacon")
  local pos = (chosen == "north") and BEACON_N or BEACON_S
  addParticles(pos.x, pos.y, 20, C.vermilionG)
  addNotice("Beacon Lit! Press [E] again to LINK!", C.giltBright)
  for _, v in ipairs(game.vessels) do
    if v.alive then
      v.revealed = true
      v.litNow = true
      v.stealthed = false
      v.unlitSec = 0
      if not isFriendly(v.kind) then v.armorBreak = math.max(v.armorBreak, 2.2) end
      if v.disguised then unmaskDecoy(v) end
      if v.kind == "boss" and v.bossCharge and v.bossCharge > 0 then interruptBossCharge(v) end
    end
  end
end

local function triggerBell()
  if game.bellCd > 0 then
    addNotice("Alarm Bell ringing...", C.mist)
    return
  end
  game.bellCd = 8.5
  game.bellActive = true
  game.bellRadius = 26
  playSfx("bell")
  addNotice("Huanhai Bell: Friendlies Hold / Decoys Exposed", C.giltBright)
  for _, v in ipairs(game.vessels) do
    if v.alive then
      if isFriendly(v.kind) then
        v.bellHold = math.max(v.bellHold, 5.5)
      else
        v.bellHold = math.max(v.bellHold, 2.3)
        local d = math.sqrt((v.x - TOWER_X) ^ 2 + (v.y - TOWER_Y) ^ 2)
        if v.disguised and d <= 820 then unmaskDecoy(v) end
        if v.stealthed and d <= 640 then
          v.stealthed = false
          v.revealed = true
          v.unlitSec = 0
          addNotice("FOG SHADOW REVEALED!", C.giltBright, true, v.x, v.y - 24)
        end
      end
    end
  end
end

local function triggerCrossbow(clickX, clickY)
  if game.crossbowCd > 0 or game.arrows <= 0 then
    addNotice("Crossbow reloading...", C.mist)
    return
  end
  local target = nil
  if clickX and clickY then
    local bestD = 128
    for _, v in ipairs(game.vessels) do
      if v.alive and v.litNow and v.revealed and (not v.stealthed) then
        local d = math.sqrt((v.x - clickX) ^ 2 + (v.y - clickY) ^ 2)
        if d < bestD then
          bestD = d
          target = v
        end
      end
    end
  end
  if not target then
    local bestScore = 99999
    for _, v in ipairs(game.vessels) do
      if v.alive and v.litNow and v.revealed and (not v.stealthed) and (not isFriendly(v.kind)) and (not v.disguised) then
        local urgency = v.x
        if v.kind == "boss" and v.bossCharge and v.bossCharge > 0 then urgency = urgency - 1000 end
        if v.kind == "fireship" then urgency = urgency - 240 end
        if urgency < bestScore then
          bestScore = urgency
          target = v
        end
      end
    end
  end
  if not target then
    addNotice("Illuminate & reveal a hostile vessel before firing!", C.giltBright)
    return
  end
  game.arrows = game.arrows - 1
  game.crossbowCd = (game.beaconLinkSec > 0) and 0.62 or 1.05
  playSfx("crossbow")
  local critPow = (target.armorBreak > 0)
  local offsets = { { dy = 0, spd = 3.35, dmg = true }, { dy = -12, spd = 3.1, dmg = false }, { dy = 12, spd = 3.0, dmg = false } }
  for _, s in ipairs(offsets) do
    table.insert(game.bolts, {
      sx = WALL_X + 6,
      sy = TOWER_Y + s.dy * 0.5,
      tx = target.x,
      ty = target.y + s.dy,
      targetId = target.id,
      progress = 0,
      speed = s.spd,
      dealsDamage = s.dmg,
      critPowered = critPow,
    })
  end
end

local function applyBoltHit(v, critPow)
  if not v.alive then return end
  v.hitFlash = 0.24
  if isFriendly(v.kind) then
    v.alive = false
    game.friendlyLost = game.friendlyLost + 1
    game.fortressHp = math.max(0, game.fortressHp - 12)
    resetCombo()
    triggerShake(0.26, -0.7, 0.5)
    game.hitStop = 0.055
    playSfx("hit")
    addParticles(v.x, v.y, 16, C.ivory)
    addNotice("Friendly ship struck! Fortress -12", C.vermilionG)
    return
  end
  if v.disguised then unmaskDecoy(v) end
  local isCrit = critPow or v.armorBreak > 0
  local dmg = isCrit and ARMOR_BREAK_DMG or 1.0

  if v.kind == "boss" then
    local extra = 0
    if v.bossCharge and v.bossCharge > 0 and isCrit then
      interruptBossCharge(v)
      extra = 0.5
    end
    local total = roundHp(dmg + extra)
    if v.bossPhase == 1 and (v.bossArmorHp or 0) > 0 then
      v.bossArmorHp = math.max(0, roundHp(v.bossArmorHp - total))
      addParticles(v.x - 16, v.y, 16, C.giltBright)
      if v.bossArmorHp <= 0 then
        v.bossPhase = 2
        game.hitStop = 0.11
        triggerShake(0.42, 1, -0.4)
        playSfx("bell")
        playSfx("boss")
        addArmorShatter(v.x, v.y, 18)
        addParticles(v.x, v.y, 32, C.vermilionG)
        addNotice("ARMOR SHATTERED! PHASE 2!", C.vermilionG, true)
      else
        game.hitStop = 0.045
        triggerShake(0.16, 0.8, 0)
        playSfx("hit")
        addNotice("ARMOR BREAK +35%!", C.giltBright, true)
      end
      return
    end
    v.hp = math.max(0, roundHp(v.hp - total))
    if v.hp <= 0 then
      if recordEnemySunk(v) then
        game.triumphStamp = 3.6
        game.oil = math.min(100, game.oil + 25)
        bumpCombo(1200)
        game.hitStop = 0.12
        triggerShake(0.46, 1, 0)
        playSfx("boss")
        addArmorShatter(v.x, v.y, 22)
        addParticles(v.x, v.y, 40, C.vermilionG)
        addParticles(v.x, v.y, 30, C.giltBright)
        addNotice("FLAGSHIP BOSS SUNK!", C.vermilionG, true)
      end
    else
      game.hitStop = 0.05
      triggerShake(0.18, 0.9, 0)
      playSfx("hit")
      addParticles(v.x, v.y, 18, C.vermilionG)
      addNotice("ARMOR BREAK CRIT!", C.vermilionG, true)
    end
    return
  end

  v.hp = roundHp(v.hp - dmg)
  if v.hp <= 0 then
    if recordEnemySunk(v) then
      local pts = (v.kind == "barge" and 240) or (v.kind == "fireship" and 210) or (v.kind == "stealth" and 190) or 130
      local oilGain = (v.kind == "barge" and 9) or ((v.kind == "stealth" or v.kind == "fireship") and 7) or 5
      game.oil = math.min(100, game.oil + oilGain)
      bumpCombo(pts)
      triggerShake(0.22, 0.9, 0)
      game.hitStop = 0.055
      playSfx("sunk")
      addParticles(v.x, v.y, 20, C.vermilionG)
      addParticles(v.x, v.y, 12, C.giltBright)
      addNotice(isCrit and "ARMOR BREAK! SUNK!" or "Raider Sunk!", C.vermilionG, isCrit)
    end
  else
    triggerShake(0.14, 0.65, 0)
    game.hitStop = 0.035
    playSfx("hit")
    addParticles(v.x, v.y, 12, C.giltBright)
    addNotice("ARMOR CRACKED!", C.giltBright, isCrit)
  end
end

function love.load()
  math.randomseed(os.time())
  fonts.title = love.graphics.newFont(36)
  fonts.head = love.graphics.newFont(20)
  fonts.body = love.graphics.newFont(14)
  fonts.small = love.graphics.newFont(12)

  art.cover = tryLoadImage("art/cover_16x9.png")
  art.mapBg = tryLoadImage("art/fortress_map_bg.png")
  art.merchant = tryLoadImage("art/merchant_junk.png")
  art.raider = tryLoadImage("art/raider_skiff.png")
  art.beacon = tryLoadImage("art/beacon_tower.png")

  sfx.gate = buildTone(125, 55, 0.26, 0.35, "sine")
  sfx.crossbow = buildTone(360, 120, 0.14, 0.30, "sine")
  sfx.bell = buildTone(420, 415, 0.95, 0.32, "bell")
  sfx.beacon = buildTone(135, 48, 0.45, 0.45, "drum")
  sfx.saved = buildTone(440, 587, 0.40, 0.25, "sine")
  sfx.sunk = buildTone(180, 62, 0.32, 0.32, "noise")
  sfx.hit = buildTone(110, 72, 0.36, 0.35, "sine")
  sfx.drum = buildTone(118, 44, 0.28, 0.32, "drum")
  sfx.boss = buildTone(84, 48, 1.15, 0.42, "bell")

  startStage(1)
  game.phase = "title"
end

function love.update(dt)
  dt = math.min(dt, 0.05)
  clockSec = clockSec + dt

  if game.phase == "title" then
    game.beamAngle = math.sin(clockSec * 0.5) * 0.55
    return
  end
  if game.phase ~= "playing" then return end

  if game.hitStop > 0 then
    game.hitStop = math.max(0, game.hitStop - dt)
    game.shake = math.max(0, game.shake - dt)
    return
  end

  local aimSpeed = 1.45
  if love.keyboard.isDown("up", "w") then
    game.targetAngle = clamp(game.targetAngle - aimSpeed * dt, -1.05, 1.05)
  elseif love.keyboard.isDown("down", "s") then
    game.targetAngle = clamp(game.targetAngle + aimSpeed * dt, -1.05, 1.05)
  end
  local joys = love.joystick.getJoysticks()
  if joys[1] then
    local ay = joys[1]:getGamepadAxis("lefty")
    if math.abs(ay) > 0.2 then
      game.targetAngle = clamp(game.targetAngle + ay * aimSpeed * dt, -1.05, 1.05)
    end
  end

  game.beamAngle = game.beamAngle + (game.targetAngle - game.beamAngle) * math.min(1, dt * 11)
  local linkRec = (game.beaconLinkSec > 0) and 2.2 or 1.0
  for _, lane in ipairs({ "north", "south" }) do
    local target = game.gates[lane] and 0 or 1
    game.gateShutter[lane] = game.gateShutter[lane] + (target - game.gateShutter[lane]) * math.min(1, dt * 10)
    game.gateChainLock[lane] = math.max(0, game.gateChainLock[lane] - dt)
    game.gateChainCd[lane] = math.max(0, game.gateChainCd[lane] - dt * linkRec)
  end

  game.elapsed = game.elapsed + dt
  if not game.stage.endless then
    game.remaining = math.max(0, game.stage.duration - game.elapsed)
  else
    game.remaining = game.elapsed
  end

  game.crossbowCd = math.max(0, game.crossbowCd - dt)
  game.northBeaconSec = math.max(0, game.northBeaconSec - dt)
  game.southBeaconSec = math.max(0, game.southBeaconSec - dt)
  game.beaconActive = math.max(0, math.max(game.beaconActive - dt, game.northBeaconSec, game.southBeaconSec))
  game.beaconLinkSec = math.max(0, game.beaconLinkSec - dt)
  game.beaconCd = math.max(0, game.beaconCd - dt)
  game.bellCd = math.max(0, game.bellCd - dt * linkRec)
  game.shake = math.max(0, game.shake - dt)
  game.triumphStamp = math.max(0, game.triumphStamp - dt)

  if game.comboCount > 0 then
    game.comboTimer = math.max(0, game.comboTimer - dt)
    if game.comboTimer <= 0 then resetCombo() end
  end

  if game.arrows < game.maxArrows then
    game.arrowRegen = game.arrowRegen + dt * ((game.beaconLinkSec > 0) and 2.0 or 1.0)
    if game.arrowRegen >= 3.2 then
      game.arrowRegen = game.arrowRegen - 3.2
      game.arrows = game.arrows + 1
    end
  end

  local _, _, burn = getBeamParams()
  game.oil = clamp(game.oil + (1.45 - burn) * dt, 0, 100)

  if game.bellActive then
    game.bellRadius = game.bellRadius + 760 * dt
    if game.bellRadius > 1180 then game.bellActive = false end
  end
  if game.beaconWaveOn then
    game.beaconWaveR = game.beaconWaveR + 980 * dt
    if game.beaconWaveR > 1420 then game.beaconWaveOn = false end
  end

  if game.stage.hasTides then
    game.tideTimer = game.tideTimer - dt
    if game.tideTimer <= 0 then
      game.tideTimer = 15.5
      game.tideLane = game.tideLane == "north" and "south" or "north"
      addNotice("Tide Surge shifted to " .. game.tideLane .. " gate", C.giltBright)
    end
  end

  if game.stage.endless then
    if game.elapsed >= game.nextEndlessAt then
      game.endlessWave = game.endlessWave + 1
      local lane = (game.endlessWave % 2 == 0) and "north" or "south"
      local roll = game.endlessWave % 9
      local bossAlreadyAlive = false
      for _, v in ipairs(game.vessels) do
        if v.alive and v.kind == "boss" then bossAlreadyAlive = true break end
      end
      local kind = "raider"
      if game.endlessWave % 16 == 0 and (not bossAlreadyAlive) then kind = "boss"
      elseif roll == 1 or roll == 5 then kind = "merchant"
      elseif roll == 3 and game.endlessWave >= 3 then kind = "stealth"
      elseif roll == 4 and game.endlessWave >= 5 then kind = "decoy"
      elseif roll == 7 and game.endlessWave >= 4 then kind = "fireship"
      elseif roll == 8 and game.endlessWave >= 7 then kind = "barge" end
      spawnVessel(kind, lane, math.min(1.45, 0.96 + game.endlessWave * 0.024))
      game.nextEndlessAt = game.elapsed + math.max(3.1, 6.2 - game.endlessWave * 0.13)
    end
  else
    while game.nextSpawn <= #game.stage.spawns and game.elapsed >= game.stage.spawns[game.nextSpawn].at do
      local sp = game.stage.spawns[game.nextSpawn]
      spawnVessel(sp.kind, sp.lane, sp.sm)
      game.nextSpawn = game.nextSpawn + 1
    end
  end

  -- Urgent war-drum pulse (accelerates in Boss Phase 2!)
  local hasBoss, hasBossP2, hasFire = false, false, false
  for _, v in ipairs(game.vessels) do
    if v.alive and v.kind == "boss" then
      hasBoss = true
      if v.bossPhase == 2 then hasBossP2 = true end
    end
    if v.alive and v.kind == "fireship" then hasFire = true end
  end
  if hasBoss or hasFire then
    drumTimer = drumTimer - dt
    if drumTimer <= 0 then
      playSfx("drum")
      drumTimer = hasBossP2 and 0.26 or (hasBoss and 0.42 or 0.65)
    end
  end

  local aliveList = {}
  for _, v in ipairs(game.vessels) do
    if v.alive then
      v.bellHold = math.max(0, v.bellHold - dt)
      v.hitFlash = math.max(0, v.hitFlash - dt)
      v.armorBreak = math.max(0, v.armorBreak - dt)
      v.litNow = isPointInBeam(v.x, v.y)

      if v.litNow then
        v.unlitSec = 0
        v.revealed = true
        if v.stealthed then
          v.stealthed = false
          addParticles(v.x, v.y, 10, C.giltBright)
          addNotice("REVEALED! ARMOR BREAK!", C.giltBright, true, v.x, v.y - 26)
        end
        if v.disguised then
          v.scrutiny = v.scrutiny + dt
          if v.scrutiny >= 1.05 then unmaskDecoy(v) end
        end
        if (not isFriendly(v.kind)) and (not v.disguised) then
          v.armorBreak = math.max(v.armorBreak, 1.15)
        end
      elseif v.kind == "stealth" then
        v.unlitSec = v.unlitSec + dt
        if v.unlitSec >= 1.2 then
          v.stealthed = true
          v.revealed = false
        end
      end

      -- Fireship blazing spark fountain & Boss Phase 2 exposed furnace embers
      if v.kind == "fireship" and math.random() < dt * 26 then
        table.insert(game.particles, {
          x = v.x + (math.random() < 0.5 and 20 or -12),
          y = v.y + (math.random() * 14 - 7),
          vx = 24 + math.random() * 48,
          vy = -26 + math.random() * 40,
          size = 2.4 + math.random() * 1.8,
          life = 0.44,
          maxLife = 0.44,
          tone = math.random() < 0.5 and C.vermilionG or C.giltBright,
        })
      end
      if v.kind == "boss" and v.bossPhase == 2 and math.random() < dt * 20 then
        table.insert(game.particles, {
          x = v.x + (math.random() * 34 - 17),
          y = v.y + (math.random() * 24 - 12),
          vx = 14 + math.random() * 28,
          vy = -34 - math.random() * 24,
          size = 2.6 + math.random() * 1.6,
          life = 0.52,
          maxLife = 0.52,
          tone = math.random() < 0.35 and C.giltBright or C.vermilionG,
        })
      end

      if v.kind == "boss" then
        local slow = (v.armorBreak > 0) and ARMOR_BREAK_SLOW or 1.0
        local siegeX = (v.bossPhase == 2) and 785 or 845
        v.bossStun = math.max(0, (v.bossStun or 0) - dt)
        if v.x > siegeX then v.x = v.x - v.baseSpeed * slow * dt end
        local desiredY = TOWER_Y + math.sin(game.elapsed * ((v.bossPhase == 2) and 0.62 or 0.42)) * ((v.bossPhase == 2) and 155 or 120)
        local vy = clamp((desiredY - v.y) * 1.15, -56, 56) * slow * ((v.bossStun > 0) and 0.25 or 1.0)
        v.y = clamp(v.y + vy * dt, 160, WORLD_H - 160)
        local lastBw = v.wake[#v.wake]
        if (not lastBw) or math.sqrt((v.x - lastBw.x) ^ 2 + (v.y - lastBw.y) ^ 2) >= 16 then
          table.insert(v.wake, { x = v.x + 48, y = v.y })
          if #v.wake > 10 then table.remove(v.wake, 1) end
        end
        if v.bossStun <= 0 and v.x <= 930 then
          if (v.bossCharge or 0) > 0 then
            v.bossCharge = v.bossCharge + dt
            if v.bossCharge >= (v.bossChargeDur or 3.6) then
              v.bossCharge = 0
              v.bossAttackCd = (v.bossPhase == 2) and 7.8 or 10.2
              game.fortressHp = math.max(0, game.fortressHp - 22)
              resetCombo()
              triggerShake(0.38, -1, 0)
              playSfx("boss")
              addParticles(WALL_X + 14, TOWER_Y, 26, C.vermilionG)
              addNotice("FLAGSHIP CANNON HIT -22!", C.vermilionG, true, WALL_X + 120, TOWER_Y - 30)
            end
          else
            v.bossAttackCd = math.max(0, (v.bossAttackCd or 6) - dt)
            if v.bossAttackCd <= 0 then
              v.bossChargeDur = (v.bossPhase == 2) and 3.2 or 3.7
              v.bossCharge = 0.01
              playSfx("bell")
              addNotice("BOSS CHARGING! SHOOT OR BEACON!", C.vermilionG, true, v.x, v.y - 50)
            end
          end
        end
      else
        local targetY = v.lane == "north" and NORTH_GATE_Y or SOUTH_GATE_Y
        local gateOpen = game.gates[v.lane]
        local tideMul = (game.stage.hasTides and game.tideLane == v.lane) and 1.32 or 1.0
        local abSlow = ((not isFriendly(v.kind)) and v.armorBreak > 0) and ARMOR_BREAK_SLOW or 1.0
        local speed = v.baseSpeed * tideMul * abSlow
        if not isFriendly(v.kind) and v.bellHold > 0 then speed = speed * 0.42 end

        local steerY = (targetY - v.y) * 0.65
        local dodgeLit = false
        for _, rf in ipairs(game.stage.reefs) do
          local dx, dy = v.x - rf.x, v.y - rf.y
          local d = math.sqrt(dx * dx + dy * dy)
          if d < rf.r + 64 and v.x > rf.x - 16 then
            if isFriendly(v.kind) then
              if v.litNow or game.beaconActive > 0 or v.bellHold > 0 then
                steerY = steerY + (dy >= 0 and 165 or -165)
                dodgeLit = true
              elseif d < rf.r + 13 then
                v.alive = false
                game.friendlyLost = game.friendlyLost + 1
                game.fortressHp = math.max(0, game.fortressHp - 10)
                resetCombo()
                playSfx("hit")
                addNotice("Friendly struck unlit reef! -10", C.vermilionG)
              end
            elseif d < rf.r + 46 then
              steerY = steerY + (dy >= 0 and 95 or -95)
            end
          end
        end

        if v.alive then
          local holdBell = isFriendly(v.kind) and v.bellHold > 0 and (not gateOpen or v.x < 395)
          if holdBell and v.x <= 385 then
            v.stalled = false
          elseif v.x <= WALL_X + 26 and not gateOpen then
            if v.kind == "fireship" then
              if recordEnemySunk(v) then
                if game.gateChainLock[v.lane] > 0 then
                  game.oil = math.min(100, game.oil + 6)
                  bumpCombo(200)
                  game.hitStop = 0.06
                  triggerShake(0.24, -1, 0)
                  playSfx("bell")
                  addParticles(WALL_X + 16, v.y, 24, C.giltBright)
                  addNotice("CHAIN BLOCK! 0 DMG!", C.giltBright, true)
                else
                  game.fortressHp = math.max(0, game.fortressHp - 8)
                  triggerShake(0.2, -0.8, 0)
                  playSfx("hit")
                  addNotice("Gate Shielded Fireship -8", C.vermilionG)
                end
              end
            else
              v.x = WALL_X + 26
              v.stalled = true
              v.ramCd = v.ramCd - dt
              if v.ramCd <= 0 then
                if not isFriendly(v.kind) then
                  local dmg = v.kind == "barge" and 9 or 5
                  v.ramCd = 2.5
                  game.fortressHp = math.max(0, game.fortressHp - dmg)
                  triggerShake(0.14, -0.7, 0)
                  playSfx("hit")
                  addNotice("Raider ramming closed gate! -" .. dmg, C.vermilionG)
                else
                  v.ramCd = 3.2
                  addNotice("Merchant waiting outside closed gate!", C.giltBright)
                end
              end
            end
          else
            v.stalled = false
            local maxVy = dodgeLit and 98 or 78
            local vy = clamp(steerY, -maxVy, maxVy)
            v.x = v.x - speed * dt
            v.y = clamp(v.y + vy * dt, 98, WORLD_H - 98)
            local wantH = clamp(math.atan2(-vy, math.max(18, speed)), -0.42, 0.42)
            v.heading = v.heading + (wantH - v.heading) * math.min(1, dt * 6.5)
            local lastW = v.wake[#v.wake]
            if (not lastW) or math.sqrt((v.x - lastW.x) ^ 2 + (v.y - lastW.y) ^ 2) >= 16 then
              table.insert(v.wake, { x = v.x + 20, y = v.y })
              if #v.wake > 8 then table.remove(v.wake, 1) end
            end
          end

          if v.alive and v.x <= WALL_X - 8 and gateOpen then
            v.alive = false
            if isFriendly(v.kind) then
              local oilGain = (v.kind == "merchant") and 18 or 13
              local pts = (v.kind == "merchant") and 160 or 125
              game.saved = game.saved + 1
              game.oil = math.min(100, game.oil + oilGain)
              bumpCombo(pts)
              if game.stage.endless then
                game.fortressHp = math.min(100, game.fortressHp + 3)
              end
              playSfx("saved")
              addParticles(WALL_X - 10, v.y, 12, C.malachiteG)
              addNotice(string.format("%s Safe in Harbor! +%d Oil",
                v.kind == "merchant" and "Merchant" or "Fisher", oilGain), C.malachiteG)
            else
              local dmg = (v.kind == "barge" and 30) or (v.kind == "fireship" and 28) or 22
              game.fortressHp = math.max(0, game.fortressHp - dmg)
              resetCombo()
              triggerShake(0.32, -1, 0)
              playSfx("hit")
              addParticles(WALL_X - 6, v.y, 20, C.vermilionG)
              addNotice("Enemy Breached Watergate! -" .. dmg, C.vermilionG)
            end
          end
        end
      end
    end
    if v.alive then table.insert(aliveList, v) end
  end
  game.vessels = aliveList

  local nextBolts = {}
  for _, b in ipairs(game.bolts) do
    local tracked = nil
    for _, v in ipairs(game.vessels) do
      if v.id == b.targetId and v.alive then tracked = v break end
    end
    if tracked then b.tx, b.ty = tracked.x, tracked.y end
    b.progress = b.progress + b.speed * dt
    if b.progress >= 1 then
      if tracked and b.dealsDamage then applyBoltHit(tracked, b.critPowered) end
    else
      table.insert(nextBolts, b)
    end
  end
  game.bolts = nextBolts

  -- Re-filter dead vessels killed by bolts on this tick & recompute live Boss status
  local postBoltVessels = {}
  local bossAliveNow = false
  for _, v in ipairs(game.vessels) do
    if v.alive then
      table.insert(postBoltVessels, v)
      if v.kind == "boss" then bossAliveNow = true end
    end
  end
  game.vessels = postBoltVessels

  local nextParticles = {}
  for _, p in ipairs(game.particles) do
    p.x = p.x + p.vx * dt
    p.y = p.y + p.vy * dt
    p.life = p.life - dt
    if p.life > 0 then table.insert(nextParticles, p) end
  end
  game.particles = nextParticles

  local nextShards = {}
  for _, sh in ipairs(game.armorShards) do
    sh.x = sh.x + sh.vx * dt
    sh.y = sh.y + sh.vy * dt
    sh.vy = sh.vy + 120 * dt
    sh.rot = sh.rot + sh.vRot * dt
    sh.life = sh.life - dt
    if sh.life > 0 then table.insert(nextShards, sh) end
  end
  game.armorShards = nextShards

  local nextWaves = {}
  for _, sw in ipairs(game.phaseShockwaves) do
    sw.r = sw.r + 560 * dt
    if sw.r < sw.maxR then table.insert(nextWaves, sw) end
  end
  game.phaseShockwaves = nextWaves

  local nextNotices = {}
  for _, n in ipairs(game.notices) do
    n.ttl = n.ttl - dt
    if n.ttl > 0 then table.insert(nextNotices, n) end
  end
  game.notices = nextNotices

  if game.fortressHp <= 0 then
    game.fortressHp = 0
    game.stars = 0
    game.phase = "defeat"
  elseif not game.stage.endless then
    local stageHasBoss = false
    for _, sp in ipairs(game.stage.spawns) do
      if sp.kind == "boss" then stageHasBoss = true break end
    end
    local bossCleared = (not stageHasBoss) or (game.bossDefeated and not bossAliveNow and game.sunkCount >= 1)
    local cleared = (game.nextSpawn > #game.stage.spawns and #game.vessels == 0 and game.elapsed > 10)
    if (game.remaining <= 0 or cleared) and not bossAliveNow then
      if game.saved >= game.stage.minSaved and bossCleared then
        game.phase = "victory"
        game.score = game.score + math.floor(game.fortressHp * 6 + game.oil * 2 + game.maxCombo * 30 + 0.5)
        if game.fortressHp >= 85 and game.friendlyLost == 0 then game.stars = 3
        elseif game.fortressHp >= 55 then game.stars = 2
        else game.stars = 1 end
        stageStars[game.stage.id] = math.max(stageStars[game.stage.id] or 0, game.stars)
      elseif (game.remaining <= 0 or cleared) and ((not stageHasBoss) or game.bossDefeated) then
        game.stars = 0
        game.phase = "defeat"
      end
    end
  end
end

local STAGE_SHORT_NAMES = {
  "Ch.1 First Beacon",
  "Ch.2 Twin Reef",
  "Ch.3 Fog Decoys",
  "Ch.4 Iron Chain",
  "Ch.5 Typhoon Boss",
  "6: Endless Watch",
}

local UI = {
  topMute  = { x = 1002, y = 6, w = 84, h = 34 },
  topPause = { x = 1094, y = 6, w = 86, h = 34 },
  topQuit  = { x = 1188, y = 6, w = 78, h = 34 },
  botCmds = {
    { id = "beam",   x = 14,   y = 666, w = 202, h = 50 },
    { id = "ngate",  x = 224,  y = 666, w = 202, h = 50 },
    { id = "sgate",  x = 434,  y = 666, w = 202, h = 50 },
    { id = "salvo",  x = 644,  y = 666, w = 202, h = 50 },
    { id = "bell",   x = 854,  y = 666, w = 202, h = 50 },
    { id = "beacon", x = 1064, y = 666, w = 202, h = 50 },
  },
  titleStages = {},
  titleStart = { x = 350, y = 424, w = 260, h = 48 },
  titleMute  = { x = 626, y = 424, w = 136, h = 48 },
  titleQuit  = { x = 778, y = 424, w = 152, h = 48 },
  pauseResume  = { x = 256, y = 376, w = 180, h = 48 },
  pauseRestart = { x = 452, y = 376, w = 180, h = 48 },
  pauseTitle   = { x = 648, y = 376, w = 184, h = 48 },
  pauseQuit    = { x = 848, y = 376, w = 176, h = 48 },
  endNext  = { x = 326, y = 398, w = 240, h = 48 },
  endTitle = { x = 582, y = 398, w = 190, h = 48 },
  endQuit  = { x = 788, y = 398, w = 166, h = 48 },
}
for i = 1, 6 do
  UI.titleStages[i] = { x = 212 + (i - 1) * 144, y = 326, w = 136, h = 72 }
end

local function hitRect(wx, wy, r)
  return wx >= r.x and wx <= (r.x + r.w) and wy >= r.y and wy <= (r.y + r.h)
end

local function toggleBeamMode()
  game.beamMode = (game.beamMode == "narrow") and "wide" or "narrow"
  playSfx("gate")
  addNotice(game.beamMode == "wide" and "Beam: WIDE SWEEP" or "Beam: NARROW FOCUS", C.giltBright)
end

local function drawUiButton(r, label, subLabel, fillC, borderC, textC)
  local fc = fillC or C.lacquerMid
  local bc = borderC or C.gilt
  local tc = textC or C.ivory
  love.graphics.setColor(fc[1], fc[2], fc[3], fc[4] or 0.94)
  love.graphics.rectangle("fill", r.x, r.y, r.w, r.h, 3, 3)
  love.graphics.setColor(bc[1], bc[2], bc[3], bc[4] or 0.92)
  love.graphics.rectangle("line", r.x, r.y, r.w, r.h, 3, 3)
  love.graphics.setFont(fonts.small)
  if subLabel and subLabel ~= "" then
    love.graphics.setColor(tc[1], tc[2], tc[3], 1)
    love.graphics.printf(label, r.x + 6, r.y + 7, r.w - 12, "center")
    love.graphics.setColor(C.giltBright[1], C.giltBright[2], C.giltBright[3], 0.95)
    love.graphics.printf(subLabel, r.x + 6, r.y + 26, r.w - 12, "center")
  else
    love.graphics.setColor(tc[1], tc[2], tc[3], 1)
    love.graphics.printf(label, r.x + 6, r.y + math.floor((r.h - 14) * 0.5), r.w - 12, "center")
  end
end

local function screenToWorld(sx, sy)
  local w, h = love.graphics.getDimensions()
  return sx * (WORLD_W / w), sy * (WORLD_H / h)
end

function love.mousemoved(x, y)
  if game.phase ~= "playing" then return end
  local wx, wy = screenToWorld(x, y)
  if wy <= 48 or wy >= 662 then return end
  game.targetAngle = clamp(math.atan2(wy - TOWER_Y, math.max(24, wx - TOWER_X)), -1.05, 1.05)
end

function love.mousepressed(x, y, button, istouch)
  if istouch then return end
  local wx, wy = screenToWorld(x, y)
  if game.phase == "title" then
    for i = 1, 6 do
      if hitRect(wx, wy, UI.titleStages[i]) then
        startStage(i)
        return
      end
    end
    if hitRect(wx, wy, UI.titleStart) then startStage(1) return end
    if hitRect(wx, wy, UI.titleMute) then muted = not muted return end
    if hitRect(wx, wy, UI.titleQuit) then love.event.quit() return end
    return
  end
  if game.phase == "paused" then
    if hitRect(wx, wy, UI.pauseResume) then game.phase = "playing" return end
    if hitRect(wx, wy, UI.pauseRestart) then startStage(game.stageIdx) return end
    if hitRect(wx, wy, UI.pauseTitle) then game.phase = "title" return end
    if hitRect(wx, wy, UI.pauseQuit) then love.event.quit() return end
    return
  end
  if game.phase == "victory" or game.phase == "defeat" then
    if hitRect(wx, wy, UI.endNext) then
      if game.phase == "victory" then
        startStage(game.stageIdx < #STAGES and (game.stageIdx + 1) or 6)
      else
        startStage(game.stageIdx)
      end
      return
    end
    if hitRect(wx, wy, UI.endTitle) then game.phase = "title" return end
    if hitRect(wx, wy, UI.endQuit) then love.event.quit() return end
    return
  end
  if game.phase ~= "playing" then return end

  if hitRect(wx, wy, UI.topMute) then muted = not muted return end
  if hitRect(wx, wy, UI.topPause) then game.phase = "paused" return end
  if hitRect(wx, wy, UI.topQuit) then love.event.quit() return end

  for _, cmd in ipairs(UI.botCmds) do
    if hitRect(wx, wy, cmd) then
      if cmd.id == "beam" then toggleBeamMode()
      elseif cmd.id == "ngate" then toggleGate("north")
      elseif cmd.id == "sgate" then toggleGate("south")
      elseif cmd.id == "salvo" then triggerCrossbow()
      elseif cmd.id == "bell" then triggerBell()
      elseif cmd.id == "beacon" then triggerBeacon() end
      return
    end
  end

  if wy <= 48 or wy >= 662 then return end

  if button == 2 then
    toggleBeamMode()
    return
  end
  if wx <= WALL_X + 38 then
    if math.abs(wy - NORTH_GATE_Y) <= 58 then toggleGate("north") return end
    if math.abs(wy - SOUTH_GATE_Y) <= 58 then toggleGate("south") return end
    if math.sqrt((wx - BEACON_N.x) ^ 2 + (wy - BEACON_N.y) ^ 2) <= 48 then triggerBeacon("north") return end
    if math.sqrt((wx - BEACON_S.x) ^ 2 + (wy - BEACON_S.y) ^ 2) <= 48 then triggerBeacon("south") return end
  end
  triggerCrossbow(wx, wy)
end

function love.touchpressed(_, x, y)
  local wx, wy = screenToWorld(x, y)
  if game.phase == "playing" and wy > 48 and wy < 662 then
    love.mousemoved(x, y)
  end
  love.mousepressed(x, y, 1)
end

function love.touchmoved(_, x, y)
  love.mousemoved(x, y)
end

function love.keypressed(key)
  if key == "escape" then
    if game.phase == "title" or game.phase == "paused" then love.event.quit()
    else game.phase = "paused" end
    return
  end
  if key == "m" then muted = not muted return end

  if game.phase == "title" then
    if key == "return" or key == "space" then startStage(1)
    elseif key == "1" then startStage(1)
    elseif key == "2" then startStage(2)
    elseif key == "3" then startStage(3)
    elseif key == "4" then startStage(4)
    elseif key == "5" then startStage(5)
    elseif key == "6" then startStage(6) end
    return
  end
  if game.phase == "paused" then
    if key == "space" or key == "p" or key == "return" then game.phase = "playing"
    elseif key == "r" then startStage(game.stageIdx)
    elseif key == "t" then game.phase = "title" end
    return
  end
  if game.phase == "victory" then
    if key == "return" or key == "space" then startStage(game.stageIdx < #STAGES and (game.stageIdx + 1) or 6)
    elseif key == "t" then game.phase = "title" end
    return
  end
  if game.phase == "defeat" then
    if key == "return" or key == "space" or key == "r" then startStage(game.stageIdx)
    elseif key == "t" then game.phase = "title" end
    return
  end

  if key == "q" then toggleBeamMode()
  elseif key == "1" then toggleGate("north")
  elseif key == "2" then toggleGate("south")
  elseif key == "f" then triggerCrossbow()
  elseif key == "r" then triggerBell()
  elseif key == "e" then triggerBeacon()
  elseif key == "space" or key == "p" then game.phase = "paused" end
end

function love.gamepadpressed(_, button)
  if game.phase ~= "playing" then
    if button == "a" or button == "start" then
      if game.phase == "paused" then game.phase = "playing" else startStage(1) end
    elseif button == "back" then love.event.quit() end
    return
  end
  if button == "a" then triggerCrossbow()
  elseif button == "x" then toggleGate("north")
  elseif button == "b" then toggleGate("south")
  elseif button == "y" then triggerBeacon()
  elseif button == "leftshoulder" then toggleBeamMode()
  elseif button == "rightshoulder" then triggerBell()
  elseif button == "start" then game.phase = "paused" end
end

local function drawSpriteCentered(img, x, y, targetW, rot)
  local iw, ih = img:getDimensions()
  local sc = targetW / iw
  love.graphics.draw(img, x, y, rot or 0, sc, sc, iw * 0.5, ih * 0.5)
end

function love.draw()
  local w, h = love.graphics.getDimensions()
  love.graphics.push()
  love.graphics.scale(w / WORLD_W, h / WORLD_H)

  if game.shake > 0 then
    local amp = math.min(9.5, game.shake * 26)
    love.graphics.translate(
      game.shakeDirX * amp * 0.6 + math.sin(clockSec * 62) * amp * 0.7,
      game.shakeDirY * amp * 0.6 + math.cos(clockSec * 49) * amp * 0.6
    )
  end

  love.graphics.clear(C.lacquer[1], C.lacquer[2], C.lacquer[3], 1)

  if game.phase == "title" and art.cover then
    love.graphics.setColor(1, 1, 1, 1)
    local cw, ch = art.cover:getDimensions()
    love.graphics.draw(art.cover, 0, 0, 0, WORLD_W / cw, WORLD_H / ch)
    love.graphics.setColor(C.lacquer[1], C.lacquer[2], C.lacquer[3], 0.52)
    love.graphics.rectangle("fill", 0, 0, WORLD_W, WORLD_H)
  else
    if art.mapBg then
      love.graphics.setColor(1, 1, 1, 1)
      local mw, mh = art.mapBg:getDimensions()
      love.graphics.draw(art.mapBg, 0, 0, 0, WORLD_W / mw, WORLD_H / mh)
      love.graphics.setColor(C.lacquer[1], C.lacquer[2], C.lacquer[3], 0.34)
      love.graphics.rectangle("fill", WALL_X, 0, WORLD_W - WALL_X, WORLD_H)
    end

    -- Dynamic ink tide ribbons
    love.graphics.setColor(C.gilt[1], C.gilt[2], C.gilt[3], 0.12)
    for row = 0, 5 do
      local y0 = 104 + row * 102
      local pts = {}
      local shift = (clockSec * (28 + row * 6)) % 240
      for x = WALL_X + 16, WORLD_W, 48 do
        table.insert(pts, x)
        table.insert(pts, y0 + math.sin((x + shift) * 0.022 + row) * 7)
      end
      love.graphics.line(pts)
    end

    if game.stage.hasTides and game.tideLane ~= "calm" then
      local ly = game.tideLane == "north" and NORTH_GATE_Y or SOUTH_GATE_Y
      love.graphics.setColor(C.gilt[1], C.gilt[2], C.gilt[3], 0.16)
      love.graphics.rectangle("fill", WALL_X, ly - 42, WORLD_W - WALL_X, 84)
    end

    for _, rf in ipairs(game.stage.reefs) do
      love.graphics.setColor(0.14, 0.11, 0.09, 0.92)
      love.graphics.circle("fill", rf.x, rf.y, rf.r)
      love.graphics.setColor(C.ivory[1], C.ivory[2], C.ivory[3], 0.38)
      love.graphics.circle("line", rf.x, rf.y, rf.r + 7 + math.sin(clockSec * 2.5) * 4)
    end

    local halfA, range = getBeamParams()

    -- Vessels (4 hostile types + friendlies + Stage 5 Flagship Boss)
    local activeBoss = nil
    for _, v in ipairs(game.vessels) do
      if v.kind == "boss" then activeBoss = v end
      local showFriendly = isFriendly(v.kind) or v.disguised
      if v.stealthed and not v.litNow then
        love.graphics.setColor(C.mist[1], C.mist[2], C.mist[3], 0.2)
        love.graphics.ellipse("line", v.x, v.y, 26, 11)
      elseif not v.revealed and not v.litNow and v.kind ~= "boss" then
        love.graphics.setColor(0.12, 0.10, 0.09, 0.78)
        love.graphics.ellipse("fill", v.x, v.y, 24, 10)
      else
        if #v.wake >= 2 then
          local spread = (v.kind == "boss") and 18 or 7
          local wc = (v.kind == "fireship") and C.vermilionG or (showFriendly and C.ivory or C.gilt)
          for i = 2, #v.wake do
            local ratio = i / #v.wake
            local curl = math.sin(clockSec * 7 + i * 1.15 + v.id) * (3.2 * ratio)
            love.graphics.setColor(wc[1], wc[2], wc[3], 0.46 * ratio)
            love.graphics.setLineWidth((v.kind == "boss" and 2.5 or 1.4) + ratio * 1.8)
            love.graphics.line(
              v.wake[i - 1].x, v.wake[i - 1].y - spread * ratio,
              v.wake[i].x, v.wake[i].y - (spread + 3.5) * ratio + curl
            )
            love.graphics.line(
              v.wake[i - 1].x, v.wake[i - 1].y + spread * ratio,
              v.wake[i].x, v.wake[i].y + (spread + 3.5) * ratio - curl
            )
          end
          love.graphics.setLineWidth(1)
        end
        if v.kind == "fireship" then
          love.graphics.setColor(C.vermilionG[1], C.vermilionG[2], C.vermilionG[3], 0.45)
          love.graphics.circle("fill", v.x + 6, v.y, 34)
        end
        local sp = showFriendly and art.merchant or art.raider
        local sz = (v.kind == "boss" and 146) or (v.kind == "barge" and 96) or (v.kind == "fisher" and 66) or 82
        -- Dynamic sweeping oars
        local oarPairs = (v.kind == "boss" and 7) or (v.kind == "barge" and 5) or 3
        local oarLen = (v.kind == "boss" and 22) or 13
        love.graphics.setColor(C.gilt[1], C.gilt[2], C.gilt[3], 0.65)
        for oi = 0, oarPairs - 1 do
          local ox = v.x + ((oi / math.max(1, oarPairs - 1)) - 0.5) * sz * 0.54
          local sweep = math.sin(clockSec * 7.5 + v.id + oi * 0.5) * 0.45
          love.graphics.line(ox, v.y - sz * 0.14, ox + math.sin(sweep) * oarLen, v.y - sz * 0.16 - math.cos(sweep) * oarLen)
          love.graphics.line(ox, v.y + sz * 0.14, ox + math.sin(sweep) * oarLen, v.y + sz * 0.16 + math.cos(sweep) * oarLen)
        end
        if sp then
          love.graphics.setColor(1, 1, 1, (v.litNow or v.kind == "boss") and 1.0 or 0.72)
          drawSpriteCentered(sp, v.x, v.y, sz, v.heading)
        else
          love.graphics.setColor(showFriendly and C.ivory or C.vermilion)
          love.graphics.ellipse("fill", v.x, v.y, sz * 0.34, sz * 0.16)
        end
        if v.kind == "boss" and v.bossPhase == 2 then
          love.graphics.setBlendMode("add")
          love.graphics.setColor(C.vermilionG[1], C.vermilionG[2], C.vermilionG[3], 0.65)
          love.graphics.circle("fill", v.x, v.y, sz * 0.34)
          love.graphics.setColor(C.giltBright[1], C.giltBright[2], C.giltBright[3], 0.85)
          love.graphics.circle("fill", v.x, v.y, sz * 0.16)
          love.graphics.setBlendMode("alpha")
        end
        if v.armorBreak > 0 and not showFriendly then
          love.graphics.setColor(C.giltBright)
          love.graphics.circle("line", v.x, v.y, sz * 0.46)
        end
        if v.hitFlash > 0 then
          love.graphics.setColor(C.giltBright[1], C.giltBright[2], C.giltBright[3], 0.7)
          love.graphics.circle("fill", v.x, v.y, sz * 0.35)
        end
      end
    end

    -- Dynamic Sea Fog Mask (STAGES[].fogAlpha) carved by Copper-Mirror Beam & Dual Mountain Beacons
    local beaconClear = (game.beaconLinkSec > 0) and 0.72
      or (game.beaconActive > 0 and math.min(0.65, game.beaconActive * 0.22) or 0)
    local baseFog = math.max(0.14, (game.stage.fogAlpha or 0.72) - beaconClear)
    love.graphics.stencil(function()
      love.graphics.arc("fill", TOWER_X, TOWER_Y, range * 1.06, game.beamAngle - halfA * 1.24, game.beamAngle + halfA * 1.24)
      love.graphics.circle("fill", WALL_X + 20, NORTH_GATE_Y, 146)
      love.graphics.circle("fill", WALL_X + 20, SOUTH_GATE_Y, 146)
      if game.northBeaconSec > 0 then
        love.graphics.arc("fill", BEACON_N.x, BEACON_N.y, 680, -0.35, 0.78)
      end
      if game.southBeaconSec > 0 then
        love.graphics.arc("fill", BEACON_S.x, BEACON_S.y, 680, -0.78, 0.35)
      end
      if game.beaconLinkSec > 0 then
        love.graphics.ellipse("fill", WORLD_W * 0.56, TOWER_Y, 480, 260)
      end
    end, "replace", 1, false)
    love.graphics.stencil(function()
      love.graphics.arc("fill", TOWER_X, TOWER_Y, range, game.beamAngle - halfA, game.beamAngle + halfA)
      love.graphics.circle("fill", WALL_X + 20, NORTH_GATE_Y, 92)
      love.graphics.circle("fill", WALL_X + 20, SOUTH_GATE_Y, 92)
      if game.northBeaconSec > 0 then
        love.graphics.arc("fill", BEACON_N.x, BEACON_N.y, 500, -0.22, 0.62)
      end
      if game.southBeaconSec > 0 then
        love.graphics.arc("fill", BEACON_S.x, BEACON_S.y, 500, -0.62, 0.22)
      end
      if game.beaconLinkSec > 0 then
        love.graphics.ellipse("fill", WORLD_W * 0.54, TOWER_Y, 360, 190)
      end
    end, "replace", 2, true)

    local fogSpan = WORLD_W - WALL_X
    love.graphics.setStencilTest("equal", 0)
    love.graphics.setColor(C.lacquer[1], C.lacquer[2], C.lacquer[3], baseFog)
    love.graphics.rectangle("fill", WALL_X - 16, 0, fogSpan + 16, WORLD_H)
    for fi = 1, 14 do
      local fx = WALL_X + 40 + ((fi * 151 - clockSec * (13 + (fi % 4) * 5)) % fogSpan)
      local fy = 70 + ((fi * 113) % (WORLD_H - 140))
      local fr = 95 + (fi % 4) * 28
      love.graphics.setColor(C.mist[1], C.mist[2], C.mist[3], 0.14 * baseFog)
      love.graphics.circle("fill", fx, fy, fr)
    end
    love.graphics.setStencilTest("equal", 1)
    love.graphics.setColor(C.lacquer[1], C.lacquer[2], C.lacquer[3], baseFog * 0.42)
    love.graphics.rectangle("fill", WALL_X - 16, 0, fogSpan + 16, WORLD_H)
    love.graphics.setStencilTest()

    -- Additive Volumetric Copper-Mirror Cone & Dual Mountain Beacon Searchlight Sectors
    love.graphics.setBlendMode("add")
    love.graphics.setColor(C.giltBright[1], C.giltBright[2], C.giltBright[3], 0.22)
    love.graphics.arc("fill", TOWER_X, TOWER_Y, range * 0.96, game.beamAngle - halfA, game.beamAngle + halfA)
    if game.northBeaconSec > 0 then
      love.graphics.setColor(C.vermilionG[1], C.vermilionG[2], C.vermilionG[3], 0.20)
      love.graphics.arc("fill", BEACON_N.x, BEACON_N.y, 520, -0.22, 0.62)
    end
    if game.southBeaconSec > 0 then
      love.graphics.setColor(C.vermilionG[1], C.vermilionG[2], C.vermilionG[3], 0.20)
      love.graphics.arc("fill", BEACON_S.x, BEACON_S.y, 520, -0.62, 0.22)
    end
    if game.beaconActive > 0 then
      love.graphics.setColor(C.vermilion[1], C.vermilion[2], C.vermilion[3], 0.12)
      love.graphics.rectangle("fill", WALL_X, 0, WORLD_W - WALL_X, WORLD_H)
    end
    love.graphics.setBlendMode("alpha")

    -- Boss red cannon telegraph beam & dual-phase health bar
    if activeBoss then
      if (activeBoss.bossCharge or 0) > 0 then
        local pct = clamp(activeBoss.bossCharge / (activeBoss.bossChargeDur or 3.6), 0, 1)
        love.graphics.setColor(C.vermilionG[1], C.vermilionG[2], C.vermilionG[3], 0.65)
        love.graphics.setLineWidth(6 + pct * 14)
        love.graphics.line(activeBoss.x - 48, activeBoss.y, WALL_X + 8, TOWER_Y)
        love.graphics.setLineWidth(1)
        love.graphics.setColor(C.giltBright)
        love.graphics.circle("line", WALL_X + 8, TOWER_Y, 44 - pct * 18)
      end

      local bx, by, bw = 420, 56, 460
      love.graphics.setColor(C.lacquer[1], C.lacquer[2], C.lacquer[3], 0.92)
      love.graphics.rectangle("fill", bx, by, bw, 38)
      love.graphics.setColor(activeBoss.bossPhase == 2 and C.vermilionG or C.gilt)
      love.graphics.rectangle("line", bx, by, bw, 38)
      love.graphics.setFont(fonts.small)
      love.graphics.setColor(C.giltBright)
      love.graphics.print("FLAGSHIP BOSS (Phase " .. tostring(activeBoss.bossPhase) .. ")", bx + 10, by + 4)
      love.graphics.setColor(C.vermilion)
      love.graphics.rectangle("fill", bx + 10, by + 22, (bw - 20) * clamp(activeBoss.hp / activeBoss.maxHp, 0, 1), 10)
      if (activeBoss.bossArmorHp or 0) > 0 then
        love.graphics.setColor(C.gilt)
        love.graphics.rectangle("fill", bx + 10, by + 22, (bw - 20) * clamp(activeBoss.bossArmorHp / activeBoss.bossMaxArmorHp, 0, 1), 10)
      end
    end

    -- Animated Watergate Sluice Shutters + Iron-Chain Lock
    for _, g in ipairs({ { id = "north", y = NORTH_GATE_Y }, { id = "south", y = SOUTH_GATE_Y } }) do
      local shutter = game.gateShutter[g.id]
      if shutter > 0.03 then
        local leafH = 34 * shutter
        love.graphics.setColor(C.vermilionD)
        love.graphics.rectangle("fill", WALL_X - 10, g.y - 34, 14, leafH)
        love.graphics.rectangle("fill", WALL_X - 10, g.y + 34 - leafH, 14, leafH)
        love.graphics.setColor(game.gateChainLock[g.id] > 0 and C.giltBright or C.gilt)
        love.graphics.rectangle("line", WALL_X - 10, g.y - 34, 14, leafH)
        love.graphics.rectangle("line", WALL_X - 10, g.y + 34 - leafH, 14, leafH)
        if game.gateChainLock[g.id] > 0 then
          love.graphics.setLineWidth(3)
          love.graphics.line(WALL_X + 10, g.y - 36, WALL_X + 16, g.y, WALL_X + 10, g.y + 36)
          love.graphics.setLineWidth(1)
        end
      else
        love.graphics.setColor(C.malachiteG)
        love.graphics.circle("fill", WALL_X + 4, g.y - 38, 5)
        love.graphics.circle("fill", WALL_X + 4, g.y + 38, 5)
      end
    end

    -- Linked Beacon Golden Transmission Arc
    if game.beaconLinkSec > 0 then
      love.graphics.setBlendMode("add")
      love.graphics.setColor(C.vermilionG[1], C.vermilionG[2], C.vermilionG[3], 0.7)
      love.graphics.setLineWidth(7)
      love.graphics.line(BEACON_N.x, BEACON_N.y, TOWER_X, TOWER_Y, BEACON_S.x, BEACON_S.y)
      love.graphics.setColor(C.giltBright)
      love.graphics.setLineWidth(2.5)
      love.graphics.line(BEACON_N.x, BEACON_N.y, TOWER_X, TOWER_Y, BEACON_S.x, BEACON_S.y)
      love.graphics.line(BEACON_N.x, BEACON_N.y, 64, TOWER_Y, BEACON_S.x, BEACON_S.y)
      love.graphics.setLineWidth(1)
      love.graphics.setBlendMode("alpha")
    end

    -- Watchtower & Mountain Beacon Sprites
    love.graphics.setColor(1, 1, 1, 1)
    if art.beacon then
      drawSpriteCentered(art.beacon, TOWER_X, TOWER_Y, 88, 0)
      drawSpriteCentered(art.beacon, BEACON_N.x, BEACON_N.y, 64, 0)
      drawSpriteCentered(art.beacon, BEACON_S.x, BEACON_S.y, 64, 0)
    else
      love.graphics.setColor(C.gilt)
      love.graphics.circle("fill", TOWER_X, TOWER_Y, 26)
    end

    if game.bellActive then
      love.graphics.setColor(C.giltBright[1], C.giltBright[2], C.giltBright[3], math.max(0, 1 - game.bellRadius / 1180))
      love.graphics.circle("line", TOWER_X, TOWER_Y, game.bellRadius)
    end
    if game.beaconWaveOn then
      love.graphics.setColor(C.vermilionG[1], C.vermilionG[2], C.vermilionG[3], math.max(0, 1 - game.beaconWaveR / 1420))
      love.graphics.circle("line", BEACON_N.x, BEACON_N.y, game.beaconWaveR)
    end

    for _, b in ipairs(game.bolts) do
      local x = b.sx + (b.tx - b.sx) * b.progress
      local y = b.sy + (b.ty - b.sy) * b.progress
      love.graphics.setColor(b.critPowered and C.giltBright or C.vermilionG)
      love.graphics.line(x - 18, y, x, y)
      love.graphics.circle("fill", x, y, 4.4)
    end

    for _, sw in ipairs(game.phaseShockwaves) do
      local alpha = clamp(1 - sw.r / sw.maxR, 0, 1)
      love.graphics.setColor(sw.tone[1], sw.tone[2], sw.tone[3], alpha * 0.9)
      love.graphics.setLineWidth(2 + alpha * 8)
      love.graphics.circle("line", sw.x, sw.y, sw.r)
    end
    love.graphics.setLineWidth(1)

    for _, sh in ipairs(game.armorShards) do
      local alpha = clamp(sh.life / sh.maxLife, 0, 1)
      love.graphics.push()
      love.graphics.translate(sh.x, sh.y)
      love.graphics.rotate(sh.rot)
      love.graphics.setColor(C.lacquerMid[1], C.lacquerMid[2], C.lacquerMid[3], alpha)
      love.graphics.rectangle("fill", -sh.w * 0.5, -sh.h * 0.5, sh.w, sh.h)
      local border = sh.gilt and C.giltBright or C.vermilionG
      love.graphics.setColor(border[1], border[2], border[3], alpha)
      love.graphics.rectangle("line", -sh.w * 0.5, -sh.h * 0.5, sh.w, sh.h)
      love.graphics.pop()
    end

    for _, p in ipairs(game.particles) do
      love.graphics.setColor(p.tone[1], p.tone[2], p.tone[3], clamp(p.life / p.maxLife, 0, 1))
      love.graphics.circle("fill", p.x, p.y, p.size)
    end

    -- Strictly non-overlapping 2-slot safe-lane notice stamps
    love.graphics.setFont(fonts.small)
    for _, n in ipairs(game.notices) do
      local alpha = clamp(n.ttl / (n.maxTtl * 0.38), 0, 1)
      local ny = NOTICE_SLOT_Y[n.slot] or NOTICE_SLOT_Y[1]
      local textW = math.max(336, fonts.small:getWidth(n.text) + 16)
      local boxW = textW + 12
      local boxX = math.min(WORLD_W - 14 - boxW, NOTICE_LANE_X - boxW * 0.5)
      if n.stamp then
        love.graphics.setColor(C.vermilionD[1], C.vermilionD[2], C.vermilionD[3], alpha * 0.94)
        love.graphics.rectangle("fill", boxX, ny - 13, boxW, 26)
        love.graphics.setColor(C.giltBright[1], C.giltBright[2], C.giltBright[3], alpha)
        love.graphics.rectangle("line", boxX, ny - 13, boxW, 26)
        love.graphics.printf(n.text, boxX + 6, ny - 7, textW, "center")
      else
        love.graphics.setColor(C.lacquer[1], C.lacquer[2], C.lacquer[3], alpha * 0.88)
        love.graphics.rectangle("fill", boxX, ny - 12, boxW, 24)
        love.graphics.setColor(n.tone[1], n.tone[2], n.tone[3], alpha)
        love.graphics.printf(n.text, boxX + 6, ny - 7, textW, "center")
      end
    end

    -- Full-screen Triumph Stamp after defeating Stage 5 Boss
    if game.triumphStamp > 0 then
      local alpha = clamp(game.triumphStamp / 0.8, 0, 1)
      love.graphics.setColor(C.lacquer[1], C.lacquer[2], C.lacquer[3], 0.9 * alpha)
      love.graphics.rectangle("fill", WORLD_W * 0.5 - 150, WORLD_H * 0.5 - 52, 300, 104)
      love.graphics.setColor(C.vermilion[1], C.vermilion[2], C.vermilion[3], alpha)
      love.graphics.setLineWidth(4)
      love.graphics.rectangle("line", WORLD_W * 0.5 - 150, WORLD_H * 0.5 - 52, 300, 104)
      love.graphics.setLineWidth(1)
      love.graphics.setFont(fonts.head)
      love.graphics.setColor(C.giltBright[1], C.giltBright[2], C.giltBright[3], alpha)
      love.graphics.printf("YONGCHANG TRIUMPH!\nFLAGSHIP BOSS DEFEATED", WORLD_W * 0.5 - 140, WORLD_H * 0.5 - 26, 280, "center")
    end

    if game.stage.hasStorm then
      love.graphics.setColor(C.ivory[1], C.ivory[2], C.ivory[3], 0.16)
      for ri = 1, 36 do
        local rx = ((ri * 137 - clockSec * 420) % WORLD_W)
        local ry = ((ri * 89 + clockSec * 680) % WORLD_H)
        love.graphics.line(rx, ry, rx - 14, ry + 26)
      end
    end

    -- Top & bottom black-lacquer HUD bars with full clickable touch/mouse controls
    love.graphics.setColor(C.lacquer[1], C.lacquer[2], C.lacquer[3], 0.93)
    love.graphics.rectangle("fill", 0, 0, WORLD_W, 46)
    love.graphics.rectangle("fill", 0, WORLD_H - 58, WORLD_W, 58)
    love.graphics.setFont(fonts.body)
    love.graphics.setColor(C.ivory)
    local savedStr = game.stage.endless and tostring(game.saved) or (game.saved .. "/" .. game.stage.minSaved)
    love.graphics.print(
      string.format(
        "Ch.%d | HP:%d | Oil:%d | Saved:%s | Sunk:%d | Combo:%dx(%.2fx) | %ds",
        game.stage.id, math.floor(game.fortressHp), math.floor(game.oil),
        savedStr, game.sunkCount, game.comboCount, game.comboMult,
        game.stage.endless and math.floor(game.elapsed) or math.ceil(game.remaining)
      ),
      14, 14
    )
    drawUiButton(UI.topMute, muted and "[M] Muted" or "[M] Sound", nil, C.lacquerMid, C.gilt, C.ivory)
    drawUiButton(UI.topPause, "[Space] Pause", nil, C.lacquerMid, C.gilt, C.ivory)
    drawUiButton(UI.topQuit, "[Esc] Quit", nil, C.vermilionD, C.giltBright, C.ivory)

    local nGateTxt = game.gateChainLock.north > 0 and "CHAIN LOCK" or (game.gates.north and "OPEN" or "CLOSED")
    local sGateTxt = game.gateChainLock.south > 0 and "CHAIN LOCK" or (game.gates.south and "OPEN" or "CLOSED")
    local salvoTxt = game.crossbowCd > 0 and string.format("CD %.1fs", game.crossbowCd) or string.format("%d/%d Ready", game.arrows, game.maxArrows)
    local bellTxt = game.bellCd > 0 and string.format("CD %ds", math.ceil(game.bellCd)) or "Ready"
    local oneLit = (game.northBeaconSec > 0) ~= (game.southBeaconSec > 0)
    local beaconTxt = game.beaconLinkSec > 0 and string.format("Linked %ds", math.ceil(game.beaconLinkSec))
      or (oneLit and "Link 14 Oil" or (game.beaconCd > 0 and string.format("CD %ds", math.ceil(game.beaconCd)) or "18 Oil"))

    drawUiButton(UI.botCmds[1], "[Q] Beam Mode", game.beamMode == "wide" and "WIDE" or "NARROW", C.lacquerMid, C.gilt, C.ivory)
    drawUiButton(UI.botCmds[2], "[1] North Gate", nGateTxt, game.gates.north and { 0.09, 0.21, 0.14, 0.94 } or { 0.33, 0.09, 0.06, 0.94 }, game.gates.north and C.malachiteG or C.vermilionG, C.ivory)
    drawUiButton(UI.botCmds[3], "[2] South Gate", sGateTxt, game.gates.south and { 0.09, 0.21, 0.14, 0.94 } or { 0.33, 0.09, 0.06, 0.94 }, game.gates.south and C.malachiteG or C.vermilionG, C.ivory)
    drawUiButton(UI.botCmds[4], "[F] Crossbow", salvoTxt, C.lacquerMid, C.vermilionG, C.ivory)
    drawUiButton(UI.botCmds[5], "[R] Alarm Bell", bellTxt, C.lacquerMid, C.gilt, C.ivory)
    drawUiButton(UI.botCmds[6], "[E] Beacons", beaconTxt, C.lacquerMid, C.giltBright, C.ivory)
  end

  if game.phase ~= "playing" then
    love.graphics.setColor(C.lacquer[1], C.lacquer[2], C.lacquer[3], 0.90)
    love.graphics.rectangle("fill", 180, 145, 920, 430)
    love.graphics.setColor(C.gilt)
    love.graphics.rectangle("line", 180, 145, 920, 430)
    love.graphics.setColor(C.vermilion)
    love.graphics.rectangle("line", 188, 153, 904, 414)

    love.graphics.setFont(fonts.title)
    love.graphics.setColor(C.ivory)
    if game.phase == "title" then
      love.graphics.printf("BEACON OF YONGCHANG (v6.2)", 200, 178, 880, "center")
      love.graphics.setFont(fonts.body)
      love.graphics.setColor(C.gilt)
      love.graphics.printf("2026 OSGJ Watch & Guard | Dynamic Sea Fog + Linked Beacons + 4 Enemy Classes + Flagship Boss", 200, 232, 880, "center")
      love.graphics.setColor(C.ivory)
      love.graphics.printf("Select Chapter (1-5) or Endless (6) by Click/Touch or Keys [1]-[6]:", 220, 278, 840, "center")
      for i = 1, 6 do
        local st = stageStars[i] or 0
        local sub = (i <= 5) and (st > 0 and string.rep("*", st) or "Tap to Play") or "Endless"
        drawUiButton(UI.titleStages[i], STAGE_SHORT_NAMES[i], sub, C.lacquerMid, i == 6 and C.malachiteG or C.gilt, C.ivory)
      end
      drawUiButton(UI.titleStart, "Start Watch (Ch.1)", nil, C.vermilionD, C.giltBright, C.ivory)
      drawUiButton(UI.titleMute, muted and "[M] Muted" or "[M] Sound", nil, C.lacquerMid, C.gilt, C.ivory)
      drawUiButton(UI.titleQuit, "Quit (Esc)", nil, C.lacquerMid, C.vermilionG, C.ivory)
      love.graphics.setFont(fonts.small)
      love.graphics.setColor(C.mist)
      love.graphics.printf("Supports Mouse, Touch, Keyboard, and Gamepad (KTR). Double-press [E] to ignite Linked Beacons.", 210, 502, 860, "center")
    elseif game.phase == "paused" then
      love.graphics.printf("WATCH PAUSED", 200, 210, 880, "center")
      love.graphics.setFont(fonts.body)
      love.graphics.setColor(C.gilt)
      love.graphics.printf("Sea fog held in stillness. Resume defense, restart chapter, return to chapters, or quit cleanly.", 220, 282, 840, "center")
      drawUiButton(UI.pauseResume, "Resume [Space]", nil, C.vermilionD, C.giltBright, C.ivory)
      drawUiButton(UI.pauseRestart, "Restart [R]", nil, C.lacquerMid, C.gilt, C.ivory)
      drawUiButton(UI.pauseTitle, "Stages / Title [T]", nil, C.lacquerMid, C.gilt, C.ivory)
      drawUiButton(UI.pauseQuit, "Quit [Esc]", nil, C.lacquerMid, C.vermilionG, C.ivory)
    elseif game.phase == "victory" then
      local starTxt = string.rep("*", game.stars) .. string.rep("-", 3 - game.stars)
      love.graphics.printf("DAWN BREAKS - YONGCHANG SECURE! [" .. starTxt .. "]", 200, 210, 880, "center")
      love.graphics.setFont(fonts.body)
      love.graphics.setColor(C.giltBright)
      love.graphics.printf(
        string.format("Saved: %d | Sunk: %d | Max Combo: %d (%.2fx) | Score: %d", game.saved, game.sunkCount, game.maxCombo, game.maxComboMult or 1.0, game.score),
        220, 294, 840, "center"
      )
      drawUiButton(UI.endNext, game.stageIdx < #STAGES and "Next Stage [Enter]" or "Endless Watch [Enter]", nil, C.vermilionD, C.giltBright, C.ivory)
      drawUiButton(UI.endTitle, "Stage Select [T]", nil, C.lacquerMid, C.gilt, C.ivory)
      drawUiButton(UI.endQuit, "Quit [Esc]", nil, C.lacquerMid, C.vermilionG, C.ivory)
    elseif game.phase == "defeat" then
      love.graphics.printf("BEACON DIMMED - FORTRESS BREACHED", 200, 210, 880, "center")
      love.graphics.setFont(fonts.body)
      love.graphics.setColor(C.vermilionG)
      love.graphics.printf(
        string.format("Saved: %d | Sunk: %d | Max Combo: %d (%.2fx) | Score: %d", game.saved, game.sunkCount, game.maxCombo, game.maxComboMult or 1.0, game.score),
        220, 294, 840, "center"
      )
      drawUiButton(UI.endNext, "Retry Stage [Enter]", nil, C.vermilionD, C.giltBright, C.ivory)
      drawUiButton(UI.endTitle, "Stage Select [T]", nil, C.lacquerMid, C.gilt, C.ivory)
      drawUiButton(UI.endQuit, "Quit [Esc]", nil, C.lacquerMid, C.vermilionG, C.ivory)
    end
  end

  love.graphics.pop()
end
