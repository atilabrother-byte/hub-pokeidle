// Hub Pokeidle: janela propria para o Multi oficial (pokeidle.io/multi) e um painel local.
// O app nao clica nem joga: abre o jogo, le os numeros da tela para o painel e se atualiza.
const { app, BrowserWindow, clipboard, Notification, WebContentsView, dialog, ipcMain, net, powerMonitor, powerSaveBlocker, safeStorage, shell } = require('electron');
const { autoUpdater } = require('electron-updater');
const fs = require('fs');
const path = require('path');
const { Discord } = require('./discord');
const { Historico, noite } = require('./historico');
const { Paradas } = require('./paradas');
const { Cofre } = require('./cofre');
const { separar } = require('./colar');
const { META, Ritmo, coletar } = require('./leitura');

// HUB_JOGO so existe para testar com uma pagina local, nunca no app instalado.
const GAME = (!app.isPackaged && process.env.HUB_JOGO) || 'https://pokeidle.io/multi';
const BARRA = 44; // igual a --barra em ui/index.html
const LER_MS = 5_000;
const UPDATE_EVERY_MS = 5 * 60_000;
const RETRY_MS = 10_000;
const PARADO_S = 3 * 60;
const FORA_MS = 5 * 60_000, RECARREGAR_MS = 30 * 60_000, TRAVOU_MS = 60_000;
const COFRE_MS = 2 * 60_000; // a aba Acessos trava depois disso sem uso
const COPIA_MS = 30_000;

let win, game, retry, painel = false, contas = [], online = null, updateReady = false, quitting = false, recarregou = 0;

const ninguem = () => powerMonitor.getSystemIdleTime() >= PARADO_S;

const isGame = (url) => { try { return new URL(url).origin === new URL(GAME).origin; } catch { return false; } };
const isWeb = (url) => /^https:\/\//i.test(url);
const openOutside = (url) => { if (isWeb(url)) shell.openExternal(url); };

function layout() {
  const [width, height] = win.getContentSize();
  game.setBounds({ x: 0, y: BARRA, width, height: Math.max(0, height - BARRA) });
  game.setVisible(!painel);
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
    width: 1400, height: 900, minWidth: 900, minHeight: 600, backgroundColor: '#0b0b0d', autoHideMenuBar: true, title: 'Hub Pokeidle',
    titleBarStyle: 'hidden', titleBarOverlay: { color: '#0b0b0d', symbolColor: '#f4f4f5', height: BARRA - 1 },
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
  let travada;
  game.webContents.on('unresponsive', () => { clearTimeout(travada); travada = setTimeout(() => game.webContents.forcefullyCrashRenderer(), TRAVOU_MS); }); // cai em render-process-gone
  game.webContents.on('responsive', () => clearTimeout(travada));
  win.webContents.on('render-process-gone', () => { if (!quitting) { travarCofre(); win.webContents.reload(); } });
  game.webContents.loadURL(GAME);

  teclas(win.webContents);
  teclas(game.webContents);
  setInterval(ler, LER_MS);

  win.on('minimize', travarCofre);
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

// Abrir junto com o Windows. Le do proprio Windows, para o painel mostrar o que vale de verdade.
const comWindows = () => app.isPackaged && app.getLoginItemSettings().openAtLogin;
ipcMain.on('com-windows', (event, on) => {
  if (!fromPanel(event) || !app.isPackaged) return;
  app.setLoginItemSettings({ openAtLogin: on === true });
  tellPanel();
});

const fromPanel = (event) => event.senderFrame === win.webContents.mainFrame;
const tellPanel = () => win.webContents.send('estado', { versao: app.getVersion(), updateReady, online, painel, contas, meta: META, paradas: paradas.lista, comWindows: comWindows(), ...tela, discord: !!discord?.ligado });
ipcMain.on('painel', (event, on) => { if (fromPanel(event)) mostrarPainel(on === true); });
ipcMain.on('estado', (event) => { if (fromPanel(event)) tellPanel(); });
const instalar = () => { if (updateReady && !quitting) { quitting = true; autoUpdater.quitAndInstall(true, true); } };
ipcMain.on('atualizar', (event) => { if (fromPanel(event)) instalar(); });

// Aba Acessos: tudo fica neste computador e nada disto entra em log.
let cofre, travaCofre;
const abrirCofre = () => {
  cofre ??= new Cofre(path.join(app.getPath('userData'), 'acessos.cofre'), {
    proteger: (texto) => safeStorage.encryptString(texto), abrir: (dados) => safeStorage.decryptString(dados),
  });
  return cofre;
};
function travarCofre() {
  clearTimeout(travaCofre);
  if (!cofre?.aberto) return;
  cofre.travar();
  win.setContentProtection(false);
  win.webContents.send('cofre-travou');
}
function usouCofre() { clearTimeout(travaCofre); travaCofre = setTimeout(travarCofre, COFRE_MS); }
const acoesCofre = {
  situacao: (c) => ({ existe: c.existe, protegido: safeStorage.isEncryptionAvailable() }),
  criar: (c, pin) => safeStorage.isEncryptionAvailable()
    ? c.criar(String(pin), contas.filter((x) => x.jogando).map((x) => ({ nome: x.nick, entrar: 'email' })))
    : { erro: 'O Windows não liberou a proteção dos dados. Reinicie o computador e tente de novo.' },
  abrir: (c, pin) => c.abrir(String(pin)),
  travar: () => { travarCofre(); return {}; },
  esqueci: async (c) => {
    const { response } = await dialog.showMessageBox(win, {
      type: 'warning', title: 'Hub Pokeidle', message: 'Apagar os acessos guardados?',
      detail: 'O PIN não pode ser recuperado. Os acessos deste computador serão apagados para sempre e você cria um PIN novo. Suas contas do jogo não mudam.',
      buttons: ['Cancelar', 'Apagar e criar outro PIN'], defaultId: 0, cancelId: 0, noLink: true,
    });
    if (response === 1) { travarCofre(); c.apagar(); }
    return {};
  },
};
const acoesAberto = {
  usar: () => ({}),
  guardar: (c, conta) => c.guardar(conta ?? {}),
  remover: (c, id) => c.remover(id),
  mostrar: (c, id) => ({ senha: c.campo(id, 'senha') }),
  colar: async (c, texto) => {
    const lidas = separar(texto);
    if (!lidas.length) return { erro: 'Não achei nenhuma conta nesse texto. Cole a mensagem inteira, com "01", "02" no começo de cada conta.' };
    const mesmo = (a, b) => a.toLowerCase() === b.toLowerCase();
    c.juntar(lidas.map((n) => ({ ...n, criada: contas.some((x) => mesmo(x.nick, n.nome)) })));
    if (await clipboard.readText().catch(() => '')) clipboard.clear(); // o texto colado tem senhas
    return {};
  },
  copiar: async (c, { id, campo }) => {
    const texto = c.campo(id, campo);
    await clipboard.writeText(texto);
    if (campo === 'senha') setTimeout(async () => { if (await clipboard.readText() === texto) clipboard.clear(); }, COPIA_MS);
    return {};
  },
};
ipcMain.handle('cofre', async (event, acao, dado) => {
  if (!fromPanel(event)) return { erro: 'Não permitido.' };
  const c = abrirCofre();
  try {
    if (Object.hasOwn(acoesAberto, acao)) {
      if (!c.aberto) return { travado: true };
      usouCofre();
      const r = await acoesAberto[acao](c, dado);
      return { ...r, contas: c.aberto ? c.lista() : undefined };
    }
    if (!Object.hasOwn(acoesCofre, acao)) return { erro: 'Não permitido.' };
    const r = await acoesCofre[acao](c, dado);
    // Com os acessos abertos, a janela sai preta em prints e gravacoes de tela.
    if (c.aberto) { win.setContentProtection(true); usouCofre(); return { ...r, contas: c.lista() }; }
    return r;
  } catch { return { erro: 'Não consegui guardar neste computador. Tente de novo.' }; }
});

function mostrarPainel(on) {
  painel = on;
  if (!on) travarCofre();
  layout();
  (painel ? win : game).webContents.focus();
  tellPanel();
}

// F5 recarrega o jogo.
function teclas(contents) {
  contents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F5') { event.preventDefault(); game.webContents.loadURL(GAME); }
  });
}

const ritmo = new Ritmo();
const paradas = new Paradas();
const tela = { pvp: [], noite: null };
const arquivo = (nome) => path.join(app.getPath('userData'), nome);
const gravar = (nome, dados) => { fs.writeFileSync(arquivo(`${nome}.novo`), dados, { mode: 0o600 }); fs.renameSync(arquivo(`${nome}.novo`), arquivo(nome)); };
const lerJson = (nome) => { try { return JSON.parse(fs.readFileSync(arquivo(nome), 'utf8')) ?? {}; } catch { return {}; } };
let historico, metas, discord;
function abrirGuardados() {
  const h = lerJson('historico.json');
  historico = new Historico(h);
  paradas.carregar(h.paradas, historico.amostras.at(-1)?.t);
  metas = lerJson('metas.json');
  discord = new Discord({
    ler: () => (fs.existsSync(arquivo('discord.cofre')) ? safeStorage.decryptString(fs.readFileSync(arquivo('discord.cofre'))) : ''),
    gravar: (link) => gravar('discord.cofre', safeStorage.encryptString(link)),
    apagar: () => fs.rmSync(arquivo('discord.cofre'), { force: true }),
  }, (url, opcoes) => net.fetch(url, opcoes));
}
function salvarHistorico() { try { gravar('historico.json', JSON.stringify({ ...historico.dados(), paradas: paradas.lista })); } catch { /* disco cheio ou ocupado: tenta na proxima */ } }

ipcMain.on('meta', (event, nick, nivel) => {
  if (!fromPanel(event) || typeof nick !== 'string') return;
  if (Number.isSafeInteger(nivel) && nivel > 1 && nivel <= 99_999) metas[nick] = nivel; else delete metas[nick];
  try { gravar('metas.json', JSON.stringify(metas)); } catch { /* vale ate fechar */ }
  ler();
});
ipcMain.handle('discord', async (event, acao, link) => {
  if (!fromPanel(event)) return { erro: 'Não permitido.' };
  try {
    if (acao === 'desligar') return discord.desligar();
    if (acao !== 'ligar') return { erro: 'Não permitido.' };
    if (!safeStorage.isEncryptionAvailable()) return { erro: 'O Windows não liberou a proteção dos dados. Reinicie o computador e tente de novo.' };
    return await discord.ligar(link);
  } catch { return { erro: 'Não consegui guardar o link neste computador.' }; } finally { tellPanel(); }
});
const avisar = (title, body) => {
  const n = new Notification({ title, body });
  n.on('click', () => { if (win.isMinimized()) win.restore(); win.focus(); });
  n.show();
};

function conferir(antes, agora) {
  for (const c of contas) {
    const velha = antes.find((x) => x.nick === c.nick);
    const meta = velha?.meta?.meta;
    if (meta && velha.nivel < meta && c.nivel >= meta) avisar(`${c.nick} chegou ao nível ${meta.toLocaleString('pt-BR')}`, meta === META ? 'O PvP ranqueado está liberado nessa conta.' : 'Meta batida.');
  }
  for (const c of paradas.somar(contas, agora)) {
    avisar(`${c.nick} parou`, c.situacao || 'Abra a hub para ver.');
    discord.parou(c.nick, c.situacao || 'saiu do jogo');
  }
  discord.andar();
  const nova = historico.somar(contas, agora), pvp = historico.pvp(contas, agora);
  for (const [titulo, texto] of pvp.avisar) avisar(titulo, texto);
  tela.pvp = pvp.lista;
  if (nova) { const n = noite(agora); tela.noite = { ...n, contas: historico.resumo(n.de, n.ate) }; }
  if (nova || pvp.avisar.length) salvarHistorico();
  // Todas fora ha 5 minutos e ninguem no computador: abre a pagina de novo, no maximo a cada 30 minutos.
  if (paradas.todasForaHa(contas, agora) > FORA_MS && ninguem() && agora - recarregou > RECARREGAR_MS) { recarregou = agora; game.webContents.loadURL(GAME); }
}

let lendo = false;
async function ler() {
  if (lendo || online === null || game.webContents.isDestroyed()) return;
  if (!online) { // o jogo nao abre: as contas contam como paradas
    contas = contas.map((c) => ({ ...c, jogando: false, atencao: false, situacao: 'sem conexão com o jogo' }));
    conferir(contas, Date.now());
    tellPanel();
    return;
  }
  lendo = true;
  try {
    const lidas = await game.webContents.executeJavaScriptInIsolatedWorld(999, [{ code: `(${coletar})()` }]);
    const agora = Date.now(), antes = contas;
    contas = lidas.map((c) => ritmo.somar(c, agora, metas[c.nick]));
    conferir(antes, agora);
    tellPanel();
  } catch { /* pagina trocando: le de novo na proxima volta */ } finally { lendo = false; }
}

function startUpdates() {
  if (!app.isPackaged) return;
  autoUpdater.logger = null;
  autoUpdater.on('error', () => {}); // sem internet ou sem versao publicada: tenta de novo depois
  autoUpdater.on('update-downloaded', () => { updateReady = true; tellPanel(); });
  const check = () => { if (!updateReady) autoUpdater.checkForUpdates().catch(() => {}); };
  check();
  setInterval(check, UPDATE_EVERY_MS);
  // Instala sozinho quando ninguem mexe no computador, mas so de dia: de madrugada nao ha quem veja se algo falhar.
  setInterval(() => { const h = new Date().getHours(); if (h >= 9 && h < 22 && ninguem()) instalar(); }, 30_000);
}

// Sem isto, um erro do app abriria uma janela de erro e ficaria parado a noite toda.
process.on('uncaughtException', () => { if (app.isReady() && process.uptime() > 60) { quitting = true; app.relaunch(); app.exit(1); } });

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.setAppUserModelId('app.hubpokeidle.desktop');
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.on('before-quit', () => { if (historico) salvarHistorico(); });
  app.on('window-all-closed', () => app.quit());
  app.whenReady().then(() => { powerSaveBlocker.start('prevent-app-suspension'); powerMonitor.on('lock-screen', travarCofre); abrirGuardados(); create(); startUpdates(); });
}
