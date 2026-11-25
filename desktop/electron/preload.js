const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('yongchangDesktop', {
  platform: process.platform,
  quit: () => ipcRenderer.send('app-quit'),
});
