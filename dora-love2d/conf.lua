-- 《永昌烽灯 · Beacon of Yongchang》 Dora Platform LÖVE2D v11.5 Config
-- Licensed under GNU AGPL-3.0-or-later (see LICENSE)

function love.conf(t)
  t.identity = "yongchang_beacon_osgj"
  t.version = "11.5"
  t.console = false

  t.window.title = "Beacon of Yongchang (Yongchang Fengdeng) - OSGJ 2026"
  t.window.width = 1280
  t.window.height = 720
  t.window.resizable = true
  t.window.minwidth = 640
  t.window.minheight = 360
  t.window.vsync = 1

  t.modules.audio = true
  t.modules.data = true
  t.modules.event = true
  t.modules.font = true
  t.modules.graphics = true
  t.modules.image = true
  t.modules.joystick = true
  t.modules.keyboard = true
  t.modules.math = true
  t.modules.mouse = true
  t.modules.physics = false
  t.modules.sound = true
  t.modules.system = true
  t.modules.timer = true
  t.modules.touch = true
  t.modules.video = false
  t.modules.window = true
end
