# 《永昌烽灯 · Beacon of Yongchang》AI 使用与素材声明（V6 终极冠军版）

- **参赛赛事**：2026 开源游戏开发大赛（OSGJ）
- **作品名称**：永昌烽灯 · Beacon of Yongchang
- **参赛队伍**：奇点砚ELIDOT
- **声明日期**：2026-11-25

---

## 一、AI 辅助创作如实披露

本项目在 16 天赛期内（2026-11-21 开题后）围绕官方主题「守 · 望」全新原创开发，未复用任何赛前已完成的游戏成品或换皮工程。开发过程中使用了 AI 辅助编程、游戏原画生成与电影级语音合成工具，具体工具、用途、生成内容与人工修改核验情况如下：

| 环节 | 使用工具 / 模型 | AI 辅助用途与生成范围 | 人工设计、校验与修改情况 |
| :--- | :--- | :--- | :--- |
| 历史考证与玩法策划 | Antigravity AI（Gemini 4 Neon XHigh）+ 公开史料检索 | 检索温州龙湾明代永昌堡（1558 筑城、环海门、南北四水门石闸）与国家级非遗「汤和信俗」史实 | 人工提炼「望（铜镜/烽墩）与守（水门/警钟/连弩）四项资源强耦合」玩法规则，撰写 5 关明史剧情短笺、碑文与数值平衡表 |
| 游戏原画与精灵贴图（V2/V3 黑大漆重铸） | AI 原画生成（因本机 `gpt-image-2.6` 上游余额不足，改用 Antigravity 内置原生图像生成管线）+ Python PIL/NumPy 精细后处理 | 按团队制定的「明代黑大漆 `#100D0C` × 朱砂木刻 `#D63218` × 泥金 `#E5B85B` × 矿彩石绿 `#2A6041` × 牙白 `#F2EAD9`」五色规范与无字约束，生成 5 套统一原画：`cover_16x9.png`（3840×2160 4K 封面）、`fortress_map_bg.png`（1920×1080 俯视手绘海防地图）、`merchant_junk.png`、`raider_skiff.png`、`beacon_tower.png` | 人工多轮审图筛选俯视 90° 构图（`fortress_map_bg` 迭代 3 轮精确对齐左右城墙 `WALL_X=248` 与双河道 `y=214/514`）；人工编写边界 Flood-Fill + 纯白缆绳孔洞剔除 + 2px 抗锯齿去白边脚本并在 `#100D0C` 暗底逐张目检确认零白边；未拼贴任何第三方图库 |
| 核心引擎、打击感与双端代码 | Antigravity AI 辅助 TypeScript / Lua 编码 | 辅助实现 `engine.ts` 确定性状态机（明灯破甲 +35%、双墩烽火连城、4 大敌舰、铁链断闸、第 5 关总帅双阶段破甲与统一击沉计数）、`inkCanvas.ts` 九层光影/摇橹尾迹/18 枚护甲碎裂/2 槽零叠压飘字、`soundscape.ts` 五声动态战鼓、Electron 封装与 `dora-love2d/main.lua` 双端同步 | 人工执行根目录与子包 `tsc --noEmit`、Vitest 17 项单元测试（含全自动 5 关 3 星通关机器人、峰值 3.0× 连击与无尽压测）、`luaparse` LuaJIT 2.1 语法树校验、Live `sloplint --url --scope app`（`0 FAIL / 0 WARN`）、Playwright 桌面（1920×1080 / 1280×720）及移动端（390×844 / 844×390）实机闭环与 HSV 禁色扫描（`0.0000%`） |
| 演示大片旁白、配乐与烧录字幕（V6 重制） | Colab L4 GPU `Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign`（`colab-tts`）+ Python NumPy Karplus-Strong 民乐战鼓合成 + Playwright 30fps V6 实机录制 + FFmpeg/`libass` 字幕烧录 | 复用四幕纪录片级深沉中文旁白（`act1_prologue.wav` 至 `act4_outro.wav`，彻底禁用 `macOS say`），叠加 48kHz 立体声 Karplus-Strong 古琴/琵琶、Boss 二阶段倍速堂鼓与青铜裂甲钟声配乐；实录 V6 雾影破甲、双墩烽火连城、火船铁链断闸与第 5 关总帅 18 枚护甲碎裂及真实击沉胜利碑评，烧录 `Hiragino Sans GB` 中文字幕及独立 `.srt` | 人工按 WAV 停顿点校准 `.srt` 时间轴，配置人声侧链闪避与 `-14 LUFS` 响度校准，抽帧逐张目检确认字幕清晰无遮挡且零蓝紫，经 `ffprobe` 与 `zd gate --media` 验收 |
| 开发日志与参赛文档 | AI 辅助整理初稿 | 同步更新三篇不重复开发日志、开源 README、启动说明与官网提交速填表 | 人工逐项核对历史年份、代码路径、实测数据与双许可条款，确保与 V6 最终代码仓及演示成片 100% 一致 |

---

## 二、原创资产与第三方依赖清单（第三方非代码版权素材占比：0%）

### 1. 美术、音效、音乐与文案（100% 团队在赛期内原创 / AI 辅助定制，0% 第三方素材库搬运）
- **美术资产**：5 套定制原画与透明精灵位于 `materials/cover_16x9.png`、`code/yongchang-beacon/web/public/art/` 及 `code/yongchang-beacon/dora-love2d/art/`，均在赛期内按明代黑大漆×朱砂木刻规范原创生成并手工去白边精修。
- **游戏内音效与音乐**：Web 版使用 WebAudio API、LÖVE2D 版使用 `love.sound.newSoundData` 实时程序化合成，无任何外部版权音频文件。
- **字幕与视频**：`materials/永昌烽灯_OSGJ演示视频_1080p.mp4` 与 `materials/永昌烽灯_OSGJ演示视频_1080p.srt` 完全由本作品真实构建产物录制、团队脚本配音与自合成配乐制作。
- **字体**：Web 版与字幕渲染调用系统自带中文字体栈，LÖVE2D 版使用引擎内置默认字体，仓库不捆绑分发任何商业闭源字体文件。

### 2. 第三方开源框架与工具依赖（仅构建/运行底座）

| 组件名称 | 版本 | 用途 | 开源许可证 | 官方链接 |
| :--- | :--- | :--- | :--- | :--- |
| TypeScript | `^5.8.2` | 静态类型检查与编译 | Apache-2.0 | https://www.typescriptlang.org/ |
| Vite | `^6.2.2` | 前端离线静态构建与预览 | MIT | https://vite.dev/ |
| Vitest | `^3.0.9` | 核心玩法确定性单元测试 | MIT | https://vitest.dev/ |
| luaparse | `^0.3.1` | LÖVE2D LuaJIT 语法树静态校验（devDependencies） | MIT | https://github.com/fstirlitz/luaparse |
| Electron | `^35.1.5` | Windows 10/11 原生桌面封装 | MIT | https://www.electronjs.org/ |
| electron-builder | `^26.0.12` | Windows 安装包与便携版构建 | MIT | https://www.electron.build/ |
| LÖVE2D（运行宿主） | `v11.5` | Dora 开源社区奖原生 Lua 版运行引擎 | zlib | https://love2d.org/ |

---

## 三、本项目开源与非代码资产授权范围（完整满足 Dora 开源社区奖规范）

- **项目源代码**：采用 **MIT OR GNU AGPL-3.0-or-later** 双许可授权（根目录 `LICENSE`、`LICENSE-AGPL-3.0.txt` 与 `dora-love2d/LICENSE` 明确提供 `GNU AGPL-3.0-or-later`，https://www.gnu.org/licenses/agpl-3.0.txt）。
- **团队原创非代码资产**（4K 封面、俯视海防地形图、3 枚透明精灵、6 张实机截图、明史剧情文案、3 篇开发日志、合成配乐、`.srt` 字幕与 1080p 演示视频）：统一采用 **CC BY 4.0** 授权（https://creativecommons.org/licenses/by/4.0/，详见 `LICENSE-CC-BY-4.0.txt`），允许署名后的商业使用、修改与再分发（不限 Dora 用途）。
