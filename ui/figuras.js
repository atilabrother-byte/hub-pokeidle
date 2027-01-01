// Figuras do proprio jogo: icone parado (folha unica) e boneco andando. Sem internet, o Deck funciona sem elas.
const figuras = (() => {
  let mapa = null, correndo = false;
  const prontos = new Map(), vivos = new Set();
  const chave = (n) => String(n ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  // Mega sem figura propria usa a do pokemon.
  const numero = (nome) => { const k = chave(nome); return mapa?.figura[k] ?? mapa?.figura[k.replace(/^mega /, '').replace(/ [xyz]$/, '')]; };
  const carregou = hub.arte().then((m) => { mapa = m; for (const f of desenhos) f(estado); dispatchEvent(new Event('figuras')); }).catch(() => {});

  const boneco = async (id) => { if (!prontos.has(id)) { const m = await hub.arte(id); if (m) prontos.set(id, m); } return prontos.get(id); };
  function quadro(n, m, [x, y], px) {
    const e = px / m.lado;
    n.style.backgroundImage = `url("${m.url}")`;
    n.style.backgroundSize = `${m.largura * e}px ${m.altura * e}px`;
    n.style.backgroundPosition = `${-x * e}px ${-y * e}px`;
  }

  function icone(nome, px = 40) {
    const n = el('i', { className: 'fig', ariaHidden: 'true' }), id = numero(nome), casa = mapa?.casas[id];
    n.style.width = n.style.height = `${px}px`;
    if (casa) {
      n.style.backgroundImage = `url("${mapa.folha.url}")`;
      n.style.backgroundSize = `${mapa.folha.colunas * px}px ${mapa.folha.linhas * px}px`;
      n.style.backgroundPosition = `${-casa[0] * px}px ${-casa[1] * px}px`;
    } else if (id) {
      const frente = (m) => quadro(n, m, (m.dir[3] ?? Object.values(m.dir)[0])[0], px);
      if (prontos.has(id)) frente(prontos.get(id)); else boneco(id).then((m) => m && frente(m));
    }
    return n;
  }

  // dir: 1 costas, 2 direita, 3 frente, 4 esquerda.
  async function andar(nome, px, dir = 3) {
    const n = el('i', { className: 'fig', ariaHidden: 'true' }), id = numero(nome), m = id && await boneco(id);
    n.style.width = n.style.height = `${px}px`;
    if (!m) return icone(nome, px);
    const qs = m.dir[dir] ?? m.dir[3] ?? Object.values(m.dir)[0], e = px / m.lado;
    quadro(n, m, qs[0], px);
    if (qs.length > 1) {
      const passos = qs.length === 3 ? [qs[0], qs[1], qs[0], qs[2]] : qs;
      const a = n.animate([...passos, passos[0]].map(([x, y]) => ({ backgroundPosition: `${-x * e}px ${-y * e}px`, easing: 'steps(1)' })), { duration: passos.length * 170, iterations: Infinity });
      vivos.add(a);
      if (!correndo) a.pause();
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
