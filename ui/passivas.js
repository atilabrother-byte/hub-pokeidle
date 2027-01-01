// Guia das 18 passivas do PvP: o que cada uma faz, quem tem e uma cena curta em repeticao.
const guiaPassivas = (() => {
  let dados = null;
  const MOMENTOS = [['comeco', 'Liga no começo', 'Vale desde o início da luta.'], ['ciclo', 'Repete na luta', 'Sai no começo e de novo cada vez que ele usa todos os golpes.'], ['cura', 'Cura', 'Sai quando alguém do time chega à metade da vida.']];
  const ajuda = (n) => (n >= 1.5 ? ['bom', 'Uma das que mais ajudam nas lutas reais'] : n >= 0.5 ? ['medio', 'Ajuda um pouco nas lutas reais'] : ['neutro', 'Nas lutas reais, não vimos ganho']);
  // O desenho demora um pouco para chegar: entra no lugar quando fica pronto.
  const lugar = (classe, nome) => { const n = el('span', { className: classe }); Promise.resolve(figuras.andar(nome, 88)).then((x) => { if (x) n.append(x); figuras.correr(document.body.classList.contains('vivo')); }); return n; };
  return async (lista, cores, qual) => {
    dados ??= await hub.passivas();
    const d = $('guia');
    if (!dados || !lista) return;
    const quem = (nome) => lista.pokemon.flatMap((p) => p.formas.filter((x) => x.pvp?.passiva === nome).map((x) => ({ nome: x.nome, forca: x.pvp.forca ?? x.forca ?? 0, peso: x.pvp.pesoPassiva ?? 0, tenho: (estado.posse?.[figuras.chave(p.nome)] ?? []).length > 0 }))).sort((a, b) => b.tenho - a.tenho || b.forca - a.forca);
    const mostrarUma = (nome) => {
      const x = dados.lista.find((y) => y.nome === nome) ?? dados.lista[0], todos = quem(x.nome), [classe, frase] = ajuda(todos[0]?.peso ?? 0), meus = todos.filter((y) => y.tenho).length;
      const melhor = [...todos].sort((a, b) => b.forca - a.forca)[0]?.nome, alvo = melhor === 'Snorlax' ? 'Blastoise' : 'Snorlax';
      const cena = el('div', { className: `p-cena c-${x.cena}`, ariaHidden: 'true' }, lugar('p-dono', melhor ?? 'Pikachu'), el('i', {}, icTipo(x.tipo, 30)), lugar('p-alvo', ['time', 'cura'].includes(x.cena) ? 'Jynx' : alvo));
      d.style.setProperty('--c1', cores[x.tipo]);
      for (const b of d.querySelectorAll('nav button')) b.setAttribute('aria-pressed', String(b.dataset.p === x.nome));
      const lote = (n) => todos.slice(0, n).map((y) => el('button', { type: 'button', className: `rival${y.tenho ? ' tenho' : ''}`, title: `${y.nome}${y.tenho ? ': você já tem' : ''}. Ver a ficha`, onclick: () => { d.close(); $('ficha').close(); dispatchEvent(new CustomEvent('ficha', { detail: y.nome })); } }, figuras.icone(y.nome, 48), el('b', { textContent: y.nome })));
      const grade = el('div', { className: 'rivais' }, ...lote(12)), mais = todos.length > 12 ? [el('button', { type: 'button', className: 'link', onclick: (ev) => { grade.replaceChildren(...lote(99)); ev.currentTarget.remove(); } }, ac('mais', 16), `Mostrar todos os ${todos.length}`)] : [];
      d.querySelector('.p-corpo').replaceChildren(el('h2', {}, icTipo(x.tipo, 26), x.nome), cena, el('p', { className: 'p-faz', textContent: x.faz }),
        el('dl', {}, el('dt', { textContent: 'Em quem' }), el('dd', { textContent: x.onde }), el('dt', { textContent: 'Dica' }), el('dd', { textContent: x.dica }), el('dt', { textContent: 'Vale a pena?' }), el('dd', { className: classe, textContent: `${frase}.` })),
        el('h3', { textContent: meus ? `Quem tem: ${meus} ${meus === 1 ? 'já é seu' : 'já são seus'}` : 'Quem tem' }), grade, ...mais);
      d.querySelector('.p-corpo').scrollTop = 0;
      figuras.correr(document.body.classList.contains('vivo'));
    };
    d.replaceChildren(el('button', { type: 'button', className: 'fechar', ariaLabel: 'Fechar', title: 'Fechar', onclick: () => d.close() }, ac('fechar', 16)),
      el('nav', {}, ...MOMENTOS.flatMap(([id, nome, dica]) => [el('h3', { title: dica, textContent: nome }), ...dados.lista.filter((x) => x.momento === id).map((x) => el('button', { type: 'button', dados: { p: x.nome }, title: x.faz, onclick: () => mostrarUma(x.nome) }, icTipo(x.tipo, 20), x.nome))])),
      el('div', { className: 'p-lado' }, el('p', { className: 'p-aviso', textContent: 'A passiva sai sozinha e muda pouco a luta: no máximo 2,5 vitórias em cada 100. Escolha o pokémon pela força e use a passiva para desempatar. Só tem passiva a última evolução, com soma de status até 500, sem mega e que não seja lendária.' }), el('div', { className: 'p-corpo' })));
    mostrarUma(qual);
    if (!d.open) d.showModal();
  };
})();
$('guia').onclick = (ev) => { if (ev.target === $('guia')) $('guia').close(); };
