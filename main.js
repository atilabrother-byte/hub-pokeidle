// Hub Pokeidle: janela propria para o Multi oficial (pokeidle.io/multi) e um painel local.
// O app nao clica, nao joga e nao le a pagina do jogo: so abre, mantem aberto e se atualiza.
const { app, BrowserWindow, WebContentsView, ClipboardItem, clipboard, dialog, ipcMain, powerSaveBlocker, shell } = require('electron');
const { autoUpdater } = require('electron-updater');
const path = require('path');

const GAME = 'https://pokeidle.io/multi';
const RAIL = 92, STATUS = 32; // menu lateral e barra de baixo (iguais em ui/index.html)
const UPDATE_EVERY_MS = 5 * 60_000;
const RETRY_MS = 10_000;

let win, game, retry, tab = 'jogo', online = null, updateReady = false, quitting = false;

const startedAt = Date.now();
const isGame = (url) => { try { return new URL(url).origin === 'https://pokeidle.io'; } catch { return false; } };
const isWeb = (url) => /^https:\/\//i.test(url);
const openOutside = (url) => { if (isWeb(url)) shell.openExternal(url); };

function layout() {
  const [width, height] = win.getContentSize();
  game.setBounds({ x: RAIL, y: 0, width: Math.max(0, width - RAIL), height: Math.max(0, height - STATUS) });
  game.setVisible(tab === 'jogo');
}

function reloadSoon() {
  clearTimeout(retry);
  retry = setTimeout(() => { if (!game.webContents.isDestroyed()) game.webContents.loadURL(GAME); }, RETRY_MS);
}

// Paginas do jogo (login, vincular) abrem em janela do app, com o mesmo login; o resto vai para o navegador.
function guard(contents) {
  contents.setWindowOpenHandler(({ url }) => {
    // about:blank: o jogo abre a janela vazia e depois manda para a Twitch ou a Kick.
    if (url === 'about:blank' || (isGame(url) && !new URL(url).pathname.startsWith('/terms'))) {
      return { action: 'allow', overrideBrowserWindowOptions: { width: 960, height: 760, autoHideMenuBar: true, webPreferences: { preload: undefined, sandbox: true, nodeIntegration: false, contextIsolation: true } } };
    }
    openOutside(url);
    return { action: 'deny' };
  });
  contents.on('did-create-window', (child) => guard(child.webContents));
}

function create() {
  win = new BrowserWindow({
    width: 1400, height: 900, minWidth: 900, minHeight: 600, backgroundColor: '#33202b', autoHideMenuBar: true, title: 'Hub Pokeidle',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), sandbox: true, contextIsolation: true, backgroundThrottling: false },
  });
  win.removeMenu();
  win.webContents.setWindowOpenHandler(({ url }) => { openOutside(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (event) => event.preventDefault());
  win.loadFile(path.join(__dirname, 'ui', 'index.html'));

  let failed = false;
  const setOnline = (value) => { online = value; tellPanel(); };
  game = new WebContentsView({ webPreferences: { partition: 'persist:pokeidle', sandbox: true, contextIsolation: true, backgroundThrottling: false } });
  win.contentView.addChildView(game);
  guard(game.webContents);
  const allowed = new Set(['notifications', 'fullscreen', 'clipboard-sanitized-write', 'media']); // media: camera da verificacao de identidade
  game.webContents.session.setPermissionRequestHandler((_c, permission, done, details) => done(allowed.has(permission) && isGame(details.requestingUrl)));
  game.webContents.on('will-navigate', (event) => { if (!isGame(event.url)) { event.preventDefault(); openOutside(event.url); } });
  game.webContents.on('did-fail-load', (_e, code, _d, _u, mainFrame) => { if (mainFrame && code !== -3) { failed = true; setOnline(false); reloadSoon(); } });
  game.webContents.on('did-start-navigation', (details) => { if (details.isMainFrame && !details.isSameDocument) failed = false; });
  game.webContents.on('did-finish-load', () => { if (!failed) setOnline(true); });
  game.webContents.on('render-process-gone', () => { if (!quitting) { setOnline(false); reloadSoon(); } });
  game.webContents.loadURL(GAME);

  win.on('resize', layout);
  layout();
  win.maximize();
  win.on('close', (event) => {
    if (quitting) return;
    event.preventDefault();
    const choice = dialog.showMessageBoxSync(win, {
      type: 'question', title: 'Hub Pokeidle', message: 'Fechar a hub?',
      detail: 'Se fechar, as contas saem do jogo. Para continuar jogando com a janela escondida, minimize.',
      buttons: ['Minimizar', 'Fechar', 'Cancelar'], defaultId: 0, cancelId: 2, noLink: true,
    });
    if (choice === 0) win.minimize();
    if (choice === 1) { quitting = true; app.quit(); }
  });
}

const fromPanel = (event) => event.senderFrame === win.webContents.mainFrame;
const tellPanel = () => win.webContents.send('estado', { version: app.getVersion(), updateReady, online, since: startedAt });
ipcMain.on('aba', (event, name) => { if (fromPanel(event) && ['jogo', 'painel', 'lives', 'ajuda'].includes(name)) { tab = name; layout(); } });
ipcMain.on('recarregar', (event) => { if (fromPanel(event)) game.webContents.loadURL(GAME); });
// So a imagem da tela, copiada quando o jogador clica. Nada sai do computador por aqui.
ipcMain.handle('print', async (event) => {
  if (!fromPanel(event)) return false;
  const image = await game.webContents.capturePage();
  if (image.isEmpty()) return false;
  await clipboard.write([new ClipboardItem({ 'image/png': new Blob([image.toPNG()], { type: 'image/png' }) })]);
  return true;
});
ipcMain.on('estado', (event) => { if (fromPanel(event)) tellPanel(); });
ipcMain.on('atualizar', (event) => { if (fromPanel(event) && updateReady) { quitting = true; autoUpdater.quitAndInstall(true, true); } });

function startUpdates() {
  if (!app.isPackaged) return;
  autoUpdater.logger = null;
  autoUpdater.on('error', () => {}); // sem internet ou sem versao publicada: tenta de novo depois
  autoUpdater.on('update-downloaded', () => { updateReady = true; tellPanel(); });
  const check = () => { if (!updateReady) autoUpdater.checkForUpdates().catch(() => {}); };
  check();
  setInterval(check, UPDATE_EVERY_MS);
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.setAppUserModelId('app.hubpokeidle.desktop');
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.on('window-all-closed', () => app.quit());
  app.whenReady().then(() => { powerSaveBlocker.start('prevent-app-suspension'); create(); startUpdates(); });
}
