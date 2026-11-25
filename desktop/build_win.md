# Windows 10/11 桌面端构建与运行说明（Electron）

本目录将 `../web/dist/` 离线构建产物封装为原生 Windows 10/11 桌面应用（支持绿色免安装便携版 `portable` 与标准安装程序 `nsis`，内置 `F11` 全屏切换与菜单「熄灯归隐」原生 `app.quit()` 正常退出）。

## 方式一：零依赖直接离线运行（推荐评审快速验机）

`../web/dist/` 已通过 Vite `base: './'` 完成静态相对路径打包，无需联网或后端服务：
1. 在 Windows 10/11 上使用任意静态文件服务器（如 `npx serve ../web/dist` 或 `python -m http.server 8080 -d ../web/dist`），用 Edge / Chrome 打开 `http://127.0.0.1:8080` 即可全功能畅玩；
2. 亦可直接通过下方 Electron 桌面封装一键启动或打出 `.exe`。

## 方式二：本地启动 Electron 桌面版

```bash
# 1. 确保已编译最新版 Web 静态产物
cd ../web
npm install
npm run build

# 2. 启动 Electron 桌面窗口
cd ../desktop
npm install
npm start
```

## 方式三：在 Windows 10/11 打包 `.exe` 发行版

```bash
cd code/yongchang-beacon/desktop
npm install
npm run dist:win
```

执行完成后，安装包与绿色便携单文件将输出至 `desktop/release/`：
- `YongchangBeacon_1.0.0_Win10_11_x64.exe`（NSIS 安装包）
- `YongchangBeacon_1.0.0_Win10_11_x64_portable.exe`（便携免安装版）

## 键位与退出验证
- 按 `F11` 切换全屏 / 窗口化。
- 点击标题页或暂停页中的「熄灯归隐（退出游戏）」，前端通过 `window.yongchangDesktop.quit()` 向主进程发送 `app-quit` IPC 信号，安全停止音频并正常退出进程（Exit Code 0）。
