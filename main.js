const { app, BrowserWindow, screen, ipcMain, Tray, Menu, nativeImage } = require('electron');
const path = require('path');

let mainWindow = null;
let tray = null;
let isAlwaysOnTop = true;

function quitApp() {
  if (tray) {
    tray.destroy();
    tray = null;
  }
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.destroy();
    mainWindow = null;
  }
  app.quit();
}

function buildTrayMenu() {
  return Menu.buildFromTemplate([
    {
      label: 'Toggle Panel',
      click: () => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('pet-toggle-panel');
        }
      }
    },
    {
      label: 'Always on Top',
      type: 'checkbox',
      checked: isAlwaysOnTop,
      click: (menuItem) => {
        isAlwaysOnTop = menuItem.checked;
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.setAlwaysOnTop(isAlwaysOnTop, 'screen-saver');
          mainWindow.webContents.send('always-on-top-changed', isAlwaysOnTop);
        }
      }
    },
    {
      label: 'Reset Position',
      click: () => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('pet-reset-position');
        }
      }
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => {
        quitApp();
      }
    }
  ]);
}

function updateTrayMenu() {
  if (tray) {
    tray.setContextMenu(buildTrayMenu());
  }
}

function getAppIconPath() {
  return app.isPackaged
    ? path.join(process.resourcesPath, 'icons', 'icon_menu.png')
    : path.join(__dirname, 'icons', 'icon_menu.png');
}

function createWindow() {
  const { x, y, width, height } = screen.getPrimaryDisplay().workArea;

  mainWindow = new BrowserWindow({
    x,
    y,
    width,
    height: height - 1,
    title: '',
    icon: getAppIconPath(),
    transparent: true,
    frame: false,
    backgroundMaterial: 'none',
    backgroundColor: '#00000000',
    alwaysOnTop: false,
    hasShadow: false,
    skipTaskbar: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.setMenu(null);

  mainWindow.once('ready-to-show', () => {
    if (isAlwaysOnTop && mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setAlwaysOnTop(true, 'screen-saver');
    }
  });

  // 預設開啟滑鼠穿透並轉發移動事件
  mainWindow.setIgnoreMouseEvents(true, { forward: true });
  mainWindow.loadFile('index.html');

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function createTray() {
  const trayIcon = nativeImage.createFromPath(getAppIconPath()).resize({ width: 32, height: 32 });
  tray = new Tray(trayIcon);
  tray.setToolTip('Chibi Black Cat Pet');
  tray.setContextMenu(buildTrayMenu());

  // 單擊或雙擊系統匣圖示皆可開關面板（防連點重複切換）
  let clickDebounce = null;
  tray.on('click', () => {
    if (clickDebounce) return;
    clickDebounce = setTimeout(() => {
      clickDebounce = null;
    }, 220);
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('pet-toggle-panel');
    }
  });
}

ipcMain.on('set-ignore-mouse-events', (event, ignore, options) => {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (ignore) {
    mainWindow.setIgnoreMouseEvents(true, options || { forward: true });
  } else {
    mainWindow.setIgnoreMouseEvents(false);
  }
});

ipcMain.handle('get-always-on-top', () => isAlwaysOnTop);

ipcMain.on('set-always-on-top', (event, flag) => {
  isAlwaysOnTop = Boolean(flag);
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.setAlwaysOnTop(isAlwaysOnTop, 'screen-saver');
  }
  updateTrayMenu();
});

ipcMain.on('quit-app', () => {
  quitApp();
});

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  createWindow();
  createTray();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
