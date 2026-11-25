const { app, BrowserWindow, ipcMain } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

function resolveIndexHtml() {
  const packagedPath = path.join(__dirname, '..', 'web-dist', 'index.html');
  if (fs.existsSync(packagedPath)) {
    return packagedPath;
  }
  return path.join(__dirname, '..', '..', 'web', 'dist', 'index.html');
}

function createMainWindow() {
  const win = new BrowserWindow({
    width: 1320,
    height: 780,
    minWidth: 960,
    minHeight: 580,
    title: '永昌烽灯 · Beacon of Yongchang',
    backgroundColor: '#120F0D',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  const entryFile = resolveIndexHtml();
  win.loadFile(entryFile);

  win.webContents.on('before-input-event', (event, input) => {
    if (input.key === 'F11' && input.type === 'keyDown') {
      win.setFullScreen(!win.isFullScreen());
      event.preventDefault();
    }
  });
}

ipcMain.on('app-quit', () => {
  app.quit();
});

app.whenReady().then(() => {
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
