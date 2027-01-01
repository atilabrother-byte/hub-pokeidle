// Deck Pokeidle: janela propria para o Multi oficial (pokeidle.io/multi) e um painel local.
// O app nao clica nem joga: abre o jogo, le os numeros da tela para o painel e se atualiza.
const { app, BrowserWindow, clipboard, ClipboardItem, Notification, WebContentsView, dialog, ipcMain, nativeImage, net, powerMonitor, powerSaveBlocker, safeStorage, screen, shell } = require('electron');
const { autoUpdater } = require('electron-updater');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { Arte } = require('./arte');
const { Lives } = require('./lives');
const { Posse } = require('./posse');
const { Lugares, lerMarcadores } = require('./lugares');
const { Escada } = require('./escada');
const { Precos } = require('./precos');
const { Cotacoes } = require('./cotacoes');
const { Anotacoes } = require('./anotacoes');
const { Festa } = require('./festa');
const { Desempenho } = require('./desempenho');
const { Posicao } = require('./posicao');
const { montar } = require('./print');
const { trocarIcones } = require('./atalho');
const { agenda } = require('./agenda');
const { Consumo, Diario } = require('./diario');
const { Discord } = require('./discord');
const { Historico, fimDaSemana, noite } = require('./historico');
const { Paradas } = require('./paradas');
const { Cofre } = require('./cofre');
const { separar } = require('./colar');
const { META, Ritmo, coletar } = require('./leitura');

// O app ja se chamou Hub Pokeidle. A pasta dos dados continua a mesma, senao os logins se perdem.
const PASTA = path.join(app.getPath('appData'), 'Hub Pokeidle');
app.setPath('userData', PASTA);
app.setPath('sessionData', PASTA);

// HUB_JOGO so existe para testar com uma pagina local, nunca no app instalado.
const GAME = (!app.isPackaged && process.env.HUB_JOGO) || 'https://pokeidle.io/multi';
const BARRA = 54; // igual a --barra em ui/jogo.css
const LER_MS = 5_000;
const UPDATE_EVERY_MS = 5 * 60_000;
const RETRY_MS = 10_000;
const PARADO_S = 3 * 60;
const FORA_MS = 5 * 60_000, RECARREGAR_MS = 30 * 60_000, TRAVOU_MS = 60_000;
const COFRE_MS = 2 * 60_000; // a aba Acessos trava depois disso sem uso
const COPIA_MS = 30_000;
const ABERTURA_MS = 1_100; // a Pokebola abre antes de o jogo aparecer
const BONUS_MS = 10 * 60_000; // avisa antes de um bonus acabar

const LISTA = 'https://raw.githubusercontent.com/atilabrother-byte/hub-pokeidle/main/dados/tierlist.json', LISTA_MS = 6 * 36e5;
const NOVIDADES = LISTA.replace('tierlist', 'novidades'), NOVIDADES_MS = 36e5;
const MERCADO = 'https://pokeidlelab.com.br', MERCADO_MS = 10 * 60_000; // fecha o site depois disso sem ser visto
const LIVES_MS = 15_000;

let win, mini, game, retry, abrindo = true, painel = false, contas = [], online = null, updateReady = false, versaoNova = '', conferiu = 0, quitting = false, recarregou = 0;

const ninguem = () => powerMonitor.getSystemIdleTime() >= PARADO_S;

const isGame = (url) => { try { return new URL(url).origin === new URL(GAME).origin; } catch { return false; } };
const isWeb = (url) => /^https:\/\//i.test(url);
const openOutside = (url) => { if (isWeb(url)) shell.openExternal(url); };

function layout() {
  const [width, height] = win.getContentSize();
  game.setBounds({ x: 0, y: BARRA, width, height: Math.max(0, height - BARRA) });
  game.setVisible(!painel && !abrindo);
  // Lives e Mercado so aparecem no espaco que a aba reserva. Escondida, a live fica pequena: a qualidade automatica cai junto.
  const noPalco = (tela, nome) => {
    const area = painel && palco.find((p) => p.qual === nome)?.area, ver = !!area;
    if (nome !== 'Mercado') tela.webContents.setZoomFactor(ver ? Math.min(1, Math.max(0.5, area.width / LIVE_L)) : 1); // meia janela: encolhe a pagina para caber video e chat
    tela.setBounds(ver ? area : { x: 0, y: BARRA, width: 426, height: 240 });
    tela.setVisible(ver && !falhou.has(tela));
  };
  for (const [site, tela] of lives?.telas ?? []) noPalco(tela, site);
  const { aberta, x } = gaveta;
  if (gaveta.tela) {
    const [l, a] = TAM_GAVETA[aberta] ?? [0, 0];
    gaveta.tela.setVisible(!!aberta && !abrindo);
    if (aberta) gaveta.tela.setBounds({ x: Math.max(0, Math.min(x, width - l)), y: BARRA, width: Math.min(l, width), height: Math.min(a, Math.max(0, height - BARRA)) });
  }
  festeiro.tela?.setBounds({ x: Math.max(0, Math.round((width - FESTA_L) / 2)), y: BARRA + 14, width: Math.min(FESTA_L, width), height: FESTA_A });
  if (mercado) {
    noPalco(mercado, 'Mercado');
    clearTimeout(fechaMercado);
    if (!(painel && palco.some((p) => p.qual === 'Mercado'))) fechaMercado = setTimeout(() => { win.contentView.removeChildView(mercado); mercado.webContents.close(); mercado = null; }, MERCADO_MS);
  }
}

const LIVE_L = 1240;
let palco = [], lives, mercado, fechaMercado, paginaMercado, posse, arte, lista, lugares, escada;
const falhou = new Set();
const gaveta = { tela: null, aberta: '', x: 0 }, TAM_GAVETA = { calculadora: [400, 890], notas: [460, 520], versao: [420, 470] };
const festeiro = { tela: null, fila: [], mostrando: false }, FESTA_L = 600, FESTA_A = 250;
let precos, cotacoes, anotacoes;
const festa = new Festa();

// Telas pequenas do proprio Deck por cima do jogo: a gaveta (calculadora e notas) e a comemoracao.
function telaDoDeck(pagina) {
  const t = new WebContentsView({ webPreferences: { preload: path.join(__dirname, 'preload.js'), sandbox: true, contextIsolation: true } });
  t.setBackgroundColor('#00000000');
  t.setVisible(false);
  t.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  t.webContents.on('will-navigate', (ev) => ev.preventDefault());
  t.webContents.loadFile(path.join(__dirname, 'ui', pagina));
  win.contentView.addChildView(t);
  return t;
}
const daGaveta = (event) => !!gaveta.tela && event.senderFrame === gaveta.tela.webContents.mainFrame;
function abrirGaveta(qual) {
  const nova = qual && !gaveta.tela;
  gaveta.aberta = qual;
  if (nova) { gaveta.tela = telaDoDeck('gaveta.html'); gaveta.tela.webContents.on('did-finish-load', () => { contarGaveta(); gaveta.tela.webContents.send('abrir', gaveta.aberta); }); teclas(gaveta.tela.webContents); }
  else if (qual) { win.contentView.addChildView(gaveta.tela); gaveta.tela.webContents.send('abrir', qual); } // de novo por ultimo: fica por cima
  layout();
  (qual ? gaveta.tela : painel ? win : game).webContents.focus();
  tellPanel();
}
ipcMain.on('gaveta', (event, qual, x) => {
  if (!fromPanel(event) && !daGaveta(event)) return;
  if (Number.isFinite(x)) gaveta.x = Math.round(x);
  abrirGaveta(Object.hasOwn(TAM_GAVETA, qual) && qual !== gaveta.aberta ? qual : '');
});
const contarGaveta = () => { if (gaveta.tela && gaveta.aberta) gaveta.tela.webContents.send('estado', { versao: app.getVersion(), updateReady, nova: versaoNova, conferiu, conferidoJogo: novas?.conferido ?? '', contas: contas.map(({ nick, coins, gemas, diamantes, jogando, noite }) => ({ nick, coins, gemas, diamantes, jogando, noite })), animar: !ajustes?.parado }); };
ipcMain.handle('versoes', (event) => (daGaveta(event) ? JSON.parse(fs.readFileSync(path.join(__dirname, 'dados', 'versoes.json'), 'utf8')) : []));
const acoesNotas = { ver: () => {}, escrever: (i, t) => anotacoes.escrever(i, t), ir: (i) => anotacoes.ir(i), nova: () => anotacoes.nova(), apagar: (i) => anotacoes.apagar(i) };
ipcMain.handle('notas', (event, acao, i, texto) => {
  if (!daGaveta(event) || !Object.hasOwn(acoesNotas, acao)) return null;
  acoesNotas[acao](i, texto);
  if (acao !== 'ver') { try { gravar('notas.json', JSON.stringify(anotacoes.dados())); } catch { return { erro: 'Não consegui guardar neste computador.' }; } }
  tellPanel();
  return anotacoes.dados();
});
ipcMain.handle('cotacoes', async (event, qual, n) => {
  if (!daGaveta(event)) return null;
  if (qual) cotacoes.digitar(qual, n, Date.now());
  const mudou = await cotacoes.atualizar(Date.now());
  if (mudou || qual) try { gravar('cotacoes.json', JSON.stringify(cotacoes.dados())); } catch { /* vale ate fechar */ }
  return { ...cotacoes.dados(), mercado: precos.coinsPorGema() };
});
ipcMain.handle('copiar', async (event, texto) => { if (!daGaveta(event) || !/^\d{1,16}([.,]\d{1,2})?$/.test(texto)) return false; await clipboard.writeText(texto); return true; });
// Tracker publico do jogo, so para as contas abertas no Deck. Nos testes com pagina local so consulta se HUB_TRACKER disser onde.
const TRACKER = app.isPackaged || !process.env.HUB_JOGO ? undefined : process.env.HUB_TRACKER ?? null;
let desempenho, posicoes;
const verLutas = (nick) => (TRACKER === null ? null : (desempenho ??= new Desempenho(buscarJson, TRACKER)).ver(nick));
const melhorConta = () => [...(tela.pvp ?? [])].sort((a, b) => b.pr - a.pr)[0]?.nick;
async function lerPosicao() {
  const nick = melhorConta(), d = nick && await verLutas(nick);
  if (!d?.rank || posicoes.contas[nick]?.ultimo?.em === d.em) return;
  posicoes.somar(nick, d.rank, d.em);
  try { gravar('posicoes.json', JSON.stringify(posicoes.dados())); } catch { /* grava na proxima */ }
  tellPanel();
}
ipcMain.handle('desempenho', (event, nick) => (fromPanel(event) && contas.some((c) => c.nick && c.nick === nick) ? verLutas(nick) : null));
ipcMain.handle('precos', (event) => (fromPanel(event) ? { itens: precos.publico(), gema: precos.coinsPorGema() } : null));

// Uma comemoracao por vez. Com a janela escondida, a aba Acessos aberta ou as animacoes desligadas, nao aparece.
function festejar(lista) {
  if (!lista.length || ajustes.parado || win.isMinimized() || cofre?.aberto) return;
  festeiro.fila.push(...lista); festeiro.fila.splice(4);
  if (!festeiro.mostrando) proximaFesta();
}
function proximaFesta() {
  const f = festeiro.fila.shift();
  clearTimeout(festeiro.relogio);
  festeiro.mostrando = !!f;
  if (!f) { const t = festeiro.tela; festeiro.tela = null; if (t) { win.contentView.removeChildView(t); t.webContents.close(); } return; }
  const mostrar = () => { festeiro.tela.setVisible(true); festeiro.tela.webContents.send('festa', f); };
  if (festeiro.tela) mostrar(); else { festeiro.tela = telaDoDeck('festa.html'); if (gaveta.tela) win.contentView.addChildView(gaveta.tela); layout(); festeiro.tela.webContents.on('did-finish-load', mostrar); }
  festeiro.relogio = setTimeout(proximaFesta, 9_000); // se a tela nao responder, some assim mesmo
}
ipcMain.on('festa-fim', (event) => { if (festeiro.tela && event.senderFrame === festeiro.tela.webContents.mainFrame) proximaFesta(); });
const novaTela = (partition) => {
  const tela = new WebContentsView({ webPreferences: { partition, sandbox: true, contextIsolation: true, backgroundThrottling: false } });
  tela.webContents.session.setPermissionRequestHandler((_c, permission, done) => done(permission === 'fullscreen'));
  tela.setBackgroundColor('#151013');
  win.contentView.addChildView(tela);
  // Site fora do ar: some da frente, mostra o recado do painel e tenta de novo.
  const c = tela.webContents;
  c.on('did-fail-load', (_e, code, _d, url, principal) => { if (!principal || code === -3) return; falhou.add(tela); layout(); setTimeout(() => { if (!c.isDestroyed() && falhou.has(tela)) c.loadURL(url).then(() => { falhou.delete(tela); layout(); }, () => {}); }, 30_000); });
  c.on('did-navigate', () => { falhou.delete(tela); layout(); }); // o zoom e por site: volta a valer a cada pagina
  return tela;
};
ipcMain.on('palco', (event, lista) => {
  if (!fromPanel(event) || !Array.isArray(lista)) return;
  palco = lista.slice(0, 2).map((p) => ({ qual: p?.qual, n: ['x', 'y', 'width', 'height'].map((k) => Math.round(Number(p?.area?.[k]))) })).filter((p) => ['Twitch', 'Kick', 'Mercado'].includes(p.qual) && p.n.every((v) => Number.isFinite(v) && v >= 0)).map(({ qual, n }) => ({ qual, area: { x: n[0], y: Math.max(BARRA, n[1]), width: n[2], height: n[3] } }));
  layout();
});

// Mercado: o site do PokeIdle Lab, como ele e, numa tela do Deck. Nada e copiado.
ipcMain.on('mercado', (event, pagina) => {
  if (!fromPanel(event) || !/^[a-z-]{2,20}$/.test(pagina)) return;
  const nova = !mercado;
  if (nova) {
    mercado = novaTela('persist:mercado');
    const c = mercado.webContents, dele = (url) => { try { return new URL(url).origin === MERCADO; } catch { return false; } };
    c.setWindowOpenHandler(({ url }) => { if (dele(url)) c.loadURL(url); else openOutside(url); return { action: 'deny' }; });
    c.on('will-navigate', (ev) => { if (!dele(ev.url)) { ev.preventDefault(); openOutside(ev.url); } });
    if (!c.session.listenerCount('will-download')) c.session.on('will-download', (ev) => ev.preventDefault());
  }
  if (nova || paginaMercado !== pagina) mercado.webContents.loadURL(`${MERCADO}/#${pagina}`).catch(() => {});
  paginaMercado = pagina;
  layout();
});

function abrirLives() {
  lives = new Lives({
    ver: () => novaTela('persist:lives'), fora: openOutside, mudou: () => { layout(); tellPanel(); },
    guardar: { ler: () => lerJson('lives.json'), gravar: (d) => { try { gravar('lives.json', JSON.stringify(d)); } catch { /* vale ate fechar */ } } },
    aviso: (titulo, texto, site) => avisar(titulo, texto, () => irPara('lives', site)),
  });
  lives.tirar = (tela) => win.contentView.removeChildView(tela);
  lives.comecar();
  let lendoLives = false;
  setInterval(async () => { if (lendoLives) return; lendoLives = true; try { await lives.ler(contas, Date.now()); tellPanel(); } catch { /* le na proxima volta */ } finally { lendoLives = false; } }, LIVES_MS);
}
const acoesLive = { ligar: (site, canal) => lives.ligar(site, canal), desligar: (site) => lives.desligar(site), entrar: (site) => lives.entrar(site), recarregar: (site) => lives.recarregar(site), inicio: (site) => lives.inicio(site) };
ipcMain.handle('live', (event, acao, site, canal) => (fromPanel(event) && Object.hasOwn(acoesLive, acao) ? acoesLive[acao](site, canal) : { erro: 'Não permitido.' }));
const irPara = (aba, dado) => { mostrarPainel(true); win.webContents.send('ir', aba, dado); };

ipcMain.on('animar', (event, on) => { if (fromPanel(event)) { ajustes.parado = on !== true; salvarAjustes(); tellPanel(); } });
ipcMain.on('tenho', (event, nick, nome, on) => { if (fromPanel(event)) { posse.marcar(nick, nome, on === true); salvarPosse(); tellPanel(); } });
ipcMain.handle('arte', (event, id) => (fromPanel(event) ? (id == null ? arte.mapa() : id === 'folha' ? arte.pixels(arte.publico()?.folha.url) : arte.boneco(Number(id))) : null));
ipcMain.handle('lugares', (event) => (fromPanel(event) ? lugares.publico() : null));
let classes;
// Print do que ele esta vendo no Deck, so para a area de transferencia. Nunca com os acessos: la tem senha.
async function tirarPrint() {
  if (win.isContentProtected() || cofre?.aberto) return { erro: 'Feche os acessos antes do print' };
  const foto = async (c) => { const i = await c.capturePage(), { width: w, height: h } = i.getSize(); return { buf: i.toBitmap(), w, h }; };
  const base = await foto(win.webContents), escala = base.w / win.getContentSize()[0], camadas = [];
  for (const v of win.contentView.children) {
    if (!v.webContents || v.webContents === win.webContents || v.webContents.isDestroyed() || !v.getVisible()) continue;
    const b = v.getBounds(), f = await foto(v.webContents);
    if (f.w) camadas.push({ ...f, x: Math.round(b.x * escala), y: Math.round(b.y * escala), vidro: v === gaveta.tela || v === festeiro.tela });
  }
  if (win.isContentProtected() || !base.w) return { erro: 'Não deu certo, tente de novo' };
  const png = nativeImage.createFromBitmap(montar(base, camadas), { width: base.w, height: base.h }).toPNG();
  await clipboard.write([new ClipboardItem({ 'image/png': new Blob([png], { type: 'image/png' }) })]);
  return {};
}
ipcMain.handle('print', (event, aba) => (!fromPanel(event) ? {} : painel && aba === 'acessos' ? { erro: 'Nos acessos não, por causa das senhas' } : tirarPrint().catch(() => ({ erro: 'Não deu certo, tente de novo' }))));
let chance, passivas;
ipcMain.handle('passivas', (event) => (fromPanel(event) ? (passivas ??= JSON.parse(fs.readFileSync(path.join(__dirname, 'dados', 'passivas.json'), 'utf8'))) : null));
ipcMain.handle('chance', (event) => (fromPanel(event) ? (chance ??= JSON.parse(fs.readFileSync(path.join(__dirname, 'dados', 'chance-time.json'), 'utf8'))) : null));
ipcMain.handle('tier', (event) => { if (!fromPanel(event) || !lista) return null; classes ??= JSON.parse(fs.readFileSync(path.join(__dirname, 'dados', 'classes.json'), 'utf8')).classes; return { ...lista, classes }; });
const salvarPosse = () => { if (!posse.mudou) return; posse.mudou = false; try { gravar('posse.json', JSON.stringify(posse.dados())); } catch { posse.mudou = true; } };

// Tier list: a copia que vem com o Deck, trocada pela do repositorio quando sai uma mais nova.
const buscarJson = async (url) => { const r = await net.fetch(url); if (!r.ok) throw new Error(String(r.status)); return r.json(); };
async function buscarImagem(url) {
  if (!String(url).startsWith('https://pokeidle.io/')) throw new Error('endereco');
  const r = await net.fetch(url);
  if (!r.ok) throw new Error(String(r.status));
  return `data:${/\.webp/.test(url) ? 'image/webp' : 'image/png'};base64,${Buffer.from(await r.arrayBuffer()).toString('base64')}`;
}
async function buscarLista() {
  lista ??= JSON.parse(fs.readFileSync(path.join(__dirname, 'dados', 'tierlist.json'), 'utf8'));
  try { const nova = await buscarJson(LISTA); if (Array.isArray(nova.pokemon) && nova.pokemon.length && nova.atualizado >= lista.atualizado) lista = nova; } catch { /* sem internet: fica a que tem */ }
}

// Novidades do jogo: texto curto, conferido antes de ir para a tela.
let novas = null;
function lerNovidades(j) {
  const dia = (d) => (/^\d{4}-\d{2}(-\d{2})?$/.test(d) ? d : ''), texto = (t, n) => String(t ?? '').slice(0, n);
  if (!Array.isArray(j?.itens) || !dia(j.conferido)) return null;
  return { conferido: j.conferido, itens: j.itens.slice(0, 8).filter((x) => x?.titulo).map((x) => ({ data: dia(x.data), titulo: texto(x.titulo, 90), texto: texto(x.texto, 320), tier: x.tier === true })) };
}
async function buscarNovidades() {
  novas ??= lerNovidades(JSON.parse(fs.readFileSync(path.join(__dirname, 'dados', 'novidades.json'), 'utf8')));
  try { const n = lerNovidades(await buscarJson(NOVIDADES)); if (n && n.conferido >= (novas?.conferido ?? '')) { novas = n; tellPanel(); } } catch { /* sem internet: fica a que tem */ }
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
    show: false, width: 1400, height: 900, minWidth: 900, minHeight: 600, backgroundColor: '#0b0b0d', autoHideMenuBar: true, title: 'Deck Pokeidle', icon: path.join(__dirname, 'ui', 'deck-master.ico'),
    titleBarStyle: 'hidden', // os botoes da janela sao desenhados na barra, com o visual do jogo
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
  win.on('restore', () => tellPanel());
  win.on('resize', layout);
  win.on('maximize', () => tellPanel());
  win.on('unmaximize', () => tellPanel());
  layout();
  // So aparece com a primeira pintura pronta, sem piscar branco.
  const mostrar = () => { if (win.isVisible()) return; win.maximize(); setTimeout(() => { abrindo = false; layout(); }, ABERTURA_MS); };
  win.once('ready-to-show', mostrar);
  setTimeout(mostrar, 5_000);
  win.on('close', (event) => {
    if (quitting) return;
    event.preventDefault();
    const choice = dialog.showMessageBoxSync(win, {
      type: 'question', title: 'Deck Pokeidle', message: 'Fechar o Deck?',
      detail: 'Se fechar, as contas saem do jogo. Para continuar jogando com a janela escondida, minimize.',
      buttons: ['Minimizar', 'Fechar', 'Cancelar'], defaultId: 0, cancelId: 2, noLink: true,
    });
    if (choice === 0) win.minimize();
    if (choice === 1) { quitting = true; app.quit(); }
  });
}

// Janelinha sempre visivel: so luz, nome e nivel de cada conta. O preload e o mesmo, mas os comandos dela nao valem.
function janelinha(on) {
  if (!on) { mini?.destroy(); mini = null; return; }
  if (mini) return;
  const { x, y } = ajustes.mini ?? {}, area = screen.getPrimaryDisplay().workArea;
  const cabe = Number.isInteger(x) && Number.isInteger(y) && screen.getAllDisplays().some(({ workArea: a }) => x >= a.x && y >= a.y && x < a.x + a.width - 60 && y < a.y + a.height - 40);
  mini = new BrowserWindow({
    width: 264, height: 132, x: cabe ? x : area.x + area.width - 280, y: cabe ? y : area.y + area.height - 148, frame: false, resizable: false, maximizable: false, minimizable: false, fullscreenable: false,
    skipTaskbar: true, alwaysOnTop: true, show: false, backgroundColor: '#151518', title: 'Deck Pokeidle', webPreferences: { preload: path.join(__dirname, 'preload.js'), sandbox: true, contextIsolation: true },
  });
  mini.setAlwaysOnTop(true, 'floating');
  mini.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mini.webContents.on('will-navigate', (event) => event.preventDefault());
  mini.webContents.on('did-finish-load', () => { tellPanel(); mini?.showInactive(); });
  mini.on('moved', () => { const [mx, my] = mini.getPosition(); ajustes.mini = { x: mx, y: my }; salvarAjustes(); });
  mini.on('close', () => { mini = null; if (!quitting) { ajustes.janelinha = false; salvarAjustes(); tellPanel(); } });
  mini.loadFile(path.join(__dirname, 'ui', 'mini.html'));
}
ipcMain.on('janelinha', (event, on) => {
  if (!fromPanel(event)) return;
  ajustes.janelinha = on === true;
  janelinha(ajustes.janelinha);
  salvarAjustes(); tellPanel();
});
ipcMain.on('abrir-deck', (event) => { if (mini && event.senderFrame === mini.webContents.mainFrame) { if (win.isMinimized()) win.restore(); win.focus(); } });

// Abrir junto com o Windows. Le do proprio Windows, para o painel mostrar o que vale de verdade.
const comWindows = () => app.isPackaged && app.getLoginItemSettings().openAtLogin;
ipcMain.on('com-windows', (event, on) => {
  if (!fromPanel(event) || !app.isPackaged) return;
  app.setLoginItemSettings({ openAtLogin: on === true });
  tellPanel();
});

// O programa trocou de nome junto com o app: se o Windows abria o antigo, passa a abrir este.
function manterInicio() {
  if (!app.isPackaged || comWindows()) return;
  if (app.getLoginItemSettings({ path: path.join(path.dirname(process.execPath), 'Hub Pokeidle.exe') }).openAtLogin) app.setLoginItemSettings({ openAtLogin: true });
}

const fromPanel = (event) => event.senderFrame === win.webContents.mainFrame;
function tellPanel() {
  mini?.webContents.send('estado', { contas: contas.map(({ vaga, nick, nivel, jogando, atencao, situacao }) => ({ vaga, nick, nivel, jogando, atencao, situacao })), online });
  contarGaveta();
  contarPainel();
}
const SEMANA_MS = 7 * 864e5;
function verPosicao() {
  const nick = posicoes && melhorConta(), agora = Date.now(), virada = fimDaSemana(agora) - SEMANA_MS, p = nick && posicoes.publico(nick, agora, virada);
  return p ? { ...p, viradas: Array.from({ length: 9 }, (_, i) => virada - i * SEMANA_MS) } : null;
}
const contarPainel = () => win.webContents.send('estado', { versao: app.getVersion(), updateReady, versaoNova, online, painel, contas, meta: META, paradas: paradas.lista, comWindows: comWindows(), escondido: win.isMinimized(), ...tela, discord: !!discord?.ligado, janelinha: !!ajustes?.janelinha, animar: !ajustes?.parado, maximizada: win.isMaximized(), gaveta: gaveta.aberta, notas: anotacoes?.escritas ?? 0, posicao: verPosicao(), lives: lives?.publico(contas) ?? null,
  // O que e grande so vai com o painel aberto.
  ...(painel && diario && !win.isMinimized() ? { agenda: agenda(Date.now()), marcas: diario.hoje(Date.now()), horas: diario.horas, hunts: diario.ranking().slice(0, 60), recordes: diario.recordes, achados: diario.achados.slice(-12), seguidas: diario.seguidas, posse: posse.lista(), escada: escada.publico(Date.now()), novidades: novas && { ...novas, tier: lista?.atualizado } } : {}) });
ipcMain.on('painel', (event, on) => { if (fromPanel(event)) mostrarPainel(on === true); });
ipcMain.on('estado', (event) => { if (fromPanel(event)) tellPanel(); });
const instalar = () => { if (updateReady && !quitting) { quitting = true; autoUpdater.quitAndInstall(true, true); } };
ipcMain.on('atualizar', (event) => { if (fromPanel(event) || daGaveta(event)) instalar(); });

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
      type: 'warning', title: 'Deck Pokeidle', message: 'Apagar os acessos guardados?',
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

const acoesJanela = { minimizar: () => win.minimize(), tamanho: () => (win.isMaximized() ? win.unmaximize() : win.maximize()), fechar: () => win.close() };
ipcMain.on('janela', (event, acao) => { if (fromPanel(event) && Object.hasOwn(acoesJanela, acao)) acoesJanela[acao](); });

function mostrarPainel(on) {
  painel = on;
  if (!on) travarCofre();
  gaveta.aberta = '';
  if (on) medirMemoria();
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
let historico, metas, discord, diario, ajustes;
const consumo = new Consumo();
const salvarAjustes = () => { try { gravar('ajustes.json', JSON.stringify(ajustes)); } catch { /* vale ate fechar */ } };
function abrirGuardados() {
  const h = lerJson('historico.json');
  historico = new Historico(h);
  paradas.carregar(h.paradas, historico.amostras.at(-1)?.t);
  metas = lerJson('metas.json');
  diario = new Diario(lerJson('diario.json'));
  ajustes = lerJson('ajustes.json');
  delete ajustes.telas; // opcao que saiu na 4.2.2
  posse = new Posse(lerJson('posse.json'));
  lugares = new Lugares(lerJson('lugares.json'));
  buscarJson('https://pokeidle.io/assets/world/map-markers.json').then((j) => { lugares.site = lerMarcadores(j); }).catch(() => {});
  arte = new Arte(buscarJson, { ler: () => lerJson('arte.json'), gravar: (d) => gravar('arte.json', JSON.stringify(d)) }, buscarImagem);
  escada = new Escada(lerJson('escada.json'));
  posicoes = new Posicao(lerJson('posicoes.json'));
  setInterval(() => lerPosicao().catch(() => {}), 60_000); // a consulta de verdade sai a cada 10 minutos
  setTimeout(() => lerPosicao().catch(() => {}), 20_000);
  precos = new Precos(lerJson('precos.json'));
  cotacoes = new Cotacoes(lerJson('cotacoes.json'), buscarJson);
  anotacoes = new Anotacoes(lerJson('notas.json'), diario.notas);
  buscarLista();
  setInterval(buscarLista, LISTA_MS);
  buscarNovidades();
  setInterval(() => { buscarNovidades(); }, NOVIDADES_MS);
  discord = new Discord({
    ler: () => (fs.existsSync(arquivo('discord.cofre')) ? safeStorage.decryptString(fs.readFileSync(arquivo('discord.cofre'))) : ''),
    gravar: (link) => gravar('discord.cofre', safeStorage.encryptString(link)),
    apagar: () => fs.rmSync(arquivo('discord.cofre'), { force: true }),
  }, (url, opcoes) => net.fetch(url, opcoes));
}
function salvarHistorico() { try { gravar('historico.json', JSON.stringify({ ...historico.dados(), paradas: paradas.lista })); gravar('diario.json', JSON.stringify(diario.dados())); } catch { /* disco cheio ou ocupado: tenta na proxima */ } }

ipcMain.on('meta', (event, nick, nivel) => {
  if (!fromPanel(event) || typeof nick !== 'string') return;
  if (Number.isSafeInteger(nivel) && nivel > 1 && nivel <= 99_999) metas[nick] = nivel; else delete metas[nick];
  try { gravar('metas.json', JSON.stringify(metas)); } catch { /* vale ate fechar */ }
  ler();
});
ipcMain.on('marcar', (event, nick, item, on) => { if (fromPanel(event)) { diario.marcar(nick, item, on === true, Date.now()); salvarHistorico(); tellPanel(); } });
ipcMain.handle('discord', async (event, acao, link) => {
  if (!fromPanel(event)) return { erro: 'Não permitido.' };
  try {
    if (acao === 'desligar') return discord.desligar();
    if (acao !== 'ligar') return { erro: 'Não permitido.' };
    if (!safeStorage.isEncryptionAvailable()) return { erro: 'O Windows não liberou a proteção dos dados. Reinicie o computador e tente de novo.' };
    return await discord.ligar(link);
  } catch { return { erro: 'Não consegui guardar o link neste computador.' }; } finally { tellPanel(); }
});
const avisar = (title, body, aoClicar) => {
  const n = new Notification({ title, body });
  n.on('click', () => { if (win.isMinimized()) win.restore(); win.focus(); aoClicar?.(); });
  n.show();
};

function conferir(antes, agora) {
  for (const c of contas) {
    const velha = antes.find((x) => x.nick === c.nick);
    const meta = velha?.meta?.meta;
    if (meta && velha.nivel < meta && c.nivel >= meta) avisar(`${c.nick} chegou ao nível ${meta.toLocaleString('pt-BR')}`, meta === META ? 'O PvP ranqueado está liberado nessa conta.' : 'Meta batida.');
  }
  for (const c of paradas.somar(contas, agora)) {
    avisar(`${c.nick} parou`, c.situacao || 'Abra o Deck para ver.');
    discord.parou(c.nick, c.situacao || 'saiu do jogo');
  }
  discord.andar();
  const nova = historico.somar(contas, agora), pvp = historico.pvp(contas, agora);
  for (const [titulo, texto] of pvp.avisar) avisar(titulo, texto);
  const achados = diario.somar(contas, agora);
  for (const a of achados) avisar(`${a.n} achou algo raro`, a.texto);
  festejar(festa.somar(contas, achados, agora));
  avisosDeHora(agora);
  tela.pvp = pvp.lista;
  if (nova) { medirMemoria(); const n = noite(agora); tela.noite = { ...n, contas: historico.resumo(n.de, n.ate) }; if (!n.correndo) for (const r of tela.noite.contas) diario.recorde(r.nick, 'noite', r.nivelAte - r.nivelDe, n.de); }
  if (nova || pvp.avisar.length) salvarHistorico();
  // Todas fora ha 5 minutos e ninguem no computador: abre a pagina de novo, no maximo a cada 30 minutos.
  if (paradas.todasForaHa(contas, agora) > FORA_MS && ninguem() && agora - recarregou > RECARREGAR_MS) { recarregou = agora; game.webContents.loadURL(GAME); }
}

// Fim de inscricao (1 hora antes), fim de bonus (10 minutos antes) e estoque acabando. Uma vez cada.
function avisosDeHora(agora) {
  const novo = (chave) => { if (historico.avisos[chave]) return false; historico.avisos[chave] = agora; return true; };
  for (const x of agenda(agora)) if (x.inscricao && contas.some((c) => c.jogando) && x.quando - agora <= 60 * 60_000 && novo(`agenda ${x.nome} ${x.quando}`)) avisar(`${x.nome} em menos de 1 hora`, x.inscricao);
  const acabam = new Map();
  for (const c of contas) {
    if (!c.jogando) continue;
    const bonus = [...(c.bonus ?? []), ...Object.entries(c.lives ?? {}).filter(([, l]) => l?.ate).map(([nome, l]) => ({ nome: `Bônus da ${nome}`, ate: l.ate }))];
    for (const b of bonus) if (b.ate > agora && b.ate - agora <= BONUS_MS && novo(`bonus ${c.nick} ${b.nome} ${Math.round(b.ate / BONUS_MS)}`)) acabam.set(b.nome, [...(acabam.get(b.nome) ?? []), c.nick]);
    for (const e of c.estoque ?? []) if (['pocao', 'revive'].includes(e.id) && e.dura && e.dura < 60 * 60_000 && novo(`estoque ${c.nick} ${e.id} ${Math.floor(agora / (6 * 60 * 60_000))}`)) avisar(`${c.nick}: ${e.nome} acaba em menos de 1 hora`, 'Compre mais ou ligue a compra automática do jogo.');
  }
  for (const [nome, nicks] of acabam) avisar(`${nome} acaba em 10 minutos`, nicks.join(', '));
}

function medirMemoria() {
  const usa = app.getAppMetrics().reduce((t, p) => t + p.memory.workingSetSize * 1024, 0);
  const doJogo = app.getAppMetrics().find((p) => p.pid === game.webContents.getOSProcessId());
  tela.memoria = { jogo: doJogo ? doJogo.memory.workingSetSize * 1024 : 0, usa, total: os.totalmem(), livre: os.freemem() };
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
    contas = lidas.map((c) => ({ ...ritmo.somar(c, agora, metas[c.nick]), estoque: consumo.somar(c, agora) }));
    posse.somar(contas); salvarPosse();
    lugares.somar(contas);
    escada.somar(contas, agora);
    if (escada.mudou) { escada.mudou = false; try { gravar('escada.json', JSON.stringify(escada.dados())); } catch { escada.mudou = true; } }
    precos.somar(contas, agora);
    if (precos.mudou) { precos.mudou = false; try { gravar('precos.json', JSON.stringify(precos.dados())); } catch { precos.mudou = true; } }
    for (const c of contas) { delete c.mapa; delete c.tabela; delete c.precos; }
    if (lugares.mudou) { lugares.mudou = false; try { gravar('lugares.json', JSON.stringify(lugares.dados())); win.webContents.send('lugares'); } catch { lugares.mudou = true; } }
    conferir(antes, agora);
    tellPanel();
  } catch { /* pagina trocando: le de novo na proxima volta */ } finally { lendo = false; }
}

function startUpdates() {
  if (!app.isPackaged) return;
  autoUpdater.logger = null;
  autoUpdater.on('error', () => {}); // sem internet ou sem versao publicada: tenta de novo depois
  autoUpdater.on('update-downloaded', (i) => { updateReady = true; versaoNova = /^\d[\w.-]{0,20}$/.test(i?.version) ? i.version : ''; tellPanel(); });
  const check = () => { if (!updateReady) autoUpdater.checkForUpdates().then(() => { conferiu = Date.now(); contarGaveta(); }, () => {}); };
  check();
  setInterval(check, UPDATE_EVERY_MS);
  // Instala sozinho quando ninguem mexe no computador, mas so de dia: de madrugada nao ha quem veja se algo falhar.
  setInterval(() => { const h = new Date().getHours(); if (h >= 9 && h < 22 && ninguem()) instalar(); }, 30_000);
}

// Sem isto, um erro do app abriria uma janela de erro e ficaria parado a noite toda.
process.on('uncaughtException', () => { if (app.isReady() && process.uptime() > 60) { quitting = true; app.relaunch(); app.exit(1); } });

function iconeNovo() {
  if (process.platform !== 'win32' || !app.isPackaged) return;
  const menu = path.join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs'), fixos = path.join(app.getPath('appData'), 'Microsoft', 'Internet Explorer', 'Quick Launch', 'User Pinned', 'TaskBar');
  try {
    const { trocados } = trocarIcones({ shell, pastas: [app.getPath('desktop'), menu, fixos], exe: process.execPath, origem: path.join(__dirname, 'ui', 'deck-master.ico'), destino: app.getPath('userData') });
    if (trocados) require('child_process').execFile(path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'ie4uinit.exe'), ['-show'], () => {}); // pede ao Windows que redesenhe os icones
  } catch { /* o icone nao pode impedir o Deck de abrir */ }
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.setAppUserModelId('app.hubpokeidle.desktop');
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.on('before-quit', () => { if (historico) salvarHistorico(); });
  app.on('window-all-closed', () => app.quit());
  app.whenReady().then(() => { powerSaveBlocker.start('prevent-app-suspension'); powerMonitor.on('lock-screen', travarCofre); abrirGuardados(); manterInicio(); create(); iconeNovo(); abrirLives(); janelinha(!!ajustes.janelinha); startUpdates(); });
}
