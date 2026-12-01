# 《永昌烽灯 · Beacon of Yongchang》Dora 平台原生兼容版（LÖVE2D v11.5）

本目录是专为 **2026 OSGJ · Dora 开源社区奖** 与 **KTR 掌机赛道** 打造的原生 **LÖVE2D v11.5** 实现版本。

## 兼容清单与授权说明
- **引擎版本**：严格锁定官方白名单 `LÖVE2D v11.5`（`conf.lua` 中 `t.version = "11.5"`，纯 LuaJIT 2.1 / Lua 5.1 语法，使用 `0..1` 浮点色值规范）。
- **明代黑大漆画质与 V6.2 全机制对齐**：内置同步打包的 `art/` 精灵与手绘底图资源（`cover_16x9.png`、`fortress_map_bg.png`、`merchant_junk.png`、`raider_skiff.png`、`beacon_tower.png`，经 `love.graphics.newImage` 加载并含低配置矢量降级兜底），100% 同步基于 `STAGES[].fogAlpha`（`0.64..0.86`）与双层 `love.graphics.stencil` 的动态海雾及铜镜/双烽墩探照扇区透雾效果、明灯破甲（+35% 暴伤/-15% 减速）、双墩「烽火连城」金色传讯弧、4 大敌舰（哨船/雾影艨艟/焚城火船/铁甲撞舟）、潮汐铁链断闸、第 5 关双阶段《黑漆楼船总帅》（18 枚护甲碎裂 + 赤金炉心 + 炮击打断）、商船 `+18` 油 / 渔舟 `+13` 油 / 无尽 `+3` 城防数值对齐、动态摇橹尾迹与 2 槽无叠压飘字；局内音效通过 `love.sound.newSoundData` 程序化合成，无需额外字体即可在 Linux / Windows / macOS / Dora / KTR 掌机稳定运行。
- **许可证（符合 Dora 开源社区奖要求）**：
  - 本目录全部代码按 **AGPL-3.0-or-later** 授权（见同级 `LICENSE` 及仓库根目录完整文本 `../LICENSE-AGPL-3.0.txt`）；
  - 团队原创非代码文本与宣发媒体按 **CC BY 4.0**（`https://creativecommons.org/licenses/by/4.0/`）授权。

## 运行与打包方式
1. 安装 LÖVE2D 11.5 后直接运行目录：
   ```bash
   love code/yongchang-beacon/dora-love2d
   ```
2. 打包为标准 `.love` 分发包导入 Dora / 掌机运行器：
   ```bash
   cd code/yongchang-beacon/dora-love2d
   zip -9 -r ../yongchang-beacon-dora-love11.5.love conf.lua main.lua LICENSE art
   ```

## 四端操控映射（含 KTR 掌机与全触屏可视化按钮）
- **标题选关与系统栏**：标题界面支持直接点击/触控 `Ch.1–Ch.5` 与 `6: Endless` 章节卡片、`[Start Watch]`、`[Sound/Muted]`、`[Quit (Esc)]`；局内右上角提供可点 `[M] Sound`、`[Space] Pause`、`[Esc] Quit` 按钮，暂停与结算弹框均含完整可点操作按钮。
- **摇杆 / 方向键 / 鼠标 / 触屏**：旋转铜镜灯台
- **`A` / `F` / 点击海面 / 底部 `[F] Crossbow` 按钮**：城垛连弩齐发（明灯破甲 +35% 暴伤，可截断总帅蓄力）
- **`X` / `1` / 点击上河闸 / 底部 `[1] North Gate` 按钮**：启闭上河水门（闭闸触发铁链断闸无伤拦截火船）
- **`B` / `2` / 点击下河闸 / 底部 `[2] South Gate` 按钮**：启闭下河水门（闭闸触发铁链断闸无伤拦截火船）
- **`Y` / `E` / 点击双烽墩 / 底部 `[E] Beacons` 按钮**：点燃罗山/宁村烽墩，连按两下触发金色「烽火连城」光弧
- **`LB` / `Q` / 右键 / 底部 `[Q] Beam Mode` 按钮**：切换聚光/广照
- **`RB` / `R` / 底部 `[R] Alarm Bell` 按钮**：鸣响环海警钟
- **`Start` / `Space` / 顶部 `[Space] Pause`**：暂停；**`Back` / `Esc` / `[Esc] Quit`**：调用 `love.event.quit()` 正常退出
