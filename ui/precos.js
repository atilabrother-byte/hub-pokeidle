// Meus precos: o que o Deck leu no Mercado e na Mochila do jogo, quando ele abriu. Fica na aba Mercado.
const meusPrecos = (() => {
  let dados = { itens: [], gema: null }, filtro = '', tipo = '', antes = '';
  const quando = (t) => `${dia(t)}, ${hora(t)}`;
  const preco = (v, moeda) => el('span', { className: `valor ${moeda}` }, ic(moeda === 'gemas' ? 'gemas' : 'coins', 18), v == null ? 'sem oferta' : curto(v));
  // Linha dos ultimos dias, pela media de 7 dias ou, sem ela, pelo menor preco.
  function linha(x) {
    const d = (x.dias ?? []).map((h) => h[1] ?? h[2]).filter((v) => v != null);
    if (d.length < 2) return el('span', { className: 'suave', textContent: 'um dia lido' });
    const min = Math.min(...d), max = Math.max(...d), p = d.map((v, i) => `${(i / (d.length - 1) * 96 + 2).toFixed(1)},${(26 - (max === min ? 0.5 : (v - min) / (max - min)) * 22).toFixed(1)}`).join(' '), pct = (d.at(-1) / d[0] - 1) * 100;
    return el('span', { className: `varia ${pct > 1 ? 'sobe' : pct < -1 ? 'desce' : ''}`, title: `${d.length} dias lidos` }, svg('svg', { viewBox: '0 0 100 28', width: 90, height: 26, 'aria-hidden': 'true' }, svg('polyline', { points: p })), `${pct > 0 ? '+' : ''}${pct.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}%`);
  }
  function cartao(x) {
    const em = Math.max(x.menor?.em ?? 0, x.media?.em ?? 0), bloco = (nome, v) => (v ? [el('div', { className: 'par' }, el('small', { textContent: nome }), preco(v.coins, 'coins'), preco(v.gemas, 'gemas'))] : []);
    return el('article', { dados: { chave: `${x.tipo} ${x.nome}` } }, x.tipo === 'pokemon' ? figuras.icone(x.nome, 48) : ic(x.ico || 'bolsa', 40), el('div', {}, el('b', { textContent: x.nome }), el('small', { textContent: `lido em ${quando(em)}` })), ...bloco('Menor oferta', x.menor), ...bloco('Média de 7 dias', x.media), linha(x));
  }
  function desenhar() {
    const alvo = $('meus-precos');
    if (!alvo.firstChild) {
      const c = el('input', { type: 'search', placeholder: 'Buscar item ou pokémon', ariaLabel: 'Buscar item ou pokémon', autocomplete: 'off', spellcheck: false });
      c.oninput = () => { filtro = c.value; desenhar(); };
      alvo.append(el('div', { className: 'fila', id: 'p-topo' }, el('label', { id: 'p-busca' }, ac('lupa', 18), c), el('div', { className: 'opcoes', id: 'p-tipo' }, ...[['', 'Tudo'], ['item', 'Itens'], ['pokemon', 'Pokémon']].map(([v, t]) => el('button', { type: 'button', textContent: t, onclick: () => { tipo = v; desenhar(); }, dados: { tipo: v } }))), el('p', { id: 'p-gema' })), el('div', { id: 'p-lista' }), el('p', { id: 'p-como' }));
    }
    for (const b of document.querySelectorAll('#p-tipo button')) b.setAttribute('aria-pressed', String(b.dataset.tipo === tipo));
    $('p-gema').replaceChildren(...(dados.gema ? [ic('gemas', 20), `1 Gema vale cerca de ${curto(dados.gema.valor)} Coins, pelo preço do meio de ${dados.gema.itens} itens.`] : []));
    const q = figuras.chave(filtro), v = dados.itens.filter((x) => (!tipo || x.tipo === tipo) && figuras.chave(x.nome).includes(q)).sort((a, b) => (b.media?.coins ?? b.menor?.coins ?? 0) - (a.media?.coins ?? a.menor?.coins ?? 0));
    trocar($('p-lista'), v.length ? v.slice(0, 200).map(cartao) : [el('div', { className: 'p-vazio' }, ic('rmt', 64), el('b', { textContent: dados.itens.length ? 'Nada com essa busca' : 'Ainda não li nenhum preço' }), el('p', { textContent: dados.itens.length ? 'Abra o item no RMT do jogo para o Deck ler.' : 'No jogo, abra o RMT na parte de itens, ou a Mochila com os preços do RMT. O que aparecer lá vem para cá em segundos.' }))]);
    $('p-como').textContent = 'O Deck só lê o que você abre no jogo. Menor oferta muda com os filtros que você usa no RMT. A média de 7 dias é a que o próprio jogo mostra na Mochila.';
  }
  async function atualizar() { const d = await hub.precos(); if (!d) return; const novo = JSON.stringify(d); if (novo === antes) return; antes = novo; dados = d; desenhar(); }
  return { mostrar: () => { antes = ''; atualizar(); }, atualizar, temDados: async () => !!(await hub.precos())?.itens.length };
})();
