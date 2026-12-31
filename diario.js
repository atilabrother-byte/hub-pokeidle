// O que se acumula com o tempo: grafico, caderno de hunts, recordes, achados, lista do dia e notas. So neste computador.
const { diaDeBrasilia } = require('./agenda');
const MIN = 60_000, H = 60 * MIN, DIA = 24 * H;
const PASSO_MS = 30_000; // leitura mais espacada que isto nao conta
const HORAS_MS = 8 * DIA, PAROU_MS = 5 * MIN, UMA_HORA_CHEIA = 50 * MIN;
const MARCAS = ['passe', 'voto', 'prey'];
const ACHADO_REPETIDO_MS = 90_000;

const lista = (v) => (Array.isArray(v) ? v : []);
const mapa = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

class Diario {
  constructor(d = {}) {
    this.horas = lista(d.horas); // { n, t, x, c, ms }: ganho de cada hora
    this.hunts = lista(d.hunts); // { n, h, x, c, ms }: x sem o Boost, para comparar hunts
    this.recordes = mapa(d.recordes); // nick -> { xp, coins, seguida, noite }
    this.seguidas = mapa(d.seguidas); // nick -> { de, ate }
    this.achados = lista(d.achados); // { n, texto, t }
    this.marcas = mapa(d.marcas); // { dia, 'nick passe': true }
    this.notas = typeof d.notas === 'string' ? d.notas : '';
    this.antes = new Map();
  }

  dados() { const { horas, hunts, recordes, seguidas, achados, marcas, notas } = this; return { horas, hunts, recordes, seguidas, achados, marcas, notas }; }

  // Devolve os achados novos, para avisar.
  somar(contas, agora) {
    const novos = [];
    for (const c of contas) {
      if (!c.nick) continue;
      for (const texto of c.achados ?? []) {
        if (this.achados.some((a) => a.n === c.nick && a.texto === texto && agora - a.t < ACHADO_REPETIDO_MS)) continue;
        const a = { n: c.nick, texto, t: agora };
        this.achados.push(a); novos.push(a);
      }
      const jogando = c.jogando && !c.atencao, antes = this.antes.get(c.nick);
      if (!jogando) { this.antes.delete(c.nick); continue; }
      this.antes.set(c.nick, { t: agora, xp: c.xp?.total ?? null, coins: c.coins, hunt: c.hunt, mult: c.mult });
      const s = this.seguidas[c.nick];
      if (s && agora - s.ate < PAROU_MS) s.ate = agora; else this.seguidas[c.nick] = { de: agora, ate: agora };
      this.recorde(c.nick, 'seguida', this.seguidas[c.nick].ate - this.seguidas[c.nick].de, agora);
      const ms = antes ? agora - antes.t : 0;
      if (ms <= 0 || ms > PASSO_MS) continue;
      // Compras e vendas fazem os Coins pularem para baixo; o grafico conta so o que entrou.
      const x = antes.xp != null && c.xp?.total != null ? Math.max(0, c.xp.total - antes.xp) : 0;
      const coins = antes.coins != null && c.coins != null ? Math.max(0, c.coins - antes.coins) : 0;
      const t = Math.floor(agora / H) * H;
      let h = this.horas.findLast((v) => v.n === c.nick);
      if (h?.t !== t) {
        if (h?.ms >= UMA_HORA_CHEIA) { this.recorde(c.nick, 'xp', h.x, h.t); this.recorde(c.nick, 'coins', h.c, h.t); }
        h = { n: c.nick, t, x: 0, c: 0, ms: 0 };
        this.horas.push(h);
        this.horas = this.horas.filter((v) => agora - v.t < HORAS_MS);
      }
      h.x += x; h.c += coins; h.ms += ms;
      if (!c.hunt || c.hunt !== antes.hunt || c.mult !== antes.mult) continue;
      let u = this.hunts.find((v) => v.n === c.nick && v.h === c.hunt);
      if (!u) { u = { n: c.nick, h: c.hunt, x: 0, c: 0, ms: 0 }; this.hunts.push(u); }
      u.x += x / (c.mult || 1); u.c += coins; u.ms += ms; u.t = agora;
    }
    this.achados = this.achados.slice(-50);
    if (this.hunts.length > 300) this.hunts = this.hunts.sort((a, b) => b.t - a.t).slice(0, 250);
    return novos;
  }

  recorde(nick, qual, v, t) {
    const r = (this.recordes[nick] ??= {});
    if (v > 0 && v > (r[qual]?.v ?? 0)) r[qual] = { v, t };
  }

  // Melhores hunts por conta, com pelo menos 10 minutos medidos.
  ranking() {
    return this.hunts.filter((u) => u.ms >= 10 * MIN).map((u) => ({ nick: u.n, hunt: u.h, xpHora: Math.round(u.x * H / u.ms), coinsHora: Math.round(u.c * H / u.ms), ms: u.ms })).sort((a, b) => b.xpHora - a.xpHora);
  }

  marcar(nick, item, on, agora) {
    if (!MARCAS.includes(item) || typeof nick !== 'string') return;
    this.hoje(agora);
    if (on) this.marcas[`${nick} ${item}`] = true; else delete this.marcas[`${nick} ${item}`];
  }

  // A lista do dia zera a meia-noite de Brasilia.
  hoje(agora) { const dia = diaDeBrasilia(agora); if (this.marcas.dia !== dia) this.marcas = { dia }; return this.marcas; }
}

// Quanto tempo dura o estoque, pelo que gastou na ultima hora. Compra no meio nao atrapalha.
class Consumo {
  constructor() { this.itens = new Map(); }

  somar(c, agora) {
    return (c.estoque ?? []).map((e) => {
      const n = /^\d[\d.]*$/.test(e.n) ? Number(e.n.replace(/\./g, '')) : null;
      if (n === null || !c.nick) return e;
      const chave = `${c.nick} ${e.id}`, l = (this.itens.get(chave) ?? []).filter((m) => agora - m.t < H);
      l.push({ t: agora, n });
      this.itens.set(chave, l);
      let gasto = 0;
      for (let i = 1; i < l.length; i++) gasto += Math.max(0, l[i - 1].n - l[i].n);
      const ms = agora - l[0].t;
      return { ...e, dura: ms >= 10 * MIN && gasto >= 2 ? Math.round(n * ms / gasto) : null };
    });
  }
}

module.exports = { Diario, Consumo };
