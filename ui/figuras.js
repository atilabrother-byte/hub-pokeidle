// Figuras do proprio jogo: icone parado (folha unica) e boneco andando. Sem internet, o Deck funciona sem elas.
const figuras = (() => {
  let mapa = null, correndo = false;
  const prontos = new Map(), vivos = new Set();
  const chave = (n) => String(n ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  // Mega sem figura propria usa a do pokemon.
  const numero = (nome) => { const k = chave(nome); return mapa?.figura[k] ?? mapa?.figura[k.replace(/^mega /, '').replace(/ [xyz]$/, '')]; };
  const prontas = {};
  const carregou = hub.arte().then(async (m) => {
    mapa = m;
    if (m) { try { prontas.folha = await pixels(await hub.arte('folha')); } catch { /* sem medida: mostra a casa inteira */ } }
    for (const f of desenhos) f(estado);
    dispatchEvent(new Event('figuras'));
  }).catch(() => {});

  async function pixels(dados) {
    if (!dados) return null;
    const img = new Image();
    img.src = dados;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    return g;
  }

  // O jogo encosta o pokemon no canto do quadro, e cada um tem um tamanho. Aqui se acha so a parte desenhada: [x, y, largura, altura] dentro do quadro.
  function medir(g, quadros, w, h) {
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (const [qx, qy] of g ? quadros : []) {
      const d = g.getImageData(qx, qy, w, h).data;
      for (let i = 3, p = 0; i < d.length; i += 4, p++) if (d[i] > 12) { const x = p % w, y = (p - x) / w; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    return x1 < 0 ? [0, 0, w, h] : [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
  }

  const DIRS = (m, dir) => m.dir[dir] ?? m.dir[3] ?? Object.values(m.dir)[0];
  const boneco = async (id) => {
    if (!prontos.has(id)) {
      const m = await hub.arte(id);
      if (!m) return null;
      const g = await pixels(m.dados).catch(() => null);
      delete m.dados;
      m.area = {};
      for (const d in m.dir) m.area[d] = medir(g, m.dir[d], m.lado, m.alto);
      m.parado = medir(g, [DIRS(m, 3)[0]], m.lado, m.alto);
      prontos.set(id, m);
    }
    return prontos.get(id);
  };

  // Tamanho: o pokemon inteiro cabe na caixa, e os pequenos nao viram gigantes.
  const escala = (w, h, px, minimo) => { const e = Math.min(px / Math.max(w, h), px / minimo); return e >= 1 ? Math.floor(e * 2) / 2 : e; };
  function recorte(n, url, largura, altura, [x, y], [ax, ay, w, h], e) {
    const q = el('i');
    q.style.width = `${w * e}px`; q.style.height = `${h * e}px`;
    q.style.backgroundImage = `url("${url}")`;
    q.style.backgroundSize = `${largura * e}px ${altura * e}px`;
    q.style.backgroundPosition = `${-(x + ax) * e}px ${-(y + ay) * e}px`;
    n.replaceChildren(q);
    return q;
  }
  const moldura = (px, chao) => { const n = el('i', { className: `fig${chao ? ' pe' : ''}`, ariaHidden: 'true' }); n.style.width = n.style.height = `${px}px`; return n; };

  function icone(nome, px = 40) {
    const n = moldura(px), id = numero(nome), casa = mapa?.casas[id];
    if (casa) {
      const c = 64, f = mapa.folha, p = [casa[0] * c, casa[1] * c], a = (prontas[id] ??= prontas.folha && medir(prontas.folha, [p], c, c)) ?? [0, 0, c, c];
      recorte(n, f.url, f.colunas * c, f.linhas * c, p, a, escala(a[2], a[3], px, 36));
    } else if (id) {
      const frente = (m) => recorte(n, m.url, m.largura, m.altura, DIRS(m, 3)[0], m.parado, escala(m.parado[2], m.parado[3], px, 36));
      if (prontos.has(id)) frente(prontos.get(id)); else boneco(id).then((m) => m && frente(m));
    }
    return n;
  }

  // dir: 1 costas, 2 direita, 3 frente, 4 esquerda. Fica com o pe no chao e a mesma area em todos os passos, para nao tremer.
  async function andar(nome, px, dir = 3) {
    const id = numero(nome), m = id && await boneco(id);
    if (!m) { const i = icone(nome, px); i.classList.add('pe'); return i; }
    const n = moldura(px, true), qs = DIRS(m, dir), a = m.area[m.dir[dir] ? dir : m.dir[3] ? 3 : Object.keys(m.dir)[0]], e = escala(a[2], a[3], px, 48);
    const q = recorte(n, m.url, m.largura, m.altura, qs[0], a, e);
    if (qs.length > 1) {
      const passos = qs.length === 3 ? [qs[0], qs[1], qs[0], qs[2]] : qs;
      const anima = q.animate([...passos, passos[0]].map(([x, y]) => ({ backgroundPosition: `${-(x + a[0]) * e}px ${-(y + a[1]) * e}px`, easing: 'steps(1)' })), { duration: passos.length * 170, iterations: Infinity });
      vivos.add(anima);
      if (!correndo) anima.pause();
    }
    return n;
  }

  // Com o painel fechado ou a janela escondida, ninguem anda.
  function correr(on) {
    const vai = on && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (const a of vivos) if (!a.effect.target.isConnected && a.solto) { a.cancel(); vivos.delete(a); } else { a.solto = !a.effect.target.isConnected; if (vai !== (a.playState === 'running')) vai ? a.play() : a.pause(); }
    correndo = vai;
  }

  return { icone, andar, correr, chave, carregou, tem: (n) => !!numero(n) };
})();
