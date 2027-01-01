// Mapa da regiao, como a janela Mapa do jogo: cada hunt no lugar certo. Arrastar move; + e - aproximam.
const mapaRegiao = (() => {
  const PASTA = `${SITE_JOGO}/assets/site/assets/maps/`;
  // arquivo, largura, altura e o recorte do cartao (x, y, largura, em pontos da imagem)
  const MAPAS = {
    Kanto: ['1kantoe2johto.png', 1788, 3364, [560, 330, 420]], Johto: ['1kantoe2johto.png', 1788, 3364, [520, 2880, 380]], Hoenn: ['3hoenn.png', 719, 666, [330, 210, 300]], Sinnoh: ['4sinnoh.png', 1748, 2100, [560, 760, 620]], Unova: ['5unova.png', 1158, 1175, [330, 420, 420]],
    Kalos: ['7kalos.png', 1000, 703, [330, 220, 340]], Alola: ['8alola.png', 1999, 1895, [200, 350, 620]], Galar: ['8alola.png', 1999, 1895, [820, 560, 620]], Paldea: ['8alola.png', 1999, 1895, [1300, 900, 620]], Outland: ['outland.png', 642, 593, [170, 170, 280]],
  };
  const MASCOTE = { Kanto: 'Charmander', Johto: 'Cyndaquil', Hoenn: 'Mudkip', Sinnoh: 'Piplup', Unova: 'Snivy', Kalos: 'Froakie', Alola: 'Rowlet', Galar: 'Grookey', Paldea: 'Sprigatito', Outland: 'Ancient Dragonite' };
  const caixa = $('mapa-caixa'), vp = $('mapa-mundi'), tela = $('mapa-tela');
  let lugares = {}, regiao = '', z = 1, marcas = [], aoAbrir = () => {};

  function miniatura(r) {
    const [arq, W, , [x, y, l]] = MAPAS[r], n = el('span', { className: 'mini-mapa' }), e = 190 / l;
    n.style.backgroundImage = `url("${PASTA}${arq}")`; n.style.backgroundSize = `${W * e}px auto`; n.style.backgroundPosition = `${-x * e}px ${-y * e}px`;
    n.append(figuras.icone(MASCOTE[r], 84));
    return n;
  }

  const limites = () => { const [, W, H] = MAPAS[regiao], min = Math.max(vp.clientWidth / W, vp.clientHeight / H); return [min, Math.max(3, min * 4)]; };
  function zoom(novo, cx = vp.clientWidth / 2, cy = vp.clientHeight / 2) {
    const [, W, H] = MAPAS[regiao], [min, max] = limites(), antes = z;
    const fx = (vp.scrollLeft + cx) / (W * antes), fy = (vp.scrollTop + cy) / (H * antes);
    z = Math.min(max, Math.max(min, novo));
    tela.style.width = `${W * z}px`; tela.style.height = `${H * z}px`;
    vp.scrollLeft = fx * W * z - cx; vp.scrollTop = fy * H * z - cy;
  }
  // Enquadra so a parte do mapa onde ha pokemon: Kanto e Johto dividem a mesma imagem.
  function enquadrar() {
    const [, W, H] = MAPAS[regiao], xs = marcas.map((m) => m.x * W), ys = marcas.map((m) => m.y * H);
    if (!xs.length) { zoom(0); vp.scrollTop = 0; return; }
    const x0 = Math.min(...xs) - 50, x1 = Math.max(...xs) + 50, y0 = Math.min(...ys) - 50, y1 = Math.max(...ys) + 50;
    zoom(Math.min(vp.clientWidth / (x1 - x0), vp.clientHeight / (y1 - y0)));
    vp.scrollLeft = (x0 + x1) / 2 * z - vp.clientWidth / 2; vp.scrollTop = (y0 + y1) / 2 * z - vp.clientHeight / 2;
  }

  // itens: os pokemon que passaram nos filtros. Varios podem sair da mesma hunt; fica o mais forte.
  // Regioes marcadas que dividem a mesma imagem (Kanto e Johto) aparecem juntas; as outras viram botoes.
  let juntasAntes = '';
  function mostrar(r, itens, marcadas = [r]) {
    const juntas = r ? marcadas.filter((x) => MAPAS[x][0] === MAPAS[r][0]) : [], mudou = juntas.join() !== juntasAntes, arquivos = new Map();
    juntasAntes = juntas.join();
    regiao = r; caixa.hidden = !r;
    for (const x of marcadas) if (x) arquivos.set(MAPAS[x][0], [...(arquivos.get(MAPAS[x][0]) ?? []), x]);
    $('mapa-trocar').hidden = arquivos.size < 2;
    $('mapa-trocar').replaceChildren(...[...arquivos.values()].map((g) => el('button', { type: 'button', dados: { verMapa: g[0] }, ariaPressed: String(g.includes(r)) }, ic('mapa', 20), juntar(g))));
    if (!r) return;
    const feitos = new Map();
    let fora = 0;
    for (const x of itens) {
      if (!juntas.includes(x.p.regiao)) continue;
      const hunt = x.p.capturar ?? x.p.nome, k = figuras.chave(hunt), ponto = lugares[x.p.regiao]?.[k];
      if (!ponto) fora++; else if (!feitos.has(k)) feitos.set(k, { ...x, hunt, x: ponto[0], y: ponto[1], nivel: x.p.nivelHunt && !x.p.nivelHuntAproximado ? x.p.nivelHunt : ponto[2] });
    }
    marcas = [...feitos.values()];
    tela.style.backgroundImage = `url("${PASTA}${MAPAS[r][0]}")`;
    tela.replaceChildren(...marcas.map((m, i) => {
      const b = el('button', { type: 'button', className: `marcador t${m.tier}${m.donos.length ? ' tenho' : ''}`, dados: { nome: m.forma.nome }, title: `${m.hunt}${m.nivel ? `, nível ${inteiro(m.nivel)}` : ''}\n${m.hunt === m.forma.nome ? '' : `Vira ${m.forma.nome}. `}Tier ${m.tier}` },
        figuras.icone(m.hunt, 60), el('b', { className: 'mk-tier', textContent: m.tier }), ...(m.nivel ? [el('b', { className: 'mk-nv', textContent: inteiro(m.nivel) })] : []));
      b.style.left = `${m.x * 100}%`; b.style.top = `${m.y * 100}%`; b.style.setProperty('--d', `${Math.min(i * 6, 420)}ms`);
      return b;
    }));
    $('mapa-nota').textContent = fora ? (marcas.length ? `${inteiro(fora)} ainda sem lugar no mapa. ` : 'O Deck ainda não sabe onde fica cada um aqui. ') + `Abra o Mapa dentro do jogo em ${juntar(juntas)} uma vez e eles aparecem.` : marcas.length ? '' : 'Nenhum pokémon desta região com esses filtros.';
    if (mudou) { z = 1; enquadrar(); tela.classList.remove('brota'); void tela.offsetWidth; tela.classList.add('brota'); }
  }

  let pega = null;
  vp.onpointerdown = (ev) => { if (ev.button === 0) pega = { x: ev.clientX, y: ev.clientY, l: vp.scrollLeft, t: vp.scrollTop, andou: false }; };
  vp.onpointermove = (ev) => {
    if (!pega) return;
    const dx = ev.clientX - pega.x, dy = ev.clientY - pega.y;
    if (!pega.andou && Math.hypot(dx, dy) < 5) return;
    if (!pega.andou) { pega.andou = true; vp.setPointerCapture(ev.pointerId); vp.classList.add('arrastando'); }
    vp.scrollLeft = pega.l - dx; vp.scrollTop = pega.t - dy;
  };
  vp.onpointerup = vp.onpointercancel = (ev) => { const p = pega; pega = null; vp.classList.remove('arrastando'); if (ev.type === 'pointerup' && p && !p.andou) { const b = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.marcador'); if (b) aoAbrir(b.dataset.nome); } };
  vp.onkeydown = (ev) => { const b = ev.target.closest('.marcador'); if (b && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); aoAbrir(b.dataset.nome); } };
  $('mapa-zoom').onclick = (ev) => { const v = ev.target.dataset.zoom; if (v === '0') enquadrar(); else if (v) zoom(z * (v === '1' ? 1.5 : 1 / 1.5)); };
  addEventListener('resize', () => { if (regiao && !caixa.hidden && aba === 'tier') zoom(z); });

  const carregar = async () => { lugares = (await hub.lugares()) ?? lugares; };
  return { miniatura, mostrar, carregar, aoClicar: (fn) => { aoAbrir = fn; } };
})();
