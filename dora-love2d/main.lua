-- 《永昌烽灯 · Beacon of Yongchang》 V2 Champion Edition
-- Native LÖVE2D v11.5 (LuaJIT 2.1) edition for 2026 OSGJ Dora Open Source Community Award
-- Theme: 「守 · 望」 (Watch & Guard) — Ming Black Lacquer x Vermilion Woodblock x Burnished Gold Leaf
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
    name = "Stage 2: Twin Reef Guidance (Shuang Jiao Yin Du)",
    duration = 84,
    minSaved = 5,
    fogAlpha = 0.72,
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
      { at = 8,  kind = "raider",   lane = "south", sm = 1.0 },
      { at = 15, kind = "fisher",   lane = "south", sm = 1.0 },
      { at = 22, kind = "raider",   lane = "north", sm = 1.0 },
      { at = 29, kind = "merchant", lane = "north", sm = 1.0 },
      { at = 36, kind = "raider",   lane = "south", sm = 1.06 },
      { at = 43, kind = "fisher",   lane = "south", sm = 1.0 },
      { at = 50, kind = "raider",   lane = "north", sm = 1.08 },
      { at = 57, kind = "merchant", lane = "north", sm = 1.0 },
      { at = 64, kind = "fisher",   lane = "south", sm = 1.0 },
      { at = 70, kind = "raider",   lane = "north", sm = 1.05 },
    },
  },
  {
    id = 3,
    name = "Stage 3: Fog Decoys (Mi Wu Yi Bing)",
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
      { at = 24, kind = "raider",   lane = "north", sm = 1.0 },
      { at = 31, kind = "decoy",    lane = "north", sm = 1.0 },
      { at = 39, kind = "merchant", lane = "south", sm = 1.0 },
      { at = 46, kind = "decoy",    lane = "south", sm = 1.05 },
      { at = 53, kind = "raider",   lane = "north", sm = 1.08 },
      { at = 60, kind = "merchant", lane = "north", sm = 1.0 },
      { at = 67, kind = "decoy",    lane = "north", sm = 1.05 },
      { at = 74, kind = "fisher",   lane = "south", sm = 1.0 },
      { at = 80, kind = "merchant", lane = "north", sm = 1.0 },
    },
  },
  {
    id = 4,
    name = "Stage 4: Surge & Sluice (Chao Xi Duan Zha)",
    duration = 98,
    minSaved = 6,
    fogAlpha = 0.80,
    hasTides = true,
    hasStorm = false,
    endless = false,
    reefs = {
      { x = 740, y = 215, r = 34 },
      { x = 610, y = 365, r = 36 },
      { x = 810, y = 510, r = 34 },
    },
    spawns = {
      { at = 2,  kind = "merchant", lane = "north", sm = 1.0 },
      { at = 8,  kind = "barge",    lane = "south", sm = 1.0 },
      { at = 16, kind = "fisher",   lane = "south", sm = 1.0 },
      { at = 23, kind = "decoy",    lane = "north", sm = 1.0 },
      { at = 31, kind = "merchant", lane = "north", sm = 1.0 },
      { at = 38, kind = "barge",    lane = "north", sm = 1.0 },
      { at = 45, kind = "raider",   lane = "south", sm = 1.12 },
      { at = 52, kind = "merchant", lane = "south", sm = 1.0 },
      { at = 59, kind = "barge",    lane = "south", sm = 1.0 },
      { at = 67, kind = "fisher",   lane = "north", sm = 1.0 },
      { at = 74, kind = "raider",   lane = "north", sm = 1.12 },
      { at = 80, kind = "merchant", lane = "north", sm = 1.0 },
      { at = 85, kind = "merchant", lane = "south", sm = 1.0 },
    },
  },
  {
    id = 5,
    name = "Stage 5: Typhoon Watch (Ju Ye Shou Wang)",
    duration = 108,
    minSaved = 7,
    fogAlpha = 0.88,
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
      { at = 7,  kind = "raider",   lane = "south", sm = 1.1 },
      { at = 14, kind = "decoy",    lane = "north", sm = 1.0 },
      { at = 20, kind = "fisher",   lane = "south", sm = 1.0 },
      { at = 27, kind = "barge",    lane = "south", sm = 1.0 },
      { at = 34, kind = "merchant", lane = "north", sm = 1.0 },
      { at = 41, kind = "decoy",    lane = "south", sm = 1.08 },
      { at = 48, kind = "raider",   lane = "north", sm = 1.14 },
      { at = 55, kind = "merchant", lane = "south", sm = 1.0 },
      { at = 62, kind = "barge",    lane = "north", sm = 1.0 },
      { at = 69, kind = "fisher",   lane = "north", sm = 1.0 },
      { at = 76, kind = "raider",   lane = "south", sm = 1.14 },
      { at = 83, kind = "merchant", lane = "south", sm = 1.0 },
      { at = 90, kind = "merchant", lane = "north", sm = 1.0 },
      { at = 95, kind = "fisher",   lane = "south", sm = 1.0 },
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
local muted = false
local clockSec = 0

local function clamp(v, lo, hi)
  if v < lo then return lo end
  if v > hi then return hi end
  return v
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

local function addNotice(text, tone)
  table.insert(game.notices, { text = text, tone = tone or C.ivory, ttl = 2.0 })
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
    arrows = 6,
    maxArrows = 6,
    arrowRegen = 0,
    crossbowCd = 0,
    beaconActive = 0,
    beaconCd = 0,
    beaconWaveR = 0,
    beaconWaveOn = false,
    bellCd = 0,
    bellRadius = 0,
    bellActive = false,
    tideLane = stage.hasTides and "north" or "calm",
    tideTimer = 16,
    score = 0,
    saved = 0,
    defeated = 0,
    nextSpawn = 1,
    endlessWave = 0,
    nextEndlessAt = 2.0,
    nextId = 1,
    shake = 0,
    hitStop = 0,
    vessels = {},
    bolts = {},
    particles = {},
    notices = {},
  }
  addNotice("Watchtower Lit: " .. stage.name, C.giltBright)
end

local function spawnVessel(kind, lane, sm)
  local speeds = { merchant = 58, fisher = 68, raider = 84, decoy = 65, barge = 52 }
  local hps = { merchant = 1, fisher = 1, raider = 1, decoy = 1, barge = 2 }
  local yBase = lane == "north" and NORTH_GATE_Y or SOUTH_GATE_Y
  game.nextId = game.nextId + 1
  table.insert(game.vessels, {
    id = game.nextId,
    kind = kind,
    lane = lane,
    x = WORLD_W + 34,
    y = yBase,
    heading = 0,
    baseSpeed = (speeds[kind] or 65) * (sm or 1),
    hp = hps[kind] or 1,
    maxHp = hps[kind] or 1,
    disguised = (kind == "decoy"),
    revealed = false,
    litNow = false,
    scrutiny = 0,
    bellHold = 0,
    stalled = false,
    ramCd = 1.4,
    hitFlash = 0,
    alive = true,
  })
end

local function unmaskDecoy(v)
  if not v.disguised then return end
  v.disguised = false
  v.revealed = true
  v.baseSpeed = math.max(v.baseSpeed, 78)
  game.score = game.score + 65
  playSfx("bell")
  addParticles(v.x, v.y, 12, C.vermilionG)
  addNotice("Decoy Unmasked!", C.vermilionG)
end

local function toggleGate(lane)
  game.gates[lane] = not game.gates[lane]
  playSfx("gate")
  game.shake = math.max(game.shake, 0.1)
  local gy = lane == "north" and NORTH_GATE_Y or SOUTH_GATE_Y
  addParticles(WALL_X + 6, gy, 12, C.ivory)
  local label = lane == "north" and "North Watergate" or "South Watergate"
  addNotice(label .. ": " .. (game.gates[lane] and "OPEN" or "CLOSED"),
    game.gates[lane] and C.malachiteG or C.vermilionG)
end

local function triggerBeacon()
  if game.beaconCd > 0 then
    addNotice("Beacon Relay cooling...", C.mist)
    return
  end
  if game.oil < 22 then
    addNotice("Not enough Lamp Oil (need 22)", C.vermilionG)
    return
  end
  game.oil = game.oil - 22
  game.beaconActive = 6.2
  game.beaconCd = 11.5
  game.beaconWaveOn = true
  game.beaconWaveR = 28
  game.shake = math.max(game.shake, 0.2)
  playSfx("beacon")
  addParticles(BEACON_N.x, BEACON_N.y, 18, C.vermilionG)
  addParticles(BEACON_S.x, BEACON_S.y, 18, C.giltBright)
  addNotice("Ro-Shan Beacon Ignited! Bay Revealed", C.giltBright)
  for _, v in ipairs(game.vessels) do
    if v.alive then
      v.revealed = true
      v.litNow = true
      if v.disguised then unmaskDecoy(v) end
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
    local bestD = 110
    for _, v in ipairs(game.vessels) do
      if v.alive and v.litNow and v.revealed then
        local d = math.sqrt((v.x - clickX) ^ 2 + (v.y - clickY) ^ 2)
        if d < bestD then
          bestD = d
          target = v
        end
      end
    end
  end
  if not target then
    local bestX = 99999
    for _, v in ipairs(game.vessels) do
      if v.alive and v.litNow and v.revealed and (not isFriendly(v.kind)) and (not v.disguised) then
        if v.x < bestX then
          bestX = v.x
          target = v
        end
      end
    end
  end
  if not target then
    addNotice("Illuminate a hostile vessel before firing!", C.giltBright)
    return
  end
  game.arrows = game.arrows - 1
  game.crossbowCd = 1.05
  playSfx("crossbow")
  local offsets = { { dy = 0, spd = 3.25, dmg = true }, { dy = -12, spd = 3.0, dmg = false }, { dy = 12, spd = 2.9, dmg = false } }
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
    })
  end
end

local function applyBoltHit(v)
  if not v.alive then return end
  v.hitFlash = 0.22
  if isFriendly(v.kind) then
    v.alive = false
    game.fortressHp = math.max(0, game.fortressHp - 12)
    game.shake = 0.24
    game.hitStop = 0.05
    playSfx("hit")
    addParticles(v.x, v.y, 16, C.ivory)
    addNotice("Friendly ship struck! Fortress -12", C.vermilionG)
    return
  end
  if v.disguised then unmaskDecoy(v) end
  v.hp = v.hp - 1
  if v.hp <= 0 then
    v.alive = false
    game.defeated = game.defeated + 1
    game.score = game.score + (v.kind == "barge" and 220 or 130)
    game.shake = 0.22
    game.hitStop = 0.05
    playSfx("sunk")
    addParticles(v.x, v.y, 20, C.vermilionG)
    addParticles(v.x, v.y, 12, C.giltBright)
    addNotice("Raider Sunk!", C.vermilionG)
  else
    game.shake = 0.14
    game.hitStop = 0.03
    playSfx("hit")
    addParticles(v.x, v.y, 12, C.giltBright)
    addNotice("Barge Armor Cracked! Fire again", C.giltBright)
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
  sfx.beacon = buildTone(135, 48, 0.45, 0.45, "sine")
  sfx.saved = buildTone(440, 587, 0.40, 0.25, "sine")
  sfx.sunk = buildTone(180, 62, 0.32, 0.32, "noise")
  sfx.hit = buildTone(110, 72, 0.36, 0.35, "sine")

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
  for _, lane in ipairs({ "north", "south" }) do
    local target = game.gates[lane] and 0 or 1
    game.gateShutter[lane] = game.gateShutter[lane] + (target - game.gateShutter[lane]) * math.min(1, dt * 10)
  end

  game.elapsed = game.elapsed + dt
  if not game.stage.endless then
    game.remaining = math.max(0, game.stage.duration - game.elapsed)
  else
    game.remaining = game.elapsed
  end

  game.crossbowCd = math.max(0, game.crossbowCd - dt)
  game.beaconActive = math.max(0, game.beaconActive - dt)
  game.beaconCd = math.max(0, game.beaconCd - dt)
  game.bellCd = math.max(0, game.bellCd - dt)
  game.shake = math.max(0, game.shake - dt)

  if game.arrows < game.maxArrows then
    game.arrowRegen = game.arrowRegen + dt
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
      local roll = game.endlessWave % 7
      local kind = "raider"
      if roll == 1 or roll == 4 then kind = "merchant"
      elseif roll == 3 and game.endlessWave >= 4 then kind = "decoy"
      elseif roll == 6 and game.endlessWave >= 6 then kind = "barge" end
      spawnVessel(kind, lane, math.min(1.45, 0.96 + game.endlessWave * 0.025))
      game.nextEndlessAt = game.elapsed + math.max(3.2, 6.2 - game.endlessWave * 0.14)
    end
  else
    while game.nextSpawn <= #game.stage.spawns and game.elapsed >= game.stage.spawns[game.nextSpawn].at do
      local sp = game.stage.spawns[game.nextSpawn]
      spawnVessel(sp.kind, sp.lane, sp.sm)
      game.nextSpawn = game.nextSpawn + 1
    end
  end

  local aliveList = {}
  for _, v in ipairs(game.vessels) do
    if v.alive then
      v.bellHold = math.max(0, v.bellHold - dt)
      v.hitFlash = math.max(0, v.hitFlash - dt)
      v.litNow = isPointInBeam(v.x, v.y)
      if v.litNow then
        v.revealed = true
        if v.disguised then
          v.scrutiny = v.scrutiny + dt
          if v.scrutiny >= 1.05 then unmaskDecoy(v) end
        end
      end

      local targetY = v.lane == "north" and NORTH_GATE_Y or SOUTH_GATE_Y
      local gateOpen = game.gates[v.lane]
      local tideMul = (game.stage.hasTides and game.tideLane == v.lane) and 1.32 or 1.0
      local speed = v.baseSpeed * tideMul
      if not isFriendly(v.kind) and v.bellHold > 0 then speed = speed * 0.42 end

      local steerY = (targetY - v.y) * 0.65
      for _, rf in ipairs(game.stage.reefs) do
        local dx, dy = v.x - rf.x, v.y - rf.y
        local d = math.sqrt(dx * dx + dy * dy)
        if d < rf.r + 54 and v.x > rf.x - 16 then
          if isFriendly(v.kind) then
            if v.litNow or game.beaconActive > 0 or v.bellHold > 0 then
              steerY = steerY + (dy >= 0 and 140 or -140)
            elseif d < rf.r + 13 then
              v.alive = false
              game.fortressHp = math.max(0, game.fortressHp - 10)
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
          v.x = WALL_X + 26
          v.stalled = true
          v.ramCd = v.ramCd - dt
          if v.ramCd <= 0 then
            if not isFriendly(v.kind) then
              local dmg = v.kind == "barge" and 9 or 5
              v.ramCd = 2.5
              game.fortressHp = math.max(0, game.fortressHp - dmg)
              game.shake = 0.14
              playSfx("hit")
              addNotice("Raider ramming closed gate! -" .. dmg, C.vermilionG)
            else
              v.ramCd = 3.2
              addNotice("Merchant waiting outside closed gate!", C.giltBright)
            end
          end
        else
          v.stalled = false
          local vy = clamp(steerY, -78, 78)
          v.x = v.x - speed * dt
          v.y = clamp(v.y + vy * dt, 98, WORLD_H - 98)
          local wantH = clamp(math.atan2(-vy, math.max(18, speed)), -0.42, 0.42)
          v.heading = v.heading + (wantH - v.heading) * math.min(1, dt * 6.5)
        end

        if v.x <= WALL_X - 8 and gateOpen then
          v.alive = false
          if isFriendly(v.kind) then
            game.saved = game.saved + 1
            game.oil = math.min(100, game.oil + 16)
            game.score = game.score + 150
            playSfx("saved")
            addParticles(WALL_X - 10, v.y, 12, C.malachiteG)
            addNotice("Merchant Safe in Harbor! +16 Oil", C.malachiteG)
          else
            local dmg = v.kind == "barge" and 30 or 22
            game.fortressHp = math.max(0, game.fortressHp - dmg)
            game.shake = 0.3
            playSfx("hit")
            addParticles(WALL_X - 6, v.y, 16, C.vermilionG)
            addNotice("Raider Breached Watergate! -" .. dmg, C.vermilionG)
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
      if tracked and b.dealsDamage then applyBoltHit(tracked) end
    else
      table.insert(nextBolts, b)
    end
  end
  game.bolts = nextBolts

  local nextParticles = {}
  for _, p in ipairs(game.particles) do
    p.x = p.x + p.vx * dt
    p.y = p.y + p.vy * dt
    p.life = p.life - dt
    if p.life > 0 then table.insert(nextParticles, p) end
  end
  game.particles = nextParticles

  local nextNotices = {}
  for _, n in ipairs(game.notices) do
    n.ttl = n.ttl - dt
    if n.ttl > 0 then table.insert(nextNotices, n) end
  end
  game.notices = nextNotices

  if game.fortressHp <= 0 then
    game.fortressHp = 0
    game.phase = "defeat"
  elseif not game.stage.endless then
    local cleared = (game.nextSpawn > #game.stage.spawns and #game.vessels == 0 and game.elapsed > 10)
    if game.remaining <= 0 or cleared then
      if game.saved >= game.stage.minSaved then
        game.phase = "victory"
      else
        game.phase = "defeat"
      end
    end
  end
end

local function screenToWorld(sx, sy)
  local w, h = love.graphics.getDimensions()
  return sx * (WORLD_W / w), sy * (WORLD_H / h)
end

function love.mousemoved(x, y)
  if game.phase ~= "playing" then return end
  local wx, wy = screenToWorld(x, y)
  game.targetAngle = clamp(math.atan2(wy - TOWER_Y, math.max(24, wx - TOWER_X)), -1.05, 1.05)
end

function love.mousepressed(x, y, button)
  local wx, wy = screenToWorld(x, y)
  if game.phase == "title" then startStage(1) return end
  if game.phase == "victory" then startStage(game.stageIdx < #STAGES and (game.stageIdx + 1) or 6) return end
  if game.phase == "defeat" then startStage(game.stageIdx) return end
  if game.phase ~= "playing" then return end

  if button == 2 then
    game.beamMode = game.beamMode == "narrow" and "wide" or "narrow"
    return
  end
  if wx <= WALL_X + 38 then
    if math.abs(wy - NORTH_GATE_Y) <= 58 then toggleGate("north") return end
    if math.abs(wy - SOUTH_GATE_Y) <= 58 then toggleGate("south") return end
    if math.sqrt((wx - BEACON_N.x) ^ 2 + (wy - BEACON_N.y) ^ 2) <= 46 then triggerBeacon() return end
  end
  triggerCrossbow(wx, wy)
end

function love.touchpressed(_, x, y)
  love.mousemoved(x, y)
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
    elseif key == "r" then startStage(game.stageIdx) end
    return
  end
  if game.phase == "victory" then
    if key == "return" or key == "space" then startStage(game.stageIdx < #STAGES and (game.stageIdx + 1) or 6) end
    return
  end
  if game.phase == "defeat" then
    if key == "return" or key == "space" or key == "r" then startStage(game.stageIdx) end
    return
  end

  if key == "q" then game.beamMode = game.beamMode == "narrow" and "wide" or "narrow"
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
  elseif button == "leftshoulder" then game.beamMode = game.beamMode == "narrow" and "wide" or "narrow"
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
    local amp = math.min(8, game.shake * 24)
    love.graphics.translate(math.sin(clockSec * 60) * amp, math.cos(clockSec * 49) * amp * 0.7)
  end

  love.graphics.clear(C.lacquer[1], C.lacquer[2], C.lacquer[3], 1)

  -- Title cinema backdrop using real 4K Ming key art
  if game.phase == "title" and art.cover then
    love.graphics.setColor(1, 1, 1, 1)
    local cw, ch = art.cover:getDimensions()
    love.graphics.draw(art.cover, 0, 0, 0, WORLD_W / cw, WORLD_H / ch)
    love.graphics.setColor(C.lacquer[1], C.lacquer[2], C.lacquer[3], 0.52)
    love.graphics.rectangle("fill", 0, 0, WORLD_W, WORLD_H)
  else
    -- Hand-painted Ming maritime fortress map texture
    if art.mapBg then
      love.graphics.setColor(1, 1, 1, 1)
      local mw, mh = art.mapBg:getDimensions()
      love.graphics.draw(art.mapBg, 0, 0, 0, WORLD_W / mw, WORLD_H / mh)
      love.graphics.setColor(C.lacquer[1], C.lacquer[2], C.lacquer[3], 0.34)
      love.graphics.rectangle("fill", WALL_X, 0, WORLD_W - WALL_X, WORLD_H)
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

    -- Volumetric gold copper-mirror cone
    local halfA, range = getBeamParams()
    love.graphics.setBlendMode("add")
    love.graphics.setColor(C.giltBright[1], C.giltBright[2], C.giltBright[3], 0.24)
    love.graphics.arc("fill", TOWER_X, TOWER_Y, range, game.beamAngle - halfA, game.beamAngle + halfA)
    if game.beaconActive > 0 then
      love.graphics.setColor(C.vermilion[1], C.vermilion[2], C.vermilion[3], 0.18)
      love.graphics.rectangle("fill", WALL_X, 0, WORLD_W - WALL_X, WORLD_H)
    end
    love.graphics.setBlendMode("alpha")

    -- Vessels with real transparent RGBA sprites
    for _, v in ipairs(game.vessels) do
      local showFriendly = isFriendly(v.kind) or v.disguised
      if not v.revealed and not v.litNow then
        love.graphics.setColor(0.12, 0.10, 0.09, 0.78)
        love.graphics.ellipse("fill", v.x, v.y, 24, 10)
      else
        local sp = showFriendly and art.merchant or art.raider
        local sz = v.kind == "barge" and 96 or (v.kind == "fisher" and 66 or 82)
        if sp then
          love.graphics.setColor(1, 1, 1, v.litNow and 1.0 or 0.7)
          drawSpriteCentered(sp, v.x, v.y, sz, v.heading)
        else
          love.graphics.setColor(showFriendly and C.ivory or C.vermilion)
          love.graphics.ellipse("fill", v.x, v.y, 24, 11)
        end
        if v.hitFlash > 0 then
          love.graphics.setColor(C.giltBright[1], C.giltBright[2], C.giltBright[3], 0.7)
          love.graphics.circle("fill", v.x, v.y, 28)
        end
      end
    end

    -- Animated Watergate Sluice Shutters
    for _, g in ipairs({ { id = "north", y = NORTH_GATE_Y }, { id = "south", y = SOUTH_GATE_Y } }) do
      local shutter = game.gateShutter[g.id]
      if shutter > 0.03 then
        local leafH = 34 * shutter
        love.graphics.setColor(C.vermilionD)
        love.graphics.rectangle("fill", WALL_X - 10, g.y - 34, 14, leafH)
        love.graphics.rectangle("fill", WALL_X - 10, g.y + 34 - leafH, 14, leafH)
        love.graphics.setColor(C.gilt)
        love.graphics.rectangle("line", WALL_X - 10, g.y - 34, 14, leafH)
        love.graphics.rectangle("line", WALL_X - 10, g.y + 34 - leafH, 14, leafH)
      else
        love.graphics.setColor(C.malachiteG)
        love.graphics.circle("fill", WALL_X + 4, g.y - 38, 5)
        love.graphics.circle("fill", WALL_X + 4, g.y + 38, 5)
      end
    end

    -- Real Hand-Painted Watchtower & Beacon Sprites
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
      love.graphics.setColor(C.vermilionG)
      love.graphics.line(x - 16, y, x, y)
      love.graphics.setColor(C.giltBright)
      love.graphics.circle("fill", x, y, 4.2)
    end

    for _, p in ipairs(game.particles) do
      love.graphics.setColor(p.tone[1], p.tone[2], p.tone[3], clamp(p.life / p.maxLife, 0, 1))
      love.graphics.circle("fill", p.x, p.y, p.size)
    end

    -- Top & bottom black-lacquer HUD bars
    love.graphics.setColor(C.lacquer[1], C.lacquer[2], C.lacquer[3], 0.9)
    love.graphics.rectangle("fill", 0, 0, WORLD_W, 46)
    love.graphics.rectangle("fill", 0, WORLD_H - 38, WORLD_W, 38)
    love.graphics.setFont(fonts.body)
    love.graphics.setColor(C.ivory)
    love.graphics.print(
      string.format(
        "%s | HP: %d | Oil: %d | Saved: %d/%d | Sunk: %d | Bolts: %d | Time: %ds",
        game.stage.name, math.floor(game.fortressHp), math.floor(game.oil),
        game.saved, game.stage.minSaved, game.defeated, game.arrows, math.ceil(game.remaining)
      ),
      18, 14
    )
    love.graphics.setFont(fonts.small)
    love.graphics.setColor(C.gilt)
    love.graphics.print(
      string.format(
        "[Mouse/W/S] Aim  [Q] Beam:%s  [1] N-Gate:%s  [2] S-Gate:%s  [F/Click] Salvo  [R] Bell  [E] Beacon(22)  [Space] Pause  [Esc] Quit",
        game.beamMode, game.gates.north and "OPEN" or "SHUT", game.gates.south and "OPEN" or "SHUT"
      ),
      18, WORLD_H - 25
    )

    for i, n in ipairs(game.notices) do
      love.graphics.setColor(n.tone)
      love.graphics.print(n.text, WORLD_W * 0.42, 58 + (i - 1) * 20)
    end
  end

  if game.phase ~= "playing" then
    love.graphics.setColor(C.lacquer[1], C.lacquer[2], C.lacquer[3], 0.86)
    love.graphics.rectangle("fill", 180, 165, 920, 390)
    love.graphics.setColor(C.gilt)
    love.graphics.rectangle("line", 180, 165, 920, 390)
    love.graphics.setColor(C.vermilion)
    love.graphics.rectangle("line", 188, 173, 904, 374)

    love.graphics.setFont(fonts.title)
    love.graphics.setColor(C.ivory)
    if game.phase == "title" then
      love.graphics.printf("BEACON OF YONGCHANG (Yongchang Fengdeng)", 200, 205, 880, "center")
      love.graphics.setFont(fonts.body)
      love.graphics.setColor(C.gilt)
      love.graphics.printf("2026 OSGJ Theme: Watch & Guard | Ming Black Lacquer x Vermilion Edition", 200, 270, 880, "center")
      love.graphics.setColor(C.ivory)
      love.graphics.printf(
        "Press [Enter/Click] to begin Stage 1, or press [1]-[5] for Chapters 1-5, [6] for Endless Watch.\nPress [Esc] to quit cleanly.",
        220, 340, 840, "center"
      )
    elseif game.phase == "paused" then
      love.graphics.printf("WATCH PAUSED", 200, 240, 880, "center")
      love.graphics.setFont(fonts.body)
      love.graphics.printf("Press [Space/Enter] to Resume | [R] Restart Stage | [Esc] Quit Game", 220, 330, 840, "center")
    elseif game.phase == "victory" then
      love.graphics.printf("DAWN BREAKS - YONGCHANG SECURE!", 200, 230, 880, "center")
      love.graphics.setFont(fonts.body)
      love.graphics.printf(
        string.format("Saved: %d | Raiders Sunk: %d | Score: %d\nPress [Enter/Click] for Next Stage", game.saved, game.defeated, game.score),
        220, 320, 840, "center"
      )
    elseif game.phase == "defeat" then
      love.graphics.printf("BEACON DIMMED - FORTRESS BREACHED", 200, 230, 880, "center")
      love.graphics.setFont(fonts.body)
      love.graphics.printf(
        string.format("Saved: %d | Raiders Sunk: %d | Score: %d\nPress [Enter/Click] to Retry Stage", game.saved, game.defeated, game.score),
        220, 320, 840, "center"
      )
    end
  end

  love.graphics.pop()
end
