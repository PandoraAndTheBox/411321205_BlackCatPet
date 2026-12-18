const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronPet', {
  setIgnoreMouseEvents: (ignore, forward = true) => {
    ipcRenderer.send(
      'set-ignore-mouse-events',
      Boolean(ignore),
      ignore && forward ? { forward: true } : undefined
    );
  },
  onTogglePanel: (callback) => {
    ipcRenderer.on('pet-toggle-panel', () => callback());
  },
  onResetPosition: (callback) => {
    ipcRenderer.on('pet-reset-position', () => callback());
  },
  getAlwaysOnTop: () => ipcRenderer.invoke('get-always-on-top'),
  setAlwaysOnTop: (flag) => {
    ipcRenderer.send('set-always-on-top', Boolean(flag));
  },
  onAlwaysOnTopChanged: (callback) => {
    ipcRenderer.on('always-on-top-changed', (_event, flag) => callback(Boolean(flag)));
  },
  quitApp: () => {
    ipcRenderer.send('quit-app');
  }
});
