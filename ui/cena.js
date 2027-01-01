// Topo do Inicio: a equipe principal anda sobre o mapa do jogo. Clicar num pokemon faz ele pular.
{
  const MAPAS = 'https://pokeidle.io/assets/site/assets/maps/';
  // [arquivo, largura e altura da folha, recorte x y l a]
  const KANTO = ['1kantoe2johto.png', 1788, 3364, 60, 290, 800, 430], JOHTO = ['1kantoe2johto.png', 1788, 3364, 455, 2830, 470, 400], ILHAS = ['8alola.png', 1999, 1895, 0, 200, 1999, 1300];
  const REGIOES = [[75000, ILHAS], [25000, ILHAS], [10000, ['7kalos.png', 1000, 703, 0, 0, 1000, 703]], [5000, ['5unova.png', 1158, 1175, 0, 100, 1158, 900]], [1000, ['4sinnoh.png', 1748, 2100, 0, 200, 1748, 1500]], [500, ['3hoenn.png', 719, 666, 0, 0, 719, 666]], [200, JOHTO], [1, KANTO]];
  let mostrado = '', fundo = '';

  function mapa(c) {
    const nivel = Number(/n[ií]vel\s*([\d.]+)/i.exec(c?.hunt ?? '')?.[1]?.replace(/\./g, '')) || 1;
    const [arq, W, H, x, y, l, a] = REGIOES.find(([de]) => nivel >= de)[1];
    if (fundo === `${arq}${x}`) return;
    fundo = `${arq}${x}`;
    const d = document.querySelector('#cena .mapa div'), e = Math.max(2400 / l, 420 / a);
    d.style.width = `${l * e}px`; d.style.height = `${a * e}px`;
    d.style.backgroundImage = `url("${MAPAS}${arq}")`;
    d.style.backgroundSize = `${W * e}px ${H * e}px`;
    d.style.backgroundPosition = `${-x * e}px ${-y * e}px`;
  }

  desenhos.push(async (e) => {
    const c = ordenar(e.contas)[0], time = (c?.time ?? []).slice(0, 5), novo = time.map((p) => `${p.nome}${p.campo}`).join('|') + figuras.tem(time[0]?.nome);
    mapa(c);
    for (const p of time) { const n = $('equipe').querySelector(`[data-chave="${CSS.escape(p.nome)}"] small`); if (n && p.nivel) n.textContent = inteiro(p.nivel); }
    if (novo === mostrado) return;
    mostrado = novo;
    const prontos = await Promise.all(time.map(async (p, i) => {
      const b = el('button', { type: 'button', className: p.campo ? 'campo' : '', title: p.campo ? `${p.nome}, em campo` : p.nome, dados: { chave: p.nome } }, await figuras.andar(p.nome, p.campo ? 128 : 96, 2), el('small', { textContent: p.nivel ? inteiro(p.nivel) : '' }));
      b.style.setProperty('--i', i);
      return b;
    }));
    if (mostrado === novo) { $('equipe').replaceChildren(...prontos); figuras.correr(document.body.classList.contains('vivo')); }
  });
  $('equipe').onclick = (ev) => uma(ev.target.closest('button'), 'pula');
}
