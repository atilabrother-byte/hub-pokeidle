// Aba Tier list. "forca" e estimativa; so "vitorias" e "lutas" sao medidas, e a tela diz isso.
{
  const CORES = { Normal: '#a8a77a', Fogo: '#ee8130', 'Água': '#6390f0', Elétrico: '#f7d02c', Planta: '#7ac74c', Gelo: '#96d9d6', Lutador: '#e0574f', Veneno: '#c06bbd', Terra: '#e2bf65', Voador: '#a98ff3', Psíquico: '#f95587', Inseto: '#a6b91a', Pedra: '#c9b04e', Fantasma: '#9a7fc4', Dragão: '#8f6bff', Sombrio: '#a08672', Aço: '#b7b7ce', Fada: '#e69ac4' };
  const TIERS = ['S+', 'S', 'A', 'B', 'C', 'D'], classe = (t) => `t${t === 'S+' ? 'SP' : t}`, PAGINA = 48;
  // Cada grupo aceita varias marcas. Dentro do grupo elas somam; entre grupos, combinam. Grupo sem marca mostra tudo.
  const GRUPOS = ['uso', 'forma', 'meus', 'prova', 'classe', 'tipo', 'recorte'], INICIO = { uso: ['pvp'], prova: ['lutas'] };
  const f = { regioes: [], noMapa: '', mapa: false, busca: '' }, abertos = {};
  const zerar = (g) => { f[g] = [...(INICIO[g] ?? [])]; }, noInicio = (g) => f[g].join() === (INICIO[g] ?? []).join(), passa = (g, v) => !f[g].length || f[g].includes(v);
  GRUPOS.forEach(zerar);
  const soHunt = () => f.uso.join() === 'hunt', osDois = () => f.uso.length > 1, piorTier = (a, b) => (TIERS.indexOf(a) > TIERS.indexOf(b) ? a : b), melhorTier = (a, b) => (piorTier(a, b) === a ? b : a);
  let lista = null, temHunt = false;
  const data = (t) => t?.split('-').reverse().join('/') ?? '';
  const virgula = (n) => n.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  // Com regioes normais marcadas, vale a forca na mais avancada delas. Com a Outland no meio, vale a geral.
  const soOutland = () => f.regioes.length === 1 && f.regioes[0] === 'Outland';
  const faixaDe = (uso) => (soOutland() ? (uso === 'hunt' ? 'Outland' : null) : f.regioes.includes('Outland') ? null : lista.regioes.findLast((r) => f.regioes.includes(r.nome))?.nome ?? null);

  // A pontuacao de uma forma no uso e na regiao escolhidos. Sem dado, a forma fica de fora.
  function ponto(forma, uso = soHunt() ? 'hunt' : 'pvp') {
    const p = uso === 'hunt' ? forma.hunt : forma.pvp ?? forma;
    if (!p) return null;
    const faixa = faixaDe(uso);
    const forca = faixa ? p.forcaPorFaixa?.[faixa] : p.forca, tier = faixa ? p.tierPorFaixa?.[faixa] : p.tier;
    const meta = p.sMais && (!faixa || !p.sMaisPorFaixa || p.sMaisPorFaixa.includes(faixa));
    return forca == null ? null : { forca, tier: meta ? 'S+' : tier };
  }

  // Recorte: so o que foi visto nos times de uma faixa do ranking. Vale so no PvP.
  const recortes = () => (soHunt() ? [] : (lista.recortes ?? []).filter((r) => f.recorte.includes(r.id)));
  // Com varias faixas marcadas, entra quem apareceu em qualquer uma, com o melhor tier que teve nelas.
  function noRecorte(forma, recs) {
    const vistos = recs.map((r) => ({ r, x: r.pokemon[forma.nome] })).filter((v) => v.x?.tier);
    return vistos.length ? { vistos, tier: vistos.map((v) => v.x.tier).reduce(melhorTier), forca: Math.max(...vistos.map((v) => v.x.uso ?? 0)) } : null;
  }
  // Varias faixas tem o mesmo emblema no jogo (da posicao 500 em diante e tudo Diamante), entao o numero da faixa vai junto.
  const numFaixa = (r) => { const n = Number(r.nome.match(/^Top .*?([\d.]+)$/)?.[1].replace(/\./g, '')); return n ? (n >= 1000 ? `${n / 1000} mil` : String(n)) : ''; };
  const emblemaFaixa = (r, px) => el('span', { className: 'emb' }, emblema(r.liga, px), ...(numFaixa(r) ? [el('b', { textContent: numFaixa(r) })] : []));
  // Compara a equipe da conta com mais pontos com o que se ve na faixa. Mediana com mediana.
  const mediana = (v) => { const o = [...v].sort((a, b) => a - b), m = o.length >> 1; return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2; };
  function meuTime() {
    const nick = [...(estado.pvp ?? [])].sort((a, b) => b.pr - a.pr)[0]?.nick, conta = estado.contas.find((c) => c.nick === nick) ?? estado.contas.find((c) => c.time?.length);
    const soltos = new Map(lista.pokemon.flatMap((p) => p.formas.map((forma) => [figuras.chave(forma.nome), { p, forma }])));
    const time = (conta?.time ?? []).map((t) => ({ nivel: t.nivel, ...soltos.get(figuras.chave(t.nome).replace(/^shiny /, '')) })).filter((t) => t.forma);
    return time.length ? { nick: conta.nick, time } : null;
  }
  function contraMim(rec) {
    const meu = rec.tipos?.length ? meuTime() : null;
    if (!meu) return '';
    const { time } = meu, n = time.length, niveis = time.map((t) => t.nivel).filter(Boolean), nivel = niveis.length ? Math.round(mediana(niveis)) : null, fatia = (f2) => Math.round(time.filter(f2).length / n * 100);
    const meusTipos = new Set(time.flatMap((t) => t.forma.tipos ?? t.p.tipos)), rivaisDaFaixa = Object.entries(rec.pokemon).sort((a, b) => (b[1].uso ?? 0) - (a[1].uso ?? 0)).slice(0, 20).map(([nome, x]) => { const a = achar(nome); return a && { nome, uso: x.uso ?? 0, tipos: a.forma.tipos ?? a.p.tipos }; }).filter(Boolean);
    const cobre = Math.round(analisar(time.map((t) => ({ nome: t.forma.nome, tipos: t.forma.tipos ?? t.p.tipos })), rivaisDaFaixa).cobre * 100);
    const linha = (icone, nome, a, b, bom) => el('li', { className: bom == null ? '' : bom ? 'bom' : 'ruim' }, el('span', {}, ic(icone, 20), nome), el('b', { textContent: a }), el('b', { textContent: b }));
    const forcaNivel = rec.nivelTipico && nivel ? Math.round((nivel / rec.nivelTipico) ** 0.45 * 100) : null;
    const falta = [forcaNivel != null && (forcaNivel < 90 ? `Falta nível: no PvP, o nível do seu time vale cerca de ${forcaNivel}% do nível desta faixa.` : 'O nível do seu time está no ponto desta faixa.'), cobre < 50 ? `Falta time: pelos tipos, ele responde a só ${cobre}% dos mais usados daqui.` : `Pelos tipos, ele responde a ${cobre}% dos mais usados daqui.`, rec.megas >= 50 && fatia((t) => t.forma.mega) < 50 ? 'Aqui quase todos usam mega.' : ''].filter(Boolean).join(' ');
    return el('div', { className: 'contra-mim' }, el('h3', {}, ic('pvp', 20), `O time de ${meu.nick} contra esta faixa`), el('p', { textContent: falta }),
      el('ul', {}, el('li', { className: 'cab' }, el('span'), el('b', { textContent: 'Seu time' }), el('b', { textContent: 'Faixa' })), ...(rec.nivelTipico && nivel ? [linha('xp', 'Nível típico', inteiro(nivel), `cerca de ${inteiro(rec.nivelTipico)}`, forcaNivel >= 90)] : []), linha('mega', 'Mega', `${fatia((t) => t.forma.mega)}%`, `${inteiro(rec.megas ?? 0)}%`), ...(rec.passivas != null ? [linha('shiny', 'Com Passiva de PvP', `${fatia((t) => t.forma.pvp?.passiva ?? (!t.forma.mega && t.p.passivaPvp))}%`, `${inteiro(rec.passivas)}%`)] : [])),
      el('div', { className: 'fila' }, el('small', { textContent: 'Tipos mais comuns aqui:' }), ...rec.tipos.slice(0, 7).map((t) => { const s = selo(t.tipo); s.append(` ${inteiro(t.uso)}%`); if (meusTipos.has(t.tipo)) { s.classList.add('meu-tipo'); s.title = 'Seu time tem este tipo'; } return s; })));
  }
  const pct = (v) => (v == null ? 'sem dado' : `${virgula(v)}%`);
  const classeForma = (x) => classeDe(x.nome, x.base, lista.classes), classeInfo = (x) => CLASSES.find(([n]) => n === classeForma(x));
  const seloClasse = (x) => { const c = classeInfo(x); return c ? [el('span', { className: 'selo-classe', title: `${c[1]}: ${c[3]} no PvP` }, el('i', { textContent: c[2] }), c[1])] : []; };
  function escolher() {
    const recs = recortes(), saida = [], busca = figuras.chave(f.busca);
    for (const p of lista.pokemon) {
      // So Outland na Hunt: qualquer pokemon pode farmar la, entao todos entram.
      if (f.regioes.length && !f.regioes.includes(p.regiao) && !(soOutland() && soHunt())) continue;
      if (!recs.length && !soHunt() && !passa('prova', p.provado ? 'lutas' : 'calculo')) continue;
      const donos = estado.posse?.[figuras.chave(p.nome)] ?? [];
      if (!passa('meus', donos.length ? 'tenho' : 'falta')) continue;
      if (busca && !figuras.chave(p.nome).includes(busca)) continue;
      for (const forma of p.formas) {
        if (!passa('forma', forma.mega ? 'mega' : 'base')) continue;
        if (f.tipo.length && !(forma.tipos ?? p.tipos).some((t) => f.tipo.includes(t))) continue;
        if (!passa('classe', String(classeForma(forma)))) continue;
        const pvp = soHunt() ? null : recs.length ? noRecorte(forma, recs) : ponto(forma, 'pvp'), hunt = f.uso.includes('hunt') ? ponto(forma, 'hunt') : null;
        // PvP e Hunt juntos: vale o pior dos dois tiers, para so ficar em cima quem serve para os dois.
        if (osDois() ? pvp && hunt : pvp ?? hunt) saida.push({ tier: osDois() ? piorTier(pvp.tier, hunt.tier) : (pvp ?? hunt).tier, forca: osDois() ? (pvp.forca + hunt.forca) / 2 : (pvp ?? hunt).forca, pvp, hunt, p, forma, donos });
      }
    }
    return saida.sort((a, b) => TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier) || b.forca - a.forca);
  }

  // O mapa so abre pelo botao. Sem regiao marcada, da para trocar entre todos os mapas.
  const porNivel = () => [...lista.regioes.map((r) => [r.nome, r.de]), ['Outland', 150]].sort((a, b) => a[1] - b[1]);
  function verMapa(itens) {
    const quais = f.regioes.length ? f.regioes : porNivel().map(([r]) => r);
    mapaRegiao.mostrar(f.mapa ? (quais.includes(f.noMapa) ? f.noMapa : quais[0]) : '', itens, quais);
  }

  const bolinhas = (donos) => el('span', { className: 'donos' }, ...donos.map((d) => el('i', { className: cor(d.nick), title: `${d.nick}${d.nivel ? `: nível ${inteiro(d.nivel)}` : ''}` })));
  function numeros({ pvp, hunt }) {
    const v = pvp?.vistos, par = (icone, texto) => el('span', { className: 'par' }, icone, texto), saida = [];
    if (v?.length === 1 && recortes().length === 1 && !hunt) return [el('span', { className: 'forca', textContent: pct(v[0].x.uso) }), el('small', { className: 'vence', textContent: v[0].x.vitorias == null ? 'vitórias: sem dado' : `vence ${pct(v[0].x.vitorias)}${v[0].x.pouco ? ' *' : ''}` })];
    if (v) saida.push(...v.map(({ r, x }) => { const n = par(numFaixa(r) ? el('b', { className: 'num', textContent: numFaixa(r) }) : emblema(r.liga, 22), pct(x.uso) + (x.pouco ? ' *' : '')); n.title = `${r.nome}: em ${pct(x.uso)} dos times, tier ${x.tier}`; return n; }));
    else if (pvp && !hunt) return [el('span', { className: 'forca', textContent: virgula(pvp.forca) })];
    else if (pvp) saida.push(par(ic('pvp', 18), virgula(pvp.forca)));
    if (hunt) { if (!saida.length) return [el('span', { className: 'forca', textContent: virgula(hunt.forca) })]; saida.push(par(ic('hunt', 18), virgula(hunt.forca))); }
    return [el('span', { className: 'pares' }, ...saida)];
  }
  function peca(item, i) {
    const { p, forma, donos } = item, t = forma.tipos ?? p.tipos;
    const b = el('button', { type: 'button', className: `peca${donos.length ? ' tenho' : ''}`, dados: { chave: forma.nome }, title: `${forma.nome}: ${t.join(' e ')}` }, figuras.icone(forma.nome, 64), el('b', { textContent: forma.nome }), el('span', { className: 'tipinhos' }, ...t.map((x) => icTipo(x, 16))), ...numeros(item), bolinhas(donos));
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
    const recs = recortes(), todos = escolher();
    $('b-recorte').hidden = soHunt() || !lista.recortes?.length;
    $('b-prova').hidden = soHunt() || !!recs.length;
    for (const b of document.querySelectorAll('[data-limpar]')) b.hidden = b.dataset.limpar === 'regiao' ? !f.regioes.length : noInicio(b.dataset.limpar);
    $('limpar-tudo').hidden = !f.busca && !f.regioes.length && GRUPOS.every(noInicio);
    for (const g of GRUPOS) for (const b of document.querySelectorAll(`#filtros [data-${g}]`)) b.setAttribute('aria-pressed', String(f[g].includes(b.dataset[g])));
    for (const b of document.querySelectorAll('#f-regiao [data-regiao]')) b.setAttribute('aria-pressed', String(f.regioes.includes(b.dataset.regiao)));
    const ou = (a) => (a.length < 2 ? a[0] : `${a.slice(0, -1).join(', ')} ou ${a.at(-1)}`), mostra = osDois() ? 'Com PvP e Hunt marcados, vale o tier mais baixo dos dois: em cima fica quem é bom nos dois' : recs.length ? 'O número é em quantos times, de cada 100, ele aparece' : soHunt() ? 'O número é a nota de Hunt, de 0 a 100' : 'O número é a força estimada no PvP';
    const onde = soOutland() && soHunt() ? 'para farmar na Outland' : soOutland() ? 'da Outland' : f.regioes.length ? `de ${juntar(f.regioes)}` : 'de todas as regiões';
    $('tier-resumo').textContent = todos.length ? `${inteiro(todos.length)} pokémon ${onde}${f.tipo.length ? `, do tipo ${ou(f.tipo)}` : ''}${f.classe.length ? `, da classe ${ou(f.classe.map((c) => CLASSES[c - 1][1]))}` : ''}${recs.length ? `, na faixa ${ou(recs.map((r) => r.nome))}` : ''}. ${mostra}.` : 'Nenhum pokémon com esses filtros.';
    const sobre = (rec) => el('section', { className: 'cartao', className: 'cartao recorte-sobre' }, emblemaFaixa(rec, 60), el('div', {}, el('h2', { textContent: `Meta: ${rec.nome}` }), el('p', { textContent: [rec.criterio, rec.times >= 1e6 ? `São cerca de ${virgula(rec.times / 1e6)} milhões de times.` : '', `Dados de ${data(rec.atualizado ?? lista.atualizado)}.`].filter(Boolean).join(' ') }), el('p', {}, el('b', { textContent: [rec.megas != null && `${inteiro(rec.megas)}% dos pokémon usados são mega`, rec.shiny != null && `${inteiro(rec.shiny)}% são shiny`, rec.vitoriaMedia != null && `média de vitórias ${pct(rec.vitoriaMedia)}`].filter(Boolean).join(' · ') })), contraMim(rec), ...(rec.amostraPequena || todos.some((x) => x.pvp?.vistos?.some((v) => v.r === rec && v.x.pouco)) ? [el('p', { className: 'com-ic alerta' }, ac('alerta', 18), rec.amostraPequena ? `Amostra pequena: ${inteiro(rec.times)} jogadores. Use como pista. O * marca quem tem poucas lutas.` : 'O * marca pokémon com poucas lutas nesta faixa.')] : [])));
    $('tiers').replaceChildren(...recs.map(sobre), ...TIERS.map((t) => {
      const grupo = todos.filter((x) => x.tier === t);
      if (!grupo.length) return '';
      const n = abertos[t] ?? PAGINA;
      return el('section', { className: `tier ${classe(t)}` }, el('h2', { ariaLabel: `Tier ${t}` }, t, ...(t === 'S+' ? [el('small', { textContent: osDois() ? 'Nos dois' : soHunt() ? 'Recomendado' : 'Meta atual' })] : [])), el('div', { className: 'pecas' }, ...(t === 'S+' && !recs.length && !osDois() && lista.criterioSMais?.[f.uso[0]] ? [el('p', { className: 'criterio' }, ic('tier', 22), lista.criterioSMais[f.uso[0]])] : []), ...grupo.slice(0, n).map(peca), ...(grupo.length > n ? [el('button', { type: 'button', className: 'mais', dados: { mais: t }, textContent: `Mais ${inteiro(grupo.length - n)}` })] : [])));
    }));
    verMapa(todos);
    $('ver-mapa').setAttribute('aria-expanded', String(f.mapa)); $('ver-mapa').lastChild.data = f.mapa ? 'Fechar mapa' : 'Ver mapa';
    if (animado) mover(antes);
  }

  const STATUS = [['hp', 'HP'], ['atk', 'Ataque'], ['def', 'Defesa'], ['spa', 'Ataque Esp.'], ['spd', 'Defesa Esp.'], ['spe', 'Velocidade']];
  const barra = (nome, v, max, texto) => { const i = el('i'); i.style.setProperty('--p', Math.max(0, Math.min(1, v / max))); return el('li', {}, el('span', { textContent: nome }), el('div', { className: 'trilho' }, i), el('b', { textContent: texto ?? inteiro(v) })); };
  const selo = (t) => { const n = el('span', { className: 'tipo' }, icTipo(t), t); n.style.setProperty('--c1', CORES[t]); return n; };

  // Rivais do ranking: das faixas marcadas; sem marca, da Liga Diamante, que e a maior amostra.
  function rivais() {
    const recs = recortes(), fontes = recs.length ? recs : (lista.recortes ?? []).filter((r) => r.id === 'diamante'), uso = new Map();
    for (const r of fontes) for (const [n, x] of Object.entries(r.pokemon)) uso.set(n, Math.max(uso.get(n) ?? 0, x.uso ?? 0));
    if (!fontes.length) for (const m of lista.meta ?? []) uso.set(m.nome, m.uso);
    return { onde: fontes.length ? juntar(fontes.map((r) => r.nome)) : 'ranqueado', lista: [...uso].map(([n, u]) => { const a = achar(n); return a && u > 0 && { nome: n, uso: u, tipos: a.forma.tipos ?? a.p.tipos, tenho: !a.forma.mega && !!estado.posse?.[figuras.chave(a.p.nome)]?.length }; }).filter(Boolean).sort((a, b) => b.uso - a.uso) };
  }
  function quemVence(tipos) {
    const r = rivais(), g = confronto(tipos, r.lista), POR_VEZ = 6;
    const grupo = ([titulo, vezes, quem]) => {
      if (!quem.length) return '';
      const caixa = el('div', { className: 'rivais' }), mais = el('button', { type: 'button', className: 'limpar' });
      let n = 0;
      const abrirMais = () => {
        caixa.append(...quem.slice(n, n += n ? 30 : POR_VEZ).map((x) => el('button', { type: 'button', className: `rival${x.tenho ? ' tenho' : ''}`, title: `${x.nome}: ${x.tipos.join(' e ')}${x.tenho ? '. Você já tem' : ''}`, onclick: () => abrirFicha(x.nome) }, figuras.icone(x.nome, 36), el('span', {}, el('b', { textContent: x.nome }), el('small', { textContent: x.uso < 0.1 ? 'menos de 0,1%' : pct(x.uso) })), ...(x.tenho ? [ic('bola', 16)] : []))));
        mais.hidden = n >= quem.length; mais.textContent = `Ver mais ${inteiro(Math.min(30, quem.length - n))}`;
      };
      mais.onclick = abrirMais; abrirMais();
      return el('section', {}, el('header', {}, el('b', { textContent: titulo }), el('span', { className: 'vezes', textContent: vezes }), mais), caixa);
    };
    const lado = (cls, icone, titulo, grupos) => el('div', { className: `vence-${cls}` }, el('h4', {}, ic(icone, 20), titulo), ...(grupos.some((x) => x[2].length) ? grupos.map(grupo) : [el('p', { className: 'suave', textContent: 'Ninguém do ranking, olhando só os tipos.' })]));
    return [el('h3', {}, ic('pvp'), 'Quem vence quem'), el('p', { className: 'nota-vence', textContent: `Os mais usados primeiro (${r.onde}). A Pokébola marca quem você já tem. Compara só os tipos: nível, nota e posição também pesam.` }), lado('forte', 'trofeu', 'Forte contra', g.forte), lado('fraco', 'alvo', 'Fraco contra', g.fraco)];
  }

  // Responde na hora se o pokemon e bom ou nao, para PvP e para Hunt.
  const PALAVRA = { 'S+': 'Excelente', S: 'Excelente', A: 'Muito bom', B: 'Na média', C: 'Abaixo da média', D: 'Fraco' }, nivelDe = (t) => TIERS.length - TIERS.indexOf(t);
  function vale(forma) {
    const pvp = ponto(forma, 'pvp'), hunt = ponto(forma, 'hunt'), a = pvp ? nivelDe(pvp.tier) : 0, b = hunt ? nivelDe(hunt.tier) : 0; // 4 = tier A
    const [cls, frase] = a >= 4 && b >= 4 ? ['sim', 'Vale a pena: é bom no PvP e na Hunt.'] : a >= 4 ? ['sim', 'Vale a pena para o PvP. Para farmar na Hunt há melhores.'] : b >= 4 ? ['sim', 'Vale a pena para farmar na Hunt. Para o PvP há melhores.'] : a === 3 || b === 3 ? ['meio', `Dá para usar ${a === 3 && b === 3 ? 'no PvP e na Hunt' : a === 3 ? 'no PvP' : 'na Hunt'} enquanto não tem um melhor.`] : ['nao', 'Não vale investir: há pokémon melhores para o PvP e para a Hunt.'];
    const quadro = (icone, nome, v, texto) => el('div', { className: `vale-item ${v ? classe(v.tier) : ''}` }, el('span', {}, ic(icone, 22), nome), el('strong', { textContent: v?.tier ?? '?' }), el('div', {}, el('b', { textContent: v ? PALAVRA[v.tier] : 'Sem dado' }), el('small', { textContent: v ? texto(v) : 'ainda não calculado' })));
    const itens = [quadro('pvp', 'PvP', pvp, (v) => `vence ${virgula(v.forca)} em cada 100, estimado`), quadro('hunt', 'Hunt', hunt, (v) => `nota ${virgula(v.forca)} de 100, estimada`)];
    return el('section', { className: `vale ${cls}` }, el('p', {}, ac(cls === 'sim' ? 'certo' : cls === 'nao' ? 'fechar' : 'alerta', 22), frase), el('div', {}, ...(soHunt() ? itens.reverse() : itens)));
  }

  async function abrirFicha(nome) {
    const p = lista.pokemon.find((x) => x.formas.some((y) => y.nome === nome)), forma = p?.formas.find((x) => x.nome === nome);
    if (!p) return;
    const hunt = soHunt(), tipos = forma.tipos ?? p.tipos, v = ponto(forma) ?? forma, daFaixa = noRecorte(forma, recortes()), d = $('ficha'), faixas = (hunt ? forma.hunt : forma.pvp ?? forma)?.forcaPorFaixa ?? {};
    d.style.setProperty('--c1', CORES[tipos[0]]); d.style.setProperty('--c2', CORES[tipos[1] ?? tipos[0]]);
    const alvosDe = forma.hunt?.melhoresAlvos ?? {}, uma1 = f.regioes.length === 1 ? f.regioes[0] : '', alvos = uma1 ? alvosDe[uma1] ?? [] : Object.entries(alvosDe).map(([r, a]) => `${a[0]} (${r})`);
    const passos = (p.evolucoes ?? []).map((e) => `${e.para} no nível ${inteiro(e.nivel)}`);
    const nivelHunt = p.nivelHunt ? `${inteiro(p.nivelHunt)}${p.nivelHuntAproximado ? ' ou mais' : ''}` : null;
    const lugar = el('div', { className: 'pedestal' }, el('div', { className: 'raios' }), el('div', { className: 'sombra' }));
    const contas = Object.keys(Object.fromEntries(estado.contas.filter((c) => c.nick).map((c) => [c.nick, 1]))), donos = estado.posse?.[figuras.chave(p.nome)] ?? [];
    d.replaceChildren(
      el('button', { type: 'button', className: 'fechar', ariaLabel: 'Fechar', title: 'Fechar', onclick: () => d.close() }, ac('fechar', 16)), lugar,
      el('div', { className: 'dados' }, el('h2', { textContent: forma.nome }), el('div', { className: 'fila' }, ...tipos.map(selo), ...seloClasse(forma), ...(daFaixa ? daFaixa.vistos.map(({ r, x }) => el('span', { className: `tier-selo ${classe(x.tier)}` }, emblema(r.liga, 20), `${r.nome}: ${x.tier}`)) : [])), vale(forma),
        el('p', { className: 'suave', textContent: hunt ? `Nota de Hunt ${virgula(v.forca)} de 100. É só cálculo, sem teste em Hunt real.` : [forma.mega ? 'A força de mega é sempre estimativa.' : p.provado ? `Visto em ${inteiro(p.lutas)} lutas reais.` : 'Só cálculo: poucas lutas reais.', forma.vitorias != null ? `Vence ${virgula(forma.vitorias)}% no Diamante, número oficial do jogo.` : p.vitorias != null && !forma.mega ? `Vence ${virgula(p.vitorias)}% no Diamante, número oficial do jogo.` : ''].join(' ') }),
        ...((hunt ? forma.hunt : forma.pvp)?.sMais ? [el('p', { className: 'por-que tSP' }, el('b', { textContent: 'S+ ' }), (hunt ? forma.hunt : forma.pvp).sMais)] : []),
        el('ul', { className: 'lista' }, el('li', {}, el('span', {}, ic('pvp'), 'Passiva de PvP'), forma.pvp?.passiva ? el('button', { type: 'button', className: 'ver-passiva', title: 'Ver o que essa passiva faz', onclick: () => guiaPassivas(lista, CORES, forma.pvp.passiva) }, forma.pvp.passiva, ac('olho', 16)) : el('b', { textContent: 'não tem' })),
          ...(hunt && alvos.length ? [el('li', {}, el('span', {}, ic('hunt'), uma1 ? `Melhores Hunts em ${uma1}` : 'Melhores Hunts'), el('b', { textContent: juntar(alvos) }))] : []),
          ...(p.capturar ? [el('li', {}, el('span', {}, ic('mapa'), 'Onde capturar'), el('b', { textContent: `${p.capturar}, ${p.regiao}${nivelHunt ? `, nível ${nivelHunt}` : ''}` }))] : []), ...(passos.length ? [el('li', {}, el('span', {}, ic('shiny'), 'Evolui para'), el('b', { textContent: juntar(passos) }))] : [])),
        el('button', { type: 'button', className: 'forte comparar', onclick: () => { d.close(); escolherPar(forma.nome); } }, ac('comparar', 20), 'Comparar com outro'),
        el('h3', {}, ic('bola'), 'Nas suas contas'), el('div', { className: 'fila', id: 'ficha-contas' }, ...(contas.length ? contas.map((n) => {
          const x = donos.find((y) => y.nick === n);
          return el('button', { type: 'button', className: `dono ${cor(n)}`, ariaPressed: String(!!x), disabled: !!x && !x.mao, title: x && !x.mao ? 'Lido do jogo' : 'Clique para marcar ou desmarcar', onclick: () => { hub.tenho(n, p.nome, !x); setTimeout(() => abrirFicha(nome), 120); } }, el('i'), el('b', { textContent: n }), x ? (x.nivel ? `nível ${inteiro(x.nivel)}${x.nota ? `, nota ${x.nota.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}` : ''}` : 'marcado por você') : 'não tem');
        }) : [el('p', { className: 'suave', textContent: 'As contas aparecem quando estiverem abertas.' })])),
        ...(hunt ? [] : quemVence(tipos)),
        ...(!hunt && lista.recortes?.length ? [el('h3', {}, ic('pvp'), 'No meta, por faixa do ranking'), el('ul', { className: 'por-faixa' }, ...lista.recortes.map((r) => { const x = r.pokemon[nome]; return el('li', {}, emblemaFaixa(r, 32), el('b', { textContent: r.nome }), ...(x ? [el('span', { textContent: `em ${pct(x.uso)} dos times` }), el('span', { textContent: x.vitorias == null ? 'vitórias: sem dado' : `vence ${pct(x.vitorias)}${x.pouco ? ' *' : ''}` }), el('strong', { className: classe(x.tier), textContent: x.tier })] : [el('span', { className: 'suave', textContent: 'não apareceu' })])); }))] : []),
        el('h3', {}, ic('status'), 'Status base'), el('ul', { className: 'barras' }, ...STATUS.map(([k, n]) => barra(n, forma.base?.[k] ?? 0, 200))),
        ...(Object.keys(faixas).length ? [el('h3', {}, ic('mapa'), hunt ? 'Nota de Hunt por região' : 'Força por região'), el('ul', { className: 'barras' }, ...lista.regioes.filter((r) => faixas[r.nome] != null).map((r) => barra(`Até ${r.nome}`, hunt ? faixas[r.nome] : faixas[r.nome] - 30, hunt ? 100 : 40, virgula(faixas[r.nome]))))] : [])));
    if (!d.open) d.showModal();
    d.scrollTop = 0;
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
    $('f-regiao').replaceChildren(...porNivel().map(([r, de]) => area(r, de, r === 'Outland' ? 'Marcar ou desmarcar a Outland, lugar de farm a partir do nível 150' : `Marcar ou desmarcar ${r}`)));
    const faixaRank = (id, titulo, sub, figura) => el('button', { type: 'button', className: 'recorte', dados: { recorte: id } }, figura, el('span', {}, el('b', { textContent: titulo }), el('small', { textContent: sub })));
    $('f-recorte').replaceChildren(...(lista.recortes ?? []).map((r) => faixaRank(r.id, r.nome, r.sub ?? '', emblemaFaixa(r, 46))));
    $('f-tipo').replaceChildren(...Object.keys(CORES).map((t) => { const b = botao('tipo', t, t, null, icTipo(t)); b.style.setProperty('--c1', CORES[t]); b.classList.add('tipo'); return b; }));
    $('f-classe').replaceChildren(...CLASSES.map(([n, nome, simbolo, dica]) => { const b = botao('classe', String(n), nome, null, el('i', { className: 'simbolo', textContent: simbolo })); b.title = `${nome}: ${dica} no PvP`; return b; }));
    const m = lista.medidoOuEstimado ?? {};
    $('tier-nota').replaceChildren(...[lista.comoFoiCalculada, lista.comoFoiCalculadaPvp ?? 'A Passiva de PvP aparece na ficha de cada pokémon, mas a força ainda não separa o peso dela.', lista.comoFoiCalculadaHunt, 'Medido: a porcentagem de vitórias no Diamante e o número de lutas. Estimado: a força, a força por região e as megas.', lista.observacao?.replace(/"provado"[^.]*\./, 'Com prova: 20 ou mais lutas reais analisadas.'), m.megas?.replace(/^Estimado: /, 'Megas: '), `Fonte: ${lista.fonte}.`].filter(Boolean).map((t) => el('p', { textContent: t })));
    desenharLista(false);
  }

  addEventListener('ficha', async (ev) => { mudarAba('tier'); if (!lista) await preparar(); if (lista && aba === 'tier') abrirFicha(ev.detail); });
  $('abrir-guia').onclick = () => guiaPassivas(lista, CORES);
  let posseAntes = '';
  desenhos.push((e) => { const agora = JSON.stringify(e.posse ?? {}); if (aba === 'tier' && agora !== posseAntes) { posseAntes = agora; desenharLista(false); } });
  addEventListener('aba', () => { if (aba === 'tier') preparar(); else { escolherPar(null); for (const d of [$('ficha'), $('comparar')]) if (d.open) d.close(); } });
  addEventListener('figuras', () => { if (aba === 'tier') desenharLista(false); });
  $('filtros').onclick = (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    for (const g of GRUPOS) { const v = b.dataset[g]; if (v !== undefined) f[g] = f[g].includes(v) ? f[g].filter((x) => x !== v) : [...f[g], v]; }
    if (!f.uso.length) zerar('uso'); // sem PvP nem Hunt nao ha nota: volta para o PvP
    const limpar = b.id === 'limpar-tudo' ? [...GRUPOS, 'regiao'] : [b.dataset.limpar];
    for (const g of limpar) if (g === 'regiao') { f.regioes = []; f.noMapa = ''; } else if (g) zerar(g);
    if (b.id === 'limpar-tudo') f.busca = $('f-busca').value = '';
    const r = b.dataset.regiao;
    if (r) {
      const tinha = f.regioes.includes(r), ordem = porNivel().map(([x]) => x);
      f.regioes = ordem.filter((x) => (x === r ? !tinha : f.regioes.includes(x)));
      if (!tinha) f.noMapa = r; else if (f.noMapa === r) f.noMapa = f.regioes.at(-1) ?? '';
    }
    if (b.id === 'ver-mapa') f.mapa = !f.mapa;
    if (b.dataset.verMapa) f.noMapa = b.dataset.verMapa;
    for (const t in abertos) delete abertos[t];
    desenharLista();
  };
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
