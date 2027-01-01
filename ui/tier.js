// Aba Tier list. "forca" e estimativa; so "vitorias" e "lutas" sao medidas, e a tela diz isso.
{
  const CORES = { Normal: '#a8a77a', Fogo: '#ee8130', 'Água': '#6390f0', Elétrico: '#f7d02c', Planta: '#7ac74c', Gelo: '#96d9d6', Lutador: '#e0574f', Veneno: '#c06bbd', Terra: '#e2bf65', Voador: '#a98ff3', Psíquico: '#f95587', Inseto: '#a6b91a', Pedra: '#c9b04e', Fantasma: '#9a7fc4', Dragão: '#8f6bff', Sombrio: '#a08672', Aço: '#b7b7ce', Fada: '#e69ac4' };
  const TIERS = ['S+', 'S', 'A', 'B', 'C', 'D'], classe = (t) => `t${t === 'S+' ? 'SP' : t}`, PAGINA = 48;
  const f = { uso: 'pvp', forma: 'melhor', meus: 'todos', calculo: false, regioes: [], noMapa: '', mapa: false, tipo: '', classe: '', recorte: '', busca: '' }, abertos = {};
  let lista = null, temHunt = false;
  const NUMERO = () => (f.uso === 'hunt' ? 'a nota de Hunt, de 0 a 100' : 'a força estimada no PvP');
  const data = (t) => t?.split('-').reverse().join('/') ?? '';
  const virgula = (n) => n.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  // Com regioes normais marcadas, vale a forca na mais avancada delas. Com a Outland no meio, vale a geral.
  const soOutland = () => f.regioes.length === 1 && f.regioes[0] === 'Outland';
  const faixaDe = () => (soOutland() ? (f.uso === 'hunt' ? 'Outland' : null) : f.regioes.includes('Outland') ? null : lista.regioes.findLast((r) => f.regioes.includes(r.nome))?.nome ?? null);

  // A pontuacao de uma forma no uso e na regiao escolhidos. Sem dado, a forma fica de fora.
  function ponto(forma) {
    const p = f.uso === 'hunt' ? forma.hunt : forma.pvp ?? forma;
    if (!p) return null;
    const faixa = faixaDe();
    const forca = faixa ? p.forcaPorFaixa?.[faixa] : p.forca, tier = faixa ? p.tierPorFaixa?.[faixa] : p.tier;
    const meta = p.sMais && (!faixa || !p.sMaisPorFaixa || p.sMaisPorFaixa.includes(faixa));
    return forca == null ? null : { forca, tier: meta ? 'S+' : tier };
  }

  // Recorte: so o que foi visto nos times de uma faixa do ranking. Vale so no PvP.
  const recorte = () => (f.uso === 'pvp' && lista.recortes?.find((r) => r.id === f.recorte)) || null;
  const pct = (v) => (v == null ? 'sem dado' : `${virgula(v)}%`);
  const classeForma = (x) => classeDe(x.nome, x.base, lista.classes), classeInfo = (x) => CLASSES.find(([n]) => n === classeForma(x));
  const seloClasse = (x) => { const c = classeInfo(x); return c ? [el('span', { className: 'selo-classe', title: `${c[1]}: ${c[3]} no PvP` }, el('i', { textContent: c[2] }), c[1])] : []; };
  function escolher() {
    const rec = recorte(), saida = [], busca = figuras.chave(f.busca);
    for (const p of lista.pokemon) {
      // So Outland na Hunt: qualquer pokemon pode farmar la, entao todos entram.
      if (f.regioes.length && !f.regioes.includes(p.regiao) && !(soOutland() && f.uso === 'hunt')) continue;
      if (!rec && !f.calculo && !p.provado && f.uso === 'pvp') continue;
      const donos = estado.posse?.[figuras.chave(p.nome)] ?? [];
      if ((f.meus === 'tenho' && !donos.length) || (f.meus === 'falta' && donos.length)) continue;
      if (busca && !figuras.chave(p.nome).includes(busca)) continue;
      let melhor = null;
      for (const forma of p.formas) {
        if ((f.forma === 'base' && forma.mega) || (f.forma === 'mega' && !forma.mega)) continue;
        if (f.tipo && !(forma.tipos ?? p.tipos).includes(f.tipo)) continue;
        if (f.classe && classeForma(forma) !== Number(f.classe)) continue;
        if (rec) { const r = rec.pokemon[forma.nome]; if (r?.tier) saida.push({ tier: r.tier, forca: r.uso ?? 0, r, p, forma, donos }); continue; }
        const v = ponto(forma);
        if (v && (!melhor || v.forca > melhor.forca)) melhor = { ...v, p, forma, donos };
      }
      if (melhor) saida.push(melhor);
    }
    return saida.sort((a, b) => b.forca - a.forca);
  }

  // O mapa so abre pelo botao. Sem regiao marcada, da para trocar entre todos os mapas.
  const porNivel = () => [...lista.regioes.map((r) => [r.nome, r.de]), ['Outland', 150]].sort((a, b) => a[1] - b[1]);
  function verMapa(itens) {
    const quais = f.regioes.length ? f.regioes : porNivel().map(([r]) => r);
    mapaRegiao.mostrar(f.mapa ? (quais.includes(f.noMapa) ? f.noMapa : quais[0]) : '', itens, quais);
  }

  const bolinhas = (donos) => el('span', { className: 'donos' }, ...donos.map((d) => el('i', { className: cor(d.nick), title: `${d.nick}${d.nivel ? `: nível ${inteiro(d.nivel)}` : ''}` })));
  function peca({ p, forma, forca, donos, r }, i) {
    const t = forma.tipos ?? p.tipos;
    const b = el('button', { type: 'button', className: `peca${donos.length ? ' tenho' : ''}`, dados: { chave: forma.nome }, title: `${forma.nome}: ${t.join(' e ')}${r?.pouco ? '. Poucas lutas nesta faixa' : ''}` }, figuras.icone(forma.nome, 64), el('b', { textContent: forma.nome }), el('span', { className: 'tipinhos' }, ...t.map((x) => icTipo(x, 16))), el('span', { className: 'forca', textContent: r ? pct(r.uso) : virgula(forca) }), ...(r ? [el('small', { className: 'vence', textContent: r.vitorias == null ? 'vitórias: sem dado' : `vence ${pct(r.vitorias)}${r.pouco ? ' *' : ''}` })] : []), bolinhas(donos));
    b.style.setProperty('--c1', CORES[t[0]]); b.style.setProperty('--c2', CORES[t[1] ?? t[0]]); b.style.setProperty('--i', Math.min(i, 24));
    return b;
  }

  // Ao filtrar, quem continua na lista desliza ate o lugar novo; quem chega aparece crescendo.
  function mover(antes) {
    if (!document.body.classList.contains('vivo') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let n = 0;
    for (const b of $('tiers').querySelectorAll('.peca')) {
      const r = b.getBoundingClientRect();
      if (r.top > innerHeight || r.bottom < 0) continue;
      if (++n > 70) break;
      const v = antes.get(b.dataset.chave);
      if (v) b.animate([{ transform: `translate(${v.left - r.left}px, ${v.top - r.top}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
      else b.animate([{ transform: 'scale(.4)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, delay: Math.min(n * 8, 240), easing: 'cubic-bezier(.2,1.4,.4,1)', fill: 'backwards' });
    }
  }

  function desenharLista(animado = true) {
    if (!lista) return;
    const antes = new Map([...$('tiers').querySelectorAll('.peca')].map((b) => [b.dataset.chave, b.getBoundingClientRect()]));
    const rec = recorte(), todos = escolher();
    $('f-recorte').hidden = f.uso !== 'pvp' || !lista.recortes?.length;
    for (const b of $('f-recorte').children) b.setAttribute('aria-pressed', String(b.dataset.recorte === (rec?.id ?? '')));
    for (const g of ['uso', 'forma', 'meus', 'tipo', 'classe']) for (const b of document.querySelectorAll(`#filtros [data-${g}]`)) b.setAttribute('aria-pressed', String(b.dataset[g] === f[g]));
    for (const b of document.querySelectorAll('#f-regiao [data-regiao]')) b.setAttribute('aria-pressed', String(b.dataset.regiao ? f.regioes.includes(b.dataset.regiao) : !f.regioes.length));
    const onde = soOutland() && f.uso === 'hunt' ? 'para farmar na Outland' : soOutland() ? 'da Outland' : f.regioes.length ? `de ${juntar(f.regioes)}` : 'de todas as regiões';
    $('tier-resumo').textContent = todos.length ? `${inteiro(todos.length)} pokémon ${onde}${f.tipo ? `, do tipo ${f.tipo}` : ''}${f.classe ? `, da classe ${CLASSES[f.classe - 1][1]}` : ''}${rec ? `, na faixa ${rec.nome}` : ''}. ${rec ? 'O número grande é em quantos times, de cada 100, ele aparece' : `O número é ${NUMERO()}`}.` : 'Nenhum pokémon com esses filtros.';
    const aviso = rec && el('section', { className: 'cartao', id: 'recorte-sobre' }, emblema(rec.liga, 56), el('div', {}, el('h2', { textContent: `Meta: ${rec.nome}` }), el('p', { textContent: [rec.criterio, `Visto em ${inteiro(rec.times)} times${rec.lutas ? ` e ${inteiro(rec.lutas)} lutas` : ''}, em ${data(rec.atualizado ?? lista.atualizado)}.`].filter(Boolean).join(' ') }), ...(rec.amostraPequena || todos.some((x) => x.r?.pouco) ? [el('p', { className: 'com-ic alerta' }, ac('alerta', 18), rec.amostraPequena ? 'Amostra pequena: poucos times nesta faixa. Use como pista, não como certeza.' : 'O * marca pokémon com poucas lutas nesta faixa.')] : [])));
    $('tiers').replaceChildren(...(aviso ? [aviso] : []), ...TIERS.map((t) => {
      const grupo = todos.filter((x) => x.tier === t);
      if (!grupo.length) return '';
      const n = abertos[t] ?? PAGINA;
      return el('section', { className: `tier ${classe(t)}` }, el('h2', { ariaLabel: `Tier ${t}` }, t, ...(t === 'S+' ? [el('small', { textContent: f.uso === 'hunt' ? 'Recomendado' : 'Meta atual' })] : [])), el('div', { className: 'pecas' }, ...(t === 'S+' && !rec && lista.criterioSMais?.[f.uso] ? [el('p', { className: 'criterio' }, ic('tier', 22), lista.criterioSMais[f.uso])] : []), ...grupo.slice(0, n).map(peca), ...(grupo.length > n ? [el('button', { type: 'button', className: 'mais', dados: { mais: t }, textContent: `Mais ${inteiro(grupo.length - n)}` })] : [])));
    }));
    verMapa(todos);
    $('ver-mapa').setAttribute('aria-expanded', String(f.mapa)); $('ver-mapa').lastChild.data = f.mapa ? 'Fechar mapa' : 'Ver mapa';
    $('chave-calculo').hidden = f.uso === 'hunt' || !!rec;
    if (animado) mover(antes);
  }

  const STATUS = [['hp', 'HP'], ['atk', 'Ataque'], ['def', 'Defesa'], ['spa', 'Ataque Esp.'], ['spd', 'Defesa Esp.'], ['spe', 'Velocidade']];
  const barra = (nome, v, max, texto) => { const i = el('i'); i.style.setProperty('--p', Math.max(0, Math.min(1, v / max))); return el('li', {}, el('span', { textContent: nome }), el('div', { className: 'trilho' }, i), el('b', { textContent: texto ?? inteiro(v) })); };
  const selo = (t) => { const n = el('span', { className: 'tipo' }, icTipo(t), t); n.style.setProperty('--c1', CORES[t]); return n; };

  async function abrirFicha(nome) {
    const p = lista.pokemon.find((x) => x.formas.some((y) => y.nome === nome)), forma = p?.formas.find((x) => x.nome === nome);
    if (!p) return;
    const tipos = forma.tipos ?? p.tipos, v = (recorte()?.pokemon[nome] ? { ...(ponto(forma) ?? forma), tier: recorte().pokemon[nome].tier } : ponto(forma) ?? forma), d = $('ficha'), faixas = (f.uso === 'hunt' ? forma.hunt : forma.pvp ?? forma)?.forcaPorFaixa ?? {};
    d.style.setProperty('--c1', CORES[tipos[0]]); d.style.setProperty('--c2', CORES[tipos[1] ?? tipos[0]]);
    const alvosDe = forma.hunt?.melhoresAlvos ?? {}, uma1 = f.regioes.length === 1 ? f.regioes[0] : '', alvos = uma1 ? alvosDe[uma1] ?? [] : Object.entries(alvosDe).map(([r, a]) => `${a[0]} (${r})`);
    const passos = (p.evolucoes ?? []).map((e) => `${e.para} no nível ${inteiro(e.nivel)}`);
    const nivelHunt = p.nivelHunt ? `${inteiro(p.nivelHunt)}${p.nivelHuntAproximado ? ' ou mais' : ''}` : null;
    const lugar = el('div', { className: 'pedestal' }, el('div', { className: 'raios' }), el('div', { className: 'sombra' }));
    const contas = Object.keys(Object.fromEntries(estado.contas.filter((c) => c.nick).map((c) => [c.nick, 1]))), donos = estado.posse?.[figuras.chave(p.nome)] ?? [];
    d.replaceChildren(
      el('button', { type: 'button', className: 'fechar', ariaLabel: 'Fechar', title: 'Fechar', onclick: () => d.close() }, ac('fechar', 16)), lugar,
      el('div', { className: 'dados' }, el('h2', { textContent: forma.nome }), el('div', { className: 'fila' }, ...tipos.map(selo), ...seloClasse(forma), el('span', { className: `tier-selo ${classe(v.tier)}` }, ic('tier', 18), `Tier ${v.tier}`)),
        el('p', { className: 'suave', textContent: f.uso === 'hunt' ? `Nota de Hunt ${virgula(v.forca)} de 100. É só cálculo, sem teste em Hunt real.` : [`Força estimada ${virgula(v.forca)}.`, forma.mega ? 'Força de mega é sempre estimativa.' : p.provado ? `Visto em ${inteiro(p.lutas)} lutas reais.` : 'Só cálculo: poucas lutas reais.', forma.vitorias != null ? `Vence ${virgula(forma.vitorias)}% no Diamante, número oficial do jogo.` : p.vitorias != null && !forma.mega ? `Vence ${virgula(p.vitorias)}% no Diamante, número oficial do jogo.` : ''].join(' ') }),
        ...((f.uso === 'hunt' ? forma.hunt : forma.pvp)?.sMais ? [el('p', { className: 'por-que tSP' }, el('b', { textContent: 'S+ ' }), (f.uso === 'hunt' ? forma.hunt : forma.pvp).sMais)] : []),
        el('ul', { className: 'lista' }, el('li', {}, el('span', {}, ic('pvp'), 'Passiva de PvP'), el('b', { textContent: (forma.pvp?.passiva ?? p.passivaPvp ?? 'não tem') + (forma.pvp?.pesoPassiva != null ? ` (${forma.pvp.pesoPassiva > 0 ? '+' : ''}${virgula(forma.pvp.pesoPassiva)} na nota)` : '') })),
          ...(f.uso === 'hunt' && alvos.length ? [el('li', {}, el('span', {}, ic('hunt'), uma1 ? `Melhores Hunts em ${uma1}` : 'Melhores Hunts'), el('b', { textContent: juntar(alvos) }))] : []),
          ...(p.capturar ? [el('li', {}, el('span', {}, ic('mapa'), 'Onde capturar'), el('b', { textContent: `${p.capturar}, ${p.regiao}${nivelHunt ? `, nível ${nivelHunt}` : ''}` }))] : []), ...(passos.length ? [el('li', {}, el('span', {}, ic('shiny'), 'Evolui para'), el('b', { textContent: juntar(passos) }))] : [])),
        el('button', { type: 'button', className: 'forte comparar', onclick: () => { d.close(); escolherPar(forma.nome); } }, ac('comparar', 20), 'Comparar com outro'),
        el('h3', {}, ic('bola'), 'Nas suas contas'), el('div', { className: 'fila', id: 'ficha-contas' }, ...(contas.length ? contas.map((n) => {
          const x = donos.find((y) => y.nick === n);
          return el('button', { type: 'button', className: `dono ${cor(n)}`, ariaPressed: String(!!x), disabled: !!x && !x.mao, title: x && !x.mao ? 'Lido do jogo' : 'Clique para marcar ou desmarcar', onclick: () => { hub.tenho(n, p.nome, !x); setTimeout(() => abrirFicha(nome), 120); } }, el('i'), el('b', { textContent: n }), x ? (x.nivel ? `nível ${inteiro(x.nivel)}${x.nota ? `, nota ${x.nota.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}` : ''}` : 'marcado por você') : 'não tem');
        }) : [el('p', { className: 'suave', textContent: 'As contas aparecem quando estiverem abertas.' })])),
        ...(f.uso === 'pvp' && lista.recortes?.length ? [el('h3', {}, ic('pvp'), 'No meta, por faixa do ranking'), el('ul', { className: 'por-faixa' }, ...lista.recortes.map((r) => { const x = r.pokemon[nome]; return el('li', {}, emblema(r.liga, 30), el('b', { textContent: r.nome }), ...(x ? [el('span', { textContent: `em ${pct(x.uso)} dos times` }), el('span', { textContent: x.vitorias == null ? 'vitórias: sem dado' : `vence ${pct(x.vitorias)}${x.pouco ? ' *' : ''}` }), el('strong', { className: classe(x.tier), textContent: x.tier })] : [el('span', { className: 'suave', textContent: 'não apareceu' })])); }))] : []),
        el('h3', {}, ic('status'), 'Status base'), el('ul', { className: 'barras' }, ...STATUS.map(([k, n]) => barra(n, forma.base?.[k] ?? 0, 200))),
        ...(Object.keys(faixas).length ? [el('h3', {}, ic('mapa'), f.uso === 'hunt' ? 'Nota de Hunt por região' : 'Força por região'), el('ul', { className: 'barras' }, ...lista.regioes.filter((r) => faixas[r.nome] != null).map((r) => barra(`Até ${r.nome}`, f.uso === 'hunt' ? faixas[r.nome] : faixas[r.nome] - 30, f.uso === 'hunt' ? 100 : 40, virgula(faixas[r.nome]))))] : [])));
    if (!d.open) d.showModal();
    const b = el('button', { type: 'button', className: 'boneco', title: 'Clique', onclick: () => uma(b, 'pula') }, await figuras.andar(forma.nome, 192, 3));
    lugar.append(b);
    figuras.correr(document.body.classList.contains('vivo'));
  }

  // Comparar: o primeiro sai da ficha; o segundo e o proximo clique na lista ou no mapa.
  let primeiro = null;
  const achar = (nome) => { const p = lista.pokemon.find((x) => x.formas.some((y) => y.nome === nome)); return p && { p, forma: p.formas.find((x) => x.nome === nome) }; };
  function escolherPar(nome) {
    primeiro = nome;
    $('escolhendo').hidden = !nome;
    document.body.classList.toggle('comparando', !!nome);
    if (nome) $('escolhendo').replaceChildren(figuras.icone(nome, 44), el('span', {}, 'Agora clique no pokémon para comparar com ', el('b', { textContent: nome }), '.'), el('button', { type: 'button', className: 'link', onclick: () => escolherPar(null) }, ac('fechar', 14), 'Cancelar'));
  }
  const abrir = (nome) => { if (!primeiro) return abrirFicha(nome); const a = primeiro; if (a !== nome) { escolherPar(null); return comparar(a, nome); } };

  async function comparar(a, b) {
    const par = [achar(a), achar(b)], d = $('comparar');
    if (!par.every(Boolean)) return;
    const pvp = par.map((x) => x.forma.pvp?.forca ?? x.forma.forca ?? null), hunt = par.map((x) => x.forma.hunt?.forca ?? null), passiva = par.map((x) => x.forma.pvp?.passiva ?? x.p.passivaPvp ?? null);
    const soma = par.map((x) => STATUS.reduce((t, [k]) => t + (x.forma.base?.[k] ?? 0), 0));
    const linha = (icone, nome, v, max, escrever = inteiro, zero = 0) => {
      const ganha = v[0] == null || v[1] == null || v[0] === v[1] ? -1 : v[0] > v[1] ? 0 : 1;
      const lado = (i) => { const f2 = el('i'); f2.style.setProperty('--p', v[i] == null ? 0 : Math.max(0.03, Math.min(1, (v[i] - zero) / (max - zero)))); return [el('b', { className: ganha === i ? 'ganha' : '', textContent: v[i] == null ? 'sem dado' : escrever(v[i]) }), el('div', { className: `trilho lado${i}${ganha === i ? ' ganha' : ''}` }, f2)]; };
      const [n0, t0] = lado(0), [n1, t1] = lado(1);
      return el('li', {}, n0, t0, el('span', {}, ic(icone, 20), nome), t1, n1);
    };
    const ficha = (icone, nome, v) => el('li', { className: 'textos' }, el('b', { textContent: v[0] }), el('span', {}, ic(icone, 20), nome), el('b', { textContent: v[1] }));
    const veredito = (nome, v, empate) => v[0] == null || v[1] == null ? `${nome}: falta dado para comparar.` : Math.abs(v[0] - v[1]) <= empate ? `${nome}: empate.` : `${nome}: ${par[v[0] > v[1] ? 0 : 1].forma.nome} leva vantagem.`;
    const bonecos = await Promise.all(par.map((x) => figuras.andar(x.forma.nome, 160, 3)));
    const cabeca = par.map((x, i) => { const t = x.forma.tipos ?? x.p.tipos, c = el('div', { className: 'lutador' }, el('div', { className: 'pedestal' }, el('div', { className: 'raios' }), el('div', { className: 'sombra' }), bonecos[i]), el('h2', { textContent: x.forma.nome }), el('div', { className: 'fila' }, ...t.map(selo), ...seloClasse(x.forma))); c.style.setProperty('--c1', CORES[t[0]]); c.style.setProperty('--c2', CORES[t[1] ?? t[0]]); return c; });
    const contas = par.map((x) => { const n = (estado.posse?.[figuras.chave(x.p.nome)] ?? []).map((y) => y.nick); return n.length ? juntar(n) : 'nenhuma'; });
    d.replaceChildren(el('button', { type: 'button', className: 'fechar', ariaLabel: 'Fechar', title: 'Fechar', onclick: () => d.close() }, ac('fechar', 16)),
      el('div', { className: 'ringue' }, cabeca[0], el('strong', { textContent: 'VS' }), cabeca[1]),
      el('div', { className: 'vereditos' }, el('p', {}, ic('pvp', 22), veredito('PvP', pvp, 2)), el('p', {}, ic('hunt', 22), veredito('Hunt', hunt, 3))),
      el('ul', { className: 'confronto' }, linha('pvp', 'Força no PvP', pvp, 70, virgula, 30), linha('hunt', 'Nota de Hunt', hunt, 100, virgula), ...STATUS.map(([k, n]) => linha('status', n, par.map((x) => x.forma.base?.[k] ?? 0), 200)), linha('estrela', 'Soma do status', soma, 800),
        ficha('shiny', 'Passiva de PvP', passiva.map((x) => x ?? 'não tem')), ficha('prova', 'Lutas reais', par.map((x) => (x.p.lutas ? inteiro(x.p.lutas) : 'nenhuma'))), ficha('mapa', 'Onde capturar', par.map((x) => (x.p.capturar ? `${x.p.capturar}, ${x.p.regiao}${x.p.nivelHunt ? `, nível ${inteiro(x.p.nivelHunt)}` : ''}` : x.p.regiao))), ficha('bola', 'Nas suas contas', contas)),
      el('p', { className: 'suave', textContent: 'Força e nota são estimativas para todos no mesmo nível. Até 2 pontos de diferença no PvP é empate. A nota e o nível do seu exemplar também contam.' }));
    if (!d.open) d.showModal();
    figuras.correr(document.body.classList.contains('vivo'));
  }

  async function preparar() {
    await mapaRegiao.carregar();
    lista = (await hub.tier()) ?? lista;
    if (!lista) return;
    temHunt = lista.pokemon.some((p) => p.formas.some((x) => x.hunt));
    document.querySelector('[data-uso="hunt"]').hidden = !temHunt;
    $('tier-data').textContent = `Atualizada em ${data(lista.atualizado)}. Clique num pokémon para abrir a ficha.`;
    const botao = (grupo, valor, texto, sub, icone) => el('button', { type: 'button', className: 'chip', dados: { [grupo]: valor } }, icone ?? '', texto, ...(sub ? [el('small', { textContent: sub })] : []));
    const area = (r, de, titulo) => el('button', { type: 'button', className: `area${r === 'Outland' ? ' de-farm' : ''}`, dados: { regiao: r }, title: titulo }, mapaRegiao.miniatura(r), el('b', { textContent: r }), el('small', { textContent: `Nv ${inteiro(de)}+` }), ...(r === 'Outland' ? [el('span', { className: 'selo-farm' }, ic('hunt', 16), 'Farm')] : []));
    $('f-regiao').replaceChildren(el('button', { type: 'button', className: 'area todas', dados: { regiao: '' } }, el('span', { className: 'mini-mapa' }, ic('mapa', 52)), el('b', { textContent: 'Todas' }), el('small', { textContent: 'sem limite' })), ...porNivel().map(([r, de]) => area(r, de, r === 'Outland' ? 'Marcar ou desmarcar a Outland, lugar de farm a partir do nível 150' : `Marcar ou desmarcar ${r}`)));
    const faixaRank = (id, titulo, sub, figura) => el('button', { type: 'button', className: 'recorte', dados: { recorte: id } }, figura, el('span', {}, el('b', { textContent: titulo }), el('small', { textContent: sub })));
    $('f-recorte').replaceChildren(faixaRank('', 'Geral', 'Força estimada', ic('tier', 40)), ...(lista.recortes ?? []).map((r) => faixaRank(r.id, r.nome, r.sub ?? '', emblema(r.liga, 44))));
    $('f-tipo').replaceChildren(botao('tipo', '', 'Todos os tipos', null, ic('ultra', 18)), ...Object.keys(CORES).map((t) => { const b = botao('tipo', t, t, null, icTipo(t)); b.style.setProperty('--c1', CORES[t]); b.classList.add('tipo'); return b; }));
    $('f-classe').replaceChildren(botao('classe', '', 'Todas as classes', null, ic('pvp', 18)), ...CLASSES.map(([n, nome, simbolo, dica]) => { const b = botao('classe', String(n), nome, null, el('i', { className: 'simbolo', textContent: simbolo })); b.title = `${nome}: ${dica} no PvP`; return b; }));
    const m = lista.medidoOuEstimado ?? {};
    $('tier-nota').replaceChildren(...[lista.comoFoiCalculada, lista.comoFoiCalculadaPvp ?? 'A Passiva de PvP aparece na ficha de cada pokémon, mas a força ainda não separa o peso dela.', lista.comoFoiCalculadaHunt, 'Medido: a porcentagem de vitórias no Diamante e o número de lutas. Estimado: a força, a força por região e as megas.', lista.observacao?.replace(/"provado"[^.]*\./, 'Com prova: 20 ou mais lutas reais analisadas.'), m.megas?.replace(/^Estimado: /, 'Megas: '), `Fonte: ${lista.fonte}.`].filter(Boolean).map((t) => el('p', { textContent: t })));
    desenharLista(false);
  }

  let posseAntes = '';
  desenhos.push((e) => { const agora = JSON.stringify(e.posse ?? {}); if (aba === 'tier' && agora !== posseAntes) { posseAntes = agora; desenharLista(false); } });
  addEventListener('aba', () => { if (aba === 'tier') preparar(); else { escolherPar(null); for (const d of [$('ficha'), $('comparar')]) if (d.open) d.close(); } });
  addEventListener('figuras', () => { if (aba === 'tier') desenharLista(false); });
  $('filtros').onclick = (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    for (const g of ['uso', 'forma', 'meus', 'tipo', 'classe']) if (b.dataset[g] !== undefined) f[g] = f[g] === b.dataset[g] && (g === 'tipo' || g === 'classe') ? '' : b.dataset[g];
    if (b.dataset.recorte !== undefined) f.recorte = b.dataset.recorte;
    const r = b.dataset.regiao;
    if (r === '') { f.regioes = []; f.noMapa = ''; }
    else if (r) {
      const tinha = f.regioes.includes(r), ordem = porNivel().map(([x]) => x);
      f.regioes = ordem.filter((x) => (x === r ? !tinha : f.regioes.includes(x)));
      if (!tinha) f.noMapa = r; else if (f.noMapa === r) f.noMapa = f.regioes.at(-1) ?? '';
    }
    if (b.id === 'ver-mapa') f.mapa = !f.mapa;
    if (b.dataset.verMapa) f.noMapa = b.dataset.verMapa;
    for (const t in abertos) delete abertos[t];
    desenharLista();
  };
  $('f-calculo').onchange = (ev) => { f.calculo = ev.target.checked; desenharLista(); };
  mapaRegiao.aoClicar(abrir);
  hub.aoLugares(async () => { await mapaRegiao.carregar(); if (aba === 'tier' && lista) verMapa(escolher()); });
  let esperaBusca;
  $('f-busca').oninput = (ev) => { f.busca = ev.target.value; clearTimeout(esperaBusca); esperaBusca = setTimeout(desenharLista, 150); };
  $('tiers').onclick = (ev) => {
    const mais = ev.target.closest('[data-mais]'), b = ev.target.closest('.peca');
    if (mais) { abertos[mais.dataset.mais] = 999; desenharLista(); } else if (b) abrir(b.dataset.chave);
  };
  $('comparar').onclick = (ev) => { if (ev.target === $('comparar')) $('comparar').close(); };
  $('ficha').onclick = (ev) => { if (ev.target === $('ficha')) $('ficha').close(); };
}
