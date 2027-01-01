// Aba Equipes: monta um time (ou puxa o de uma conta) e diz onde ele e fraco, onde e forte e o que esta sobrando.
{
  const VAGAS = 5, CHAVE = 'deck-equipe';
  let lista = null, todos = new Map(), meta = [], equipe = [], busca = '', trocarEm = -1;
  let modelo = null, fichas = {}, base = null, igual = false, faixa = 'top2000';
  const CORES = { Normal: '#a8a77a', Fogo: '#ee8130', 'Água': '#6390f0', Elétrico: '#f7d02c', Planta: '#7ac74c', Gelo: '#96d9d6', Lutador: '#e0574f', Veneno: '#c06bbd', Terra: '#e2bf65', Voador: '#a98ff3', Psíquico: '#f95587', Inseto: '#a6b91a', Pedra: '#c9b04e', Fantasma: '#9a7fc4', Dragão: '#8f6bff', Sombrio: '#a08672', Aço: '#b7b7ce', Fada: '#e69ac4' };
  const selo = (t, extra = '') => { const n = el('span', { className: 'selo-t' }, icTipo(t, 18), t, ...(extra ? [el('b', { textContent: extra })] : [])); n.style.setProperty('--c1', CORES[t]); return n; };
  const nomes = (ps) => juntar(ps.map((p) => p.nome));
  const acharNome = (n) => todos.get(figuras.chave(n));
  const guardar = () => { try { localStorage.setItem(`${CHAVE}-fichas`, JSON.stringify(Object.fromEntries(equipe.map((p) => [p.nome, fichas[p.nome]]).filter((x) => x[1])))); } catch { /* so nao lembra */ } try { localStorage.setItem(CHAVE, JSON.stringify(equipe.map((p) => p.nome))); } catch { /* so nao lembra na proxima vez */ } };

  async function preparar() {
    lista = (await hub.tier()) ?? lista;
    if (!lista) return;
    todos = new Map();
    for (const p of lista.pokemon) for (const f of p.formas) todos.set(figuras.chave(f.nome), { nome: f.nome, tipos: f.tipos ?? p.tipos, mega: !!f.mega, base: p.nome, sMais: !!f.pvp?.sMais, tier: f.pvp?.tier ?? f.tier, forca: f.pvp?.forca ?? f.forca ?? 0, provado: p.provado });
    if (!modelo) { const m = await hub.chance(); if (m) modelo = { ...m, conta: criarChance(m) }; try { fichas = JSON.parse(localStorage.getItem(`${CHAVE}-fichas`) ?? '{}') ?? {}; } catch { fichas = {}; } }
    meta = (lista.meta ?? []).map((m) => ({ ...acharNome(m.nome), ...m })).filter((m) => m.tipos);
    if (!equipe.length) { try { equipe = JSON.parse(localStorage.getItem(CHAVE) ?? '[]').map(acharNome).filter(Boolean).slice(0, VAGAS); } catch { /* comeca vazia */ } }
    if (!equipe.length) { const c = ordenar(estado.contas).find((x) => x.time?.length); if (c) puxar(c); }
    montar();
  }
  const daConta = (c) => (c.time ?? []).map((x) => ({ p: acharNome(x.nome) ?? acharNome(String(x.nome).replace(/shiny/i, '').trim()), nivel: x.nivel || 1, shiny: !!x.shiny || /shiny/i.test(x.nome) })).filter((x) => x.p).slice(0, VAGAS);
  function puxar(c) { for (const x of daConta(c)) fichas[x.p.nome] = { nivel: x.nivel, shiny: x.shiny }; equipe = (c.time ?? []).map((p) => acharNome(p.nome)).filter(Boolean).slice(0, VAGAS); trocarEm = -1; guardar(); }

  function por(nome) {
    const p = acharNome(nome);
    if (!p) return;
    if (trocarEm >= 0) equipe[trocarEm] = p; else if (equipe.length < VAGAS) equipe.push(p);
    trocarEm = -1; busca = ''; guardar(); montar(); $('e-busca')?.focus();
  }
  function vaga(i) {
    const p = equipe[i];
    if (!p) return el('button', { type: 'button', className: 'vaga vazia', onclick: () => $('e-busca').focus() }, ac('mais', 30), 'Vaga livre');
    const fi = fichaDe(p), campoNv = el('input', { type: 'number', min: 1, max: 99999, value: fi.nivel, ariaLabel: `Nível de ${p.nome}` }), campoSh = el('input', { type: 'checkbox', checked: fi.shiny });
    campoNv.onchange = () => { fichas[p.nome] = { ...fichaDe(p), nivel: Math.max(1, Math.min(99999, Math.round(Number(campoNv.value)) || 1)) }; guardar(); montar(); }; campoSh.onchange = () => { fichas[p.nome] = { ...fichaDe(p), shiny: campoSh.checked }; guardar(); montar(); };
    const n = el('div', { className: `vaga${trocarEm === i ? ' trocando' : ''}` }, figuras.icone(p.nome, 72), el('b', { textContent: p.nome }), el('span', { className: 'tipinhos' }, ...p.tipos.map((t) => { const x = icTipo(t, 20); x.title = t; return x; })),
      el('div', { className: 'vaga-ficha' }, el('label', {}, 'Nível', campoNv), el('label', { title: 'Marque se o seu é shiny' }, campoSh, ic('shiny', 16), 'Shiny')),
      el('div', { className: 'vaga-acoes' }, el('button', { type: 'button', title: `Trocar ${p.nome}`, ariaLabel: `Trocar ${p.nome}`, onclick: () => { trocarEm = trocarEm === i ? -1 : i; montar(); $('e-busca').focus(); } }, ac('trocar', 16)), el('button', { type: 'button', title: `Tirar ${p.nome}`, ariaLabel: `Tirar ${p.nome}`, onclick: () => { equipe.splice(i, 1); trocarEm = -1; guardar(); montar(); } }, ac('fechar', 14))));
    n.style.setProperty('--c1', CORES[p.tipos[0]]); n.style.setProperty('--c2', CORES[p.tipos[1] ?? p.tipos[0]]);
    return n;
  }
  function achados() {
    const q = figuras.chave(busca);
    if (!q) return [];
    return [...todos].filter(([k, p]) => k.includes(q) && !equipe.includes(p)).sort((a, b) => b[0].startsWith(q) - a[0].startsWith(q) || b[1].forca - a[1].forca).slice(0, 8).map(([, p]) => el('button', { type: 'button', onclick: () => por(p.nome) }, figuras.icone(p.nome, 34), p.nome, el('span', { className: 'tipinhos' }, ...p.tipos.map((t) => icTipo(t, 16)))));
  }

  const caixa = (classe, icone, titulo, ...filhos) => el('section', { className: `cartao ${classe}` }, el('h2', {}, typeof icone === 'string' ? ic(icone, 24) : icone, titulo), el('div', { className: 'vao-eq' }, ...filhos));
  const item = (selos, texto) => el('li', {}, el('div', { className: 'selos' }, ...selos), el('p', { textContent: texto }));
  // "4 dos 5" ou "os 5".
  const quantos = (n) => (n === equipe.length ? `os ${n}` : `${n} dos ${equipe.length}`);

  function resumo(a) {
    const frases = [];
    for (const r of a.repetidos) {
      const so = a.fortes.filter((x) => x.bate.length >= 3 && contra(r.tipo, [x.tipo]) > 1).map((x) => x.tipo);
      frases.push(`${quantos(r.quem.length).replace(/^o/, 'O')} são do tipo ${r.tipo}.${so.length ? ` Contra ${juntar(so)} o time é forte até demais: um ou dois ${r.tipo} já resolvem, e os outros repetem o mesmo trabalho.` : ''} Quem bate em ${r.tipo} bate no time quase todo.`);
    }
    if (a.fracos[0]) frases.push(`Maior perigo: ${juntar(a.fracos.slice(0, 2).map((x) => x.tipo))}. ${quantos(a.fracos[0].sofre.length).replace(/^o/, 'O')} recebem dano dobrado de ${a.fracos[0].tipo}.`); else frases.push('Nenhuma fraqueza empilhada: não há um tipo que derrube o time todo.');
    if (a.buracos.length) frases.push(`Ninguém bate forte em ${juntar(a.buracos.map((x) => x.tipo))}.`); else frases.push('O time tem golpe forte contra todos os tipos.');
    return frases;
  }

  // Sem nivel digitado, vale o nivel do meio do resto do time.
  function fichaDe(p) {
    if (fichas[p.nome]) return fichas[p.nome];
    const v = equipe.map((x) => fichas[x.nome]?.nivel).filter(Boolean).sort((a, b) => a - b);
    return { nivel: v.length ? v[v.length >> 1] : 1000, shiny: false };
  }
  const pctChance = (v) => (v < modelo.limitesExibicao.min ? `menos de ${modelo.limitesExibicao.min}%` : v > modelo.limitesExibicao.max ? `mais de ${modelo.limitesExibicao.max}%` : `${Math.round(v)}%`);
  function chances() {
    if (!modelo || equipe.length < VAGAS) return [caixa('e-chance', 'trofeu', 'Chance contra times reais', el('p', { className: 'suave', textContent: `Complete os ${VAGAS} pokémon para ver a chance do time em cada faixa do ranking.` }))];
    const conta = ordenar(estado.contas).find((c) => c.time?.length === VAGAS), da = conta ? daConta(conta) : [], outro = da.length === VAGAS && da.some((x) => !equipe.includes(x.p)) ? da : null;
    const todosNv = [...equipe.map((p) => fichaDe(p).nivel)].sort((a, b) => a - b), meio = todosNv[2];
    const meu = equipe.map((p) => { const x = fichaDe(p); return { nome: p.nome, nivel: nivelArena(igual && outro ? meio : x.nivel), shiny: x.shiny }; }), dele = outro?.map((x) => ({ nome: x.p.nome, nivel: nivelArena(igual ? meio : x.nivel), shiny: x.shiny }));
    const linhas = (lista.recortes ?? []).map((r) => ({ r, m: modelo.conta.naFaixa(meu, r.id), o: dele ? modelo.conta.naFaixa(dele, r.id) : null })).filter((x) => x.m);
    if (!linhas.length) return [];
    if (!linhas.some((x) => x.r.id === faixa)) faixa = linhas[0].r.id;
    const muda = (m, o) => { if (!o || m.semNumero || o.semNumero) return ''; const d = m.media - o.media; return el('small', { className: Math.abs(d) < 2 ? '' : d > 0 ? 'sobe' : 'desce', textContent: Math.abs(d) < 2 ? `empate com o time da ${conta.nick}` : `${d > 0 ? '▲' : '▼'} ${Math.round(Math.abs(d))} pontos contra o time da ${conta.nick}` }); };
    const linha = ({ r, m, o }) => { const i = el('i'); i.style.setProperty('--p', m.media / 100); return el('button', { type: 'button', className: `c-linha${m.media >= 50 ? ' bom' : ' ruim'}`, ariaPressed: String(r.id === faixa), onclick: () => { faixa = r.id; montar(); } }, emblema(r.liga, 34), el('span', {}, el('b', { textContent: r.nome }), muda(m, o)), ...(m.semNumero ? [el('em', { textContent: 'Sem número: aqui quase todos têm 5 megas ou shinies a mais' })] : [el('div', { className: 'trilho' }, i), el('strong', { textContent: pctChance(m.media) })])); };
    const esta = linhas.find((x) => x.r.id === faixa), time = (t) => el('li', {}, ...t.nomes.map((x) => { const n = figuras.icone(x, 40); n.title = x; return n; }), el('strong', { className: t.chance >= 50 ? 'sobe' : 'desce', textContent: pctChance(t.chance) }));
    const raros = equipe.filter((p) => (modelo.especies[p.nome]?.n ?? 0) < 15), chave = el('input', { type: 'checkbox', checked: igual }); chave.onchange = () => { igual = chave.checked; montar(); };
    return [caixa('e-chance', 'trofeu', 'Chance contra times reais (estimativa)', el('p', { textContent: 'De cada 100 lutas contra times dessa faixa, quantas o seu venceria. Clique numa faixa para ver os times dela.' }),
      ...(outro ? [el('label', { className: 'chave' }, chave, `Comparar com o time da ${conta.nick} com todos no mesmo nível, para ver só a diferença entre os pokémon`)] : []),
      el('div', { className: 'c-linhas' }, ...linhas.map(linha)),
      ...(esta.m.semNumero ? [el('p', { className: 'com-ic alerta' }, ac('alerta', 18), modelo.avisos.megaShinySemNumero)] : [...(esta.m.aproximado ? [el('p', { className: 'com-ic alerta' }, ac('alerta', 18), modelo.avisos.megaShinyDiferenca)] : []), el('div', { className: 'c-times' }, el('section', {}, el('h3', { textContent: `Times reais mais difíceis: ${esta.r.nome}` }), el('ul', {}, ...esta.m.dificeis.map(time))), el('section', {}, el('h3', { textContent: 'Times reais mais fáceis' }), el('ul', {}, ...esta.m.faceis.map(time))))]),
      ...(raros.length ? [el('p', { className: 'suave', textContent: `${nomes(raros)}: pouco usado nas lutas analisadas. A conta usa só vida, tipo e alcance.` })] : []),
      el('p', { className: 'suave', textContent: `${modelo.acerto} ${modelo.avisos.posicao} ${esta.m.times} times nesta faixa.` }))];
  }

  function montar() {
    const alvo = $('tela-equipe');
    if (!lista) return;
    const contas = ordenar(estado.contas).filter((c) => c.time?.length && c.nick), a = analisar(equipe, meta), cheia = equipe.length >= VAGAS && trocarEm < 0;
    const campo = el('input', { id: 'e-busca', type: 'search', value: busca, autocomplete: 'off', spellcheck: false, disabled: cheia, placeholder: cheia ? 'Time completo: tire ou troque um' : trocarEm >= 0 ? `Quem entra no lugar de ${equipe[trocarEm].nome}?` : 'Buscar pokémon para o time', ariaLabel: 'Buscar pokémon para o time' });
    const lugar = el('div', { id: 'e-achados' });
    campo.oninput = () => { busca = campo.value; lugar.replaceChildren(...achados()); };
    campo.onkeydown = (ev) => { if (ev.key === 'Enter') lugar.querySelector('button')?.click(); if (ev.key === 'Escape') { ev.stopPropagation(); busca = campo.value = ''; lugar.replaceChildren(); } };
    lugar.replaceChildren(...achados());
    const topo = el('section', { className: 'cartao', id: 'e-topo' }, el('div', { className: 'titulo' }, el('h1', {}, ic('equipe', 32), 'Simulador de equipes'), el('div', { className: 'opcoes' }, ...contas.map((c) => el('button', { type: 'button', title: `Usar o time atual da ${c.nick}`, onclick: () => { puxar(c); montar(); } }, ac('baixar', 16), `Time da ${c.nick}`)), ...(equipe.length ? [el('button', { type: 'button', onclick: () => { equipe = []; trocarEm = -1; guardar(); montar(); } }, ac('lixo', 16), 'Limpar')] : []))),
      el('div', { className: 'vagas' }, ...Array.from({ length: VAGAS }, (_, i) => vaga(i))), el('div', { id: 'e-procura' }, el('label', { id: 'e-campo' }, ac('lupa', 18), campo), lugar));
    if (!equipe.length) { alvo.replaceChildren(topo, el('p', { className: 'vazio-eq', textContent: contas.length ? 'Puxe o time de uma conta ou monte um do zero na busca.' : 'Monte um time pela busca. Os times das contas aparecem aqui quando elas estiverem jogando.' })); return; }

    const cand = [...todos.values()].filter((p) => !p.mega && (p.sMais || (p.provado && ['S', 'A'].includes(p.tier)))).map((p) => ({ ...p, bonus: (p.sMais ? 3 : 0) + (estado.posse?.[figuras.chave(p.base)]?.length ? 4 : 0) }));
    const trocas = equipe.length === VAGAS ? sugerir(equipe, cand, meta) : [];
    const porcento = Math.round(a.cobre * 100), medidor = el('i'); medidor.style.setProperty('--p', a.cobre);
    const nada = (t) => el('p', { className: 'suave', textContent: t });
    const ul = (linhas, vazio) => (linhas.length ? el('ul', {}, ...linhas) : nada(vazio));
    const motivo = (t) => { const nova = equipe.map((p) => (p === t.sai ? t.entra : p)), b = analisar(nova, meta), foi = a.buracos.filter((x) => !b.buracos.some((y) => y.tipo === x.tipo)).map((x) => x.tipo), menos = a.fracos.filter((x) => !b.fracos.some((y) => y.tipo === x.tipo)).map((x) => x.tipo); return [foi.length ? `cobre ${juntar(foi)}` : '', menos.length ? `tira a fraqueza a ${juntar(menos)}` : '', Math.round(b.cobre * 100) > porcento ? `resposta ao meta vai de ${porcento}% para ${Math.round(b.cobre * 100)}%` : ''].filter(Boolean).join('; ') || 'deixa os tipos mais variados'; };
    const nivel = (d) => el('span', { className: `duelo n${d.nota}` }, ac(d.nota === 2 ? 'certo' : d.nota === 1 ? 'menos' : 'fechar', 15), d.nota === 2 ? 'Responde bem' : d.nota === 1 ? 'Equilibrado' : 'Sofre');
    alvo.replaceChildren(topo,
      caixa('e-resumo', 'pvp', 'Em poucas palavras', ...resumo(a).map((t) => el('p', { textContent: t })), ...(meta.length ? [el('div', { className: 'e-meta' }, el('span', {}, 'Resposta aos times mais usados'), el('div', { className: 'trilho' }, medidor), el('b', { textContent: `${porcento}%` }))] : [])),
      ...chances(),
      el('div', { className: `grade-eq${a.sobras.length ? '' : ' tres'}` },
        caixa('e-fraco', 'defesa', 'Seu time é fraco contra', ul(a.fracos.map((x) => item([selo(x.tipo, `${x.sofre.length}`)], `Dano dobrado em ${nomes(x.sofre)}${x.dobro.length ? `, e quatro vezes em ${nomes(x.dobro)}` : ''}. ${x.segura.length ? `Quem segura: ${nomes(x.segura)}.` : 'Ninguém segura.'}`)), 'Nenhum tipo pega o time em peso.')),
        caixa('e-forte', 'status', 'Seu time é forte contra', ul(a.fortes.filter((x) => !a.sobras.includes(x)).map((x) => item([selo(x.tipo, `${x.bate.length}`)], `${nomes(x.bate)} ${x.bate.length > 1 ? 'batem' : 'bate'} dobrado.`)), a.sobras.length ? 'Veja ao lado: a força está toda concentrada.' : 'Nenhum tipo com dois ou mais golpes fortes.')),
        ...(a.sobras.length ? [caixa('e-sobra', 'mochila', 'Sobrando, sem necessidade', ul(a.sobras.map((x) => item([selo(x.tipo, `${x.bate.length}`)], `${quantos(x.bate.length).replace(/^o/, 'O')} batem dobrado em ${x.tipo}. Dois já bastam.`)), ''))] : []),
        caixa('e-falta', 'alvo', 'Falta cobrir', ul(a.buracos.map((x) => { const b = TIPOS.filter((t) => contra(t, [x.tipo]) > 1); return item([selo(x.tipo)], b.length ? `Para bater forte: ${juntar(b)}.` : ''); }), 'Todos os tipos cobertos.'))),
      ...(trocas.length ? [caixa('e-trocas', 'pokedex', 'Trocas que mais ajudam nos tipos', el('ul', {}, ...trocas.map((t) => el('li', {}, el('div', { className: 'troca' }, figuras.icone(t.sai.nome, 48), el('span', {}, 'sai ', el('b', { textContent: t.sai.nome })), ac('voltar', 22), figuras.icone(t.entra.nome, 48), el('span', {}, 'entra ', el('b', { textContent: t.entra.nome }))), el('p', { textContent: `${motivo(t)[0].toUpperCase()}${motivo(t).slice(1)}.${estado.posse?.[figuras.chave(t.entra.base)]?.length ? ` Você já tem na ${juntar([...new Set(estado.posse[figuras.chave(t.entra.base)].map((d) => d.nick))])}.` : ''}` }), el('button', { type: 'button', className: 'link', onclick: () => { equipe[equipe.indexOf(t.sai)] = acharNome(t.entra.nome); guardar(); montar(); } }, ac('certo', 15), 'Testar')))), nada('Só compara tipos. Nível, nota, golpes e posição pesam mais na luta: teste aqui antes de mexer num time que está vencendo.'))] : []),
      ...(meta.length ? [caixa('e-duelos', 'tier', 'Contra os mais usados', el('div', { className: 'duelos' }, ...a.duelos.map((d) => el('article', { title: d.ganha.length ? `Leva vantagem: ${nomes(d.ganha)}` : d.bate.length ? `Bate dobrado: ${nomes(d.bate)}` : 'Ninguém bate dobrado' }, figuras.icone(d.nome, 52), el('b', { textContent: d.nome }), el('small', { textContent: `em ${d.uso.toLocaleString('pt-BR')}% dos times` }), nivel(d), el('small', { textContent: d.ganha.length ? `use ${nomes(d.ganha.slice(0, 2))}` : d.perde.length ? `cuidado com ${nomes(d.perde.slice(0, 2))}` : '' })))), nada(lista.metaNota ?? ''))] : []),
      el('details', { className: 'cartao', id: 'e-como' }, el('summary', {}, ic('professor', 24), 'Como o simulador calcula'), el('div', { className: 'vao-eq' }, nada('Usa a tabela clássica de 18 tipos, com Fada. A tabela do jogo só existe com a conta aberta, mas o que a Wiki dele mostra bate com ela. Na Hunt os valores mudam um pouco: 2 vezes vira 2,5 e 4 vezes vira 5,5.'), nada('Golpe forte é o do próprio tipo do pokémon que causa dano dobrado. TMs e golpes de outros tipos não entram na conta.'))));
  }
  const ver = () => { if (aba === 'equipe') preparar(); };
  addEventListener('aba', ver);
  addEventListener('figuras', () => { if (aba === 'equipe' && lista) montar(); });
}
