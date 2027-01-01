// Lives da Twitch e da Kick dentro do Deck, sem som. O Deck abre a pagina e le os pontos que ela mostra.
// Quem resgata e ele: os termos das duas proibem acesso automatizado.
const SITES = {
  Twitch: { url: (canal) => `https://www.twitch.tv/${canal}`, entrar: 'https://www.twitch.tv/login', hosts: ['twitch.tv'], precos: { xp: 300, captura: 500, shiny: 1000 } },
  Kick: { url: (canal) => `https://kick.com/${canal}`, entrar: 'https://kick.com/', hosts: ['kick.com'], precos: { xp: 200, captura: 500, shiny: 1000 } },
};
const LOGINS = ['accounts.google.com', 'appleid.apple.com', 'facebook.com', 'amazon.com', 'id.kick.com', 'passport.twitch.tv'];
const AVISO_MS = 3 * 36e5;

// "1.234", "1,2 mil", "12.5K"
function numeroDe(texto) {
  const m = /^\s*(\d[\d.,\s\u00a0]*?)\s*(mil|mi|k|m)?\s*$/i.exec(String(texto ?? ''));
  if (!m) return null;
  const sufixo = (m[2] ?? '').toLowerCase();
  if (!sufixo) return Number(m[1].replace(/\D/g, ''));
  return Math.round(Number(m[1].replace(/\s/g, '').replace(',', '.')) * (sufixo === 'mi' || sufixo === 'm' ? 1e6 : 1e3));
}

// "biscoitao", "@biscoitao" ou o endereco inteiro.
function canalDe(texto) {
  const t = String(texto ?? '').trim().replace(/^@/, ''), m = /^(?:https?:\/\/)?(?:www\.|m\.)?(?:twitch\.tv|kick\.com)\/([^/?#\s]+)/i.exec(t);
  const canal = (m ? m[1] : t).toLowerCase();
  return /^[a-z0-9_-]{2,30}$/.test(canal) ? canal : null;
}

const dono = (url, hosts) => { try { const u = new URL(url); return u.protocol === 'https:' && hosts.some((h) => u.hostname === h || u.hostname.endsWith(`.${h}`)); } catch { return false; } };

// Roda na pagina da live, num mundo separado. So le.
function lerPagina(site) {
  const t = (s) => document.querySelector(s)?.textContent.trim() ?? '';
  const video = [...document.querySelectorAll('video')].find((v) => v.readyState >= 2 && !v.paused && !(v.duration < 1e6));
  if (site === 'Twitch') {
    return { logado: !!document.querySelector('[data-a-target="user-menu-toggle"]'), aoVivo: !!video, pontos: t('[data-test-selector="copo-balance-string"]') || t('[data-test-selector="community-points-summary"] button'), bau: !!document.querySelector('[class*="claimable-bonus"]') };
  }
  const rodape = document.querySelector('#chatroom-footer');
  return { logado: !!rodape && !document.querySelector('[data-testid="login"]'), aoVivo: !!video, pontos: [...(rodape?.querySelectorAll('button') ?? [])].map((b) => b.textContent.trim()).find((x) => /^\d[\d.,]*\s*(k|m|mil|mi)?$/i.test(x)) ?? '', bau: false };
}

// O que da para resgatar e quando avisar.
function resgate(site, pontos, bonusAte, agora) {
  const preco = SITES[site].precos.xp;
  if (pontos == null) return { preco, horas: 0, falta: null, hora: false };
  return { preco, horas: Math.floor(pontos / preco), falta: Math.max(0, preco - pontos), hora: pontos >= preco && !(bonusAte > agora + 10 * 60_000) };
}

class Lives {
  // ver(opcoes) cria a tela; mudou() avisa o painel; aviso(titulo, texto, site) mostra a notificacao.
  constructor({ ver, guardar, mudou, aviso, fora }) {
    Object.assign(this, { ver, guardar, mudou, aviso, fora });
    this.telas = new Map(); this.estado = {}; this.avisou = {};
    this.ajustes = guardar.ler() ?? {};
    for (const s in SITES) this.ajustes[s] ??= { canal: '', ligada: false };
    this.ajustes.canais ??= {};
  }

  comecar() { for (const s in SITES) if (this.ajustes[s].ligada && this.ajustes[s].canal) this.abrir(s); }

  abrir(site, url) {
    let tela = this.telas.get(site);
    if (!tela) {
      tela = this.ver(site);
      this.telas.set(site, tela);
      const c = tela.webContents, hosts = SITES[site].hosts;
      c.setAudioMuted(true);
      c.setWindowOpenHandler(({ url: u }) => {
        if (dono(u, hosts) || dono(u, LOGINS) || u === 'about:blank') return { action: 'allow', overrideBrowserWindowOptions: { width: 560, height: 720, autoHideMenuBar: true, webPreferences: { preload: undefined, sandbox: true, nodeIntegration: false, contextIsolation: true } } };
        this.fora(u);
        return { action: 'deny' };
      });
      c.on('did-create-window', (j) => j.webContents.setAudioMuted(true));
      c.on('will-navigate', (ev) => { if (!dono(ev.url, hosts) && !dono(ev.url, LOGINS)) { ev.preventDefault(); this.fora(ev.url); } });
      c.on('render-process-gone', () => { this.fechar(site); this.mudou(); });
    }
    this.estado[site] = { desde: Date.now() };
    tela.webContents.loadURL(url ?? SITES[site].url(this.ajustes[site].canal)).catch(() => {});
    return tela;
  }

  fechar(site) { const t = this.telas.get(site); this.telas.delete(site); delete this.estado[site]; if (t) { this.tirar?.(t); if (!t.webContents.isDestroyed()) t.webContents.close(); } }

  ligar(site, texto) {
    if (!SITES[site]) return { erro: 'Não permitido.' };
    const canal = canalDe(texto);
    if (!canal) return { erro: 'Escreva só o nome do canal, como aparece no endereço da live.' };
    this.ajustes[site] = { canal, ligada: true };
    this.guardar.gravar(this.ajustes); this.abrir(site); this.mudou();
    return {};
  }

  desligar(site) { if (!SITES[site]) return {}; this.ajustes[site].ligada = false; this.guardar.gravar(this.ajustes); this.fechar(site); this.mudou(); return {}; }
  entrar(site) { if (SITES[site]) { this.abrir(site, SITES[site].entrar); this.mudou(); } return {}; }
  recarregar(site) { if (this.telas.has(site)) this.abrir(site); return {}; }

  // O jogo mostra a lista oficial na janela de bonus; o Deck aprende com ela.
  aprender(contas, agora) {
    for (const c of contas) for (const [site, lista] of Object.entries(c.canais ?? {})) {
      if (!SITES[site] || !lista.length) continue;
      const nova = lista.map(({ url, nome, aoVivo, pontos }) => ({ canal: canalDe(url), nome: String(nome).slice(0, 40), aoVivo, pontos })).filter((x) => x.canal);
      if (JSON.stringify(nova) !== JSON.stringify(this.ajustes.canais[site]?.lista)) { this.ajustes.canais[site] = { t: agora, lista: nova }; this.guardar.gravar(this.ajustes); } else this.ajustes.canais[site].t = agora;
    }
  }

  async ler(contas, agora) {
    this.aprender(contas, agora);
    for (const [site, tela] of this.telas) {
      const c = tela.webContents;
      if (c.isDestroyed() || c.isLoading()) continue;
      const lido = await c.executeJavaScriptInIsolatedWorld(999, [{ code: `(${lerPagina})(${JSON.stringify(site)})` }]).catch(() => null);
      const e = this.estado[site];
      if (!lido || !e) continue;
      const pontos = numeroDe(lido.pontos);
      Object.assign(e, { logado: lido.logado, aoVivo: lido.aoVivo, bau: lido.bau, pontos: pontos ?? (lido.logado ? e.pontos : null) ?? null });
      if (lido.aoVivo) { e.viu = agora; e.caiu = false; }
      // Live que acabou: avisa uma vez, depois de 5 minutos sem video.
      else if (e.viu && !e.caiu && agora - e.viu > 5 * 60_000) { e.caiu = true; this.aviso(`A live da ${site} acabou`, 'Escolha outro canal no Deck para continuar juntando pontos.', site); }
      e.resgate = resgate(site, e.pontos, this.bonusAte(site, contas), agora);
      if (e.resgate.hora && agora - (this.avisou[site] ?? 0) > AVISO_MS) { this.avisou[site] = agora; this.aviso(`Dá para resgatar na ${site}`, `Você tem ${e.pontos.toLocaleString('pt-BR')} pontos. Uma hora de +15% de XP custa ${e.resgate.preco}.`, site); }
    }
  }

  bonusAte(site, contas) { return Math.max(0, ...contas.map((c) => c.lives?.[site]?.ate ?? 0)); }

  publico(contas) {
    return Object.fromEntries(Object.keys(SITES).map((s) => [s, { ...this.estado[s], aberta: this.telas.has(s), canal: this.ajustes[s].canal, precos: SITES[s].precos, bonusAte: this.bonusAte(s, contas),
      vinculadas: contas.filter((c) => c.lives?.[s] && c.lives[s].situacao !== 'conectar').map((c) => c.nick), canais: this.ajustes.canais[s] ?? null }]));
  }
}

module.exports = { Lives, SITES, numeroDe, canalDe, resgate };
