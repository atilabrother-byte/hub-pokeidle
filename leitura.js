// Leitura das contas: so le o que ja esta escrito na tela do jogo. Nao clica nem envia nada.
const META = 150; // o PvP ranqueado abre neste nivel

// XP de um nivel para o seguinte; confere com a barra que o jogo mostra.
const xpDoNivel = (n) => 50 * n * n - 150 * n + 200;
function xpAte(nivel) {
  let total = 0;
  for (let n = 1; n < nivel; n++) total += xpDoNivel(n);
  return total;
}

const inteiro = (texto) => {
  const s = String(texto ?? '').trim();
  return /^-?\d[\d.,\s\u00a0]*$/.test(s) ? Number(s.replace(/[^\d-]/g, '')) : null;
};

// Dica da barra de XP: "Faltam 243.138 xp para o nivel 109 (324.062 / 567.200 xp)"
function lerXp(dica, nivel) {
  const m = /\(([\d.,\s\u00a0]+)\/([\d.,\s\u00a0]+)xp\)/.exec(String(dica ?? ''));
  if (!m || !nivel) return null;
  const dentro = inteiro(m[1]), faixa = inteiro(m[2]);
  if (dentro === null || !faixa) return null;
  return { dentro, faixa, total: faixa === xpDoNivel(nivel) ? xpAte(nivel) + dentro : null };
}

// Roda dentro da pagina, num mundo separado do codigo do jogo.
function coletar() {
  const contas = [];
  document.querySelectorAll('.mt-vaga').forEach((vaga, i) => {
    if (!vaga.classList.contains('usada')) return;
    const texto = (raiz, s) => raiz?.querySelector(s)?.textContent.trim() ?? '';
    const c = { vaga: i + 1, nick: texto(vaga, '.mt-nick'), situacao: texto(vaga, '.mt-onde'), atencao: vaga.classList.contains('atencao'), jogando: false };
    const d = vaga.querySelector('iframe')?.contentDocument;
    if (d?.querySelector('#app:not(.hidden)')) {
      c.jogando = true;
      c.nick = texto(d, '#tr-nick') || c.nick;
      c.nivel = texto(d, '#tr-level');
      c.xpDica = d.querySelector('#tr-xp-txt')?.parentElement?.title ?? '';
      c.coins = texto(d, '#tr-gold');
      c.diamantes = texto(d, '#tr-diamantes');
      c.hunt = texto(d, '#hud-hunt');
      c.vipAte = Number(d.querySelector('#tr-ativos .vip [data-ate]')?.dataset.ate) || 0;
      c.vip = !!d.querySelector('#tr-ativos .tr-ativo.vip');
      // Linha da live: tw-ativo (bonus ligado), tw-aovivo (tem live agora), tw-vinculado, tw-conectar.
      const live = (nome, p) => {
        const l = d.querySelector(`#tr-ativos .${nome}`);
        return l && { situacao: [...l.classList].find((k) => k.startsWith(`${p}-`))?.slice(3) ?? '', ate: Number(l.dataset[`${p}Fim`]) || 0 };
      };
      c.lives = { Twitch: live('twitch', 'tw'), Kick: live('kick', 'kk') };
      c.autos = [...d.querySelectorAll('#auto-corpo [data-am-abrir]')].map((e) => ({ id: e.dataset.amAbrir, nome: e.querySelector('.am-vit-nome')?.textContent.trim() ?? '', ligada: e.dataset.luz === 'on' }));
      c.estoque = [...d.querySelectorAll('#auto-itens .am-tem')].map((e) => ({ id: e.dataset.amAbrir, nome: e.querySelector('small')?.textContent.trim() ?? '', n: e.querySelector('b')?.textContent.trim() ?? '' }));
      const faixa = d.querySelector('#evento-faixa:not(.hidden)');
      c.evento = faixa ? { texto: texto(d, '#evento-texto'), tempo: texto(d, '#evento-tempo').replace(/[^\d:dhms ]/g, '').trim() } : null;
    }
    contas.push(c);
  });
  return contas;
}

const JANELA_MS = 15 * 60_000, MINIMO_MS = 60_000;

// Guarda as medidas de cada conta e calcula o ritmo dos ultimos 15 minutos.
class Ritmo {
  constructor() { this.medidas = new Map(); }

  somar(c, agora) {
    const nivel = inteiro(c.nivel), coins = inteiro(c.coins), xp = lerXp(c.xpDica, nivel);
    const saida = { ...c, nivel, coins, xp, xpHora: null, coinsHora: null, ate150: null };
    if (!c.jogando || !c.nick || !nivel) return saida;
    const lista = (this.medidas.get(c.nick) ?? []).filter((m) => agora - m.t <= JANELA_MS);
    lista.push({ t: agora, xp: xp?.total ?? null, coins });
    this.medidas.set(c.nick, lista);
    const ritmo = (campo) => {
      const validas = lista.filter((m) => m[campo] !== null);
      const a = validas[0], b = validas.at(-1);
      return a && b.t - a.t >= MINIMO_MS ? Math.round((b[campo] - a[campo]) * 3_600_000 / (b.t - a.t)) : null;
    };
    saida.xpHora = ritmo('xp');
    saida.coinsHora = ritmo('coins');
    if (nivel < META && xp?.total != null && saida.xpHora > 0) saida.ate150 = (xpAte(META) - xp.total) / saida.xpHora * 3_600_000;
    return saida;
  }
}

module.exports = { META, Ritmo, coletar, inteiro, lerXp, xpAte, xpDoNivel };
