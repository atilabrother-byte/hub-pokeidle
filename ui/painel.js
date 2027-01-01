let estado = { contas: [], painel: false }, aba = 'inicio', cores = new Map();

// A conta de maior nivel e a principal: cartao grande e vermelho. As outras seguem a ordem do jogo.
function ordenar(contas) {
  const principal = contas.reduce((a, c) => ((c.nivel ?? 0) > (a?.nivel ?? 0) ? c : a), null) ?? contas[0];
  const lista = [principal, ...contas.filter((c) => c !== principal)].filter(Boolean);
  if (lista.every((c) => c.nivel) || !cores.size) cores = new Map(lista.map((c, i) => [nomeDe(c), i]));
  return lista;
}
const cor = (nick) => `cor${Math.min(3, cores.get(nick) ?? 3)}`;

function medidor(c) {
  const parte = c.nivel ? Math.min(1, c.nivel / (c.meta?.meta ?? c.nivel)) : 0, volta = 2 * Math.PI * 53;
  const nivel = c.nivel ? inteiro(c.nivel) : '?';
  return svg('svg', { class: 'medidor', viewBox: '0 0 112 112', role: 'img', 'aria-label': `Nível ${nivel}` },
    svg('circle', { class: 'trilho', cx: 56, cy: 56, r: 53 }),
    svg('circle', { class: 'anel', cx: 56, cy: 56, r: 53, 'stroke-dasharray': volta, 'stroke-dashoffset': volta * (1 - parte) }),
    svg('path', { d: 'M56 12a44 44 0 0 1 44 44H12A44 44 0 0 1 56 12z', fill: '#ee3b30' }), svg('path', { d: 'M12 56h88a44 44 0 0 1-88 0z', fill: '#f0f0f2' }),
    svg('path', { d: 'M12 51h88v10H12z', fill: '#0b0b0d' }), svg('circle', { cx: 56, cy: 56, r: 31, fill: '#0b0b0d' }), svg('circle', { cx: 56, cy: 56, r: 26, fill: '#f0f0f2' }),
    svg('text', { x: 56, y: 57, class: nivel.length > 5 ? 'n5' : nivel.length > 3 ? 'n4' : '' }, nivel));
}

// O treinador com a roupa que esta usando no jogo. Sem ele, fica a Pokebola.
function retrato(c) {
  const q = c.boneco?.[0];
  return el('div', { className: 'retrato', title: `Treinador ${nomeDe(c)}` }, q ? el('img', { src: q, alt: '', draggable: false, dados: { boneco: nomeDe(c) } }) : ic('bola', 44));
}
let passo = 0;
setInterval(() => {
  if (!document.body.classList.contains('vivo') || aba !== 'inicio') return;
  passo++;
  for (const n of document.querySelectorAll('[data-boneco]')) { const q = estado.contas.find((c) => nomeDe(c) === n.dataset.boneco)?.boneco; if (q?.length > 1) n.src = q[passo % q.length]; }
}, 220);

function bonusDe(c) {
  const partes = [];
  if (c.vip) partes.push(c.vipAte ? `VIP por ${tempo(c.vipAte - Date.now())}` : 'VIP ativo');
  for (const b of c.bonus ?? []) if (b.nome && b.ate > Date.now()) partes.push(`${b.nome} por ${tempo(b.ate - Date.now())}`);
  for (const [nome, l] of Object.entries(c.lives ?? {})) if (l?.ate > Date.now()) partes.push(`${nome} por ${tempo(l.ate - Date.now())}`);
  return partes;
}

const falta = (m) => (m.tempo ? `cerca de ${tempo(m.tempo)}` : 'medindo');
const numero = (nome, valor, icone, classe = '') => el('div', {}, el('dt', {}, typeof icone === 'string' ? ic(icone, 24) : icone, nome), el('dd', { textContent: valor, className: classe }));
const botaoMeta = (c) => el('button', { type: 'button', className: 'meta', dados: { meta: c.nick }, title: 'Clique para escolher outro nível' }, ac('lapis', 15), c.meta ? `Até o nível ${inteiro(c.meta.meta)}` : 'Escolher meta de nível');

// As contas rodam juntas na mesma pagina: a memoria do jogo e medida, a parte de cada uma e estimada.
function pesoDe(c) {
  const total = estado.contas.reduce((t, x) => t + (x.jogando ? x.tamanho ?? 0 : 0), 0);
  return estado.memoria?.jogo && total && c.tamanho ? Math.round(estado.memoria.jogo / 2 ** 20 * c.tamanho / total / 10) * 10 : null;
}
function cartao(c, i) {
  const grande = i === 0;
  const n = el('article', { className: `cartao conta cor${Math.min(i, 3)}${grande ? ' principal' : ''}${bem(c) ? '' : ' parada'}`, dados: { chave: nomeDe(c) } });
  n.style.setProperty('--i', i);
  if (grande) n.style.setProperty('--n', Math.max(1, estado.contas.length - 1));
  if (!bem(c)) n.append(el('p', { className: 'motivo', textContent: `Parada: ${(c.situacao || 'fora do jogo').toLowerCase()}` }));
  n.append(el('div', { className: 'cabeca' }, retrato(c), el('div', {}, el('h2', { textContent: nomeDe(c) }), c.jogando ? el('p', { className: 'suave onde' }, ic('mapa', 16), c.hunt || c.situacao) : ''), medidor(c)));
  if (!c.jogando) return n;
  const pocao = c.estoque?.find((e) => e.id === 'pocao');
  const caminho = /^\/?[\w./-]+$/.test(c.pvp?.emblema ?? '') ? `/${c.pvp.emblema.replace(/^\//, '')}` : '';
  const nums = [numero('Ranqueada', c.pvp?.liga ? `${c.pvp.liga}${c.pvp.pr ? ` · ${inteiro(Number(c.pvp.pr))}` : ''}` : 'sem liga', caminho || 'pvp', 'texto'), numero('Guilda', c.guilda?.nome || 'sem guilda', c.guilda?.brasao || 'guilda', 'texto'), numero('Gemas', c.gemas == null ? '?' : curto(c.gemas), 'gemas', 'gema'), numero('Diamantes', c.diamantes == null ? '?' : curto(c.diamantes), 'diamantes', 'diamante'),
    numero('XP por hora', medida(c.xpHora), 'treinador'), numero('Coins', c.coins == null ? '?' : curto(c.coins), 'coins', 'ouro'), numero('Coins por hora', medida(c.coinsHora), 'porhora')];
  if (pocao) nums.push(pocao.dura ? numero('Poções duram', tempo(pocao.dura), 'pocao') : numero('Poções', pocao.n, 'pocao'));
  const s = estado.seguidas?.[c.nick], quedas = (estado.paradas ?? []).filter((p) => p.nick === c.nick).length;
  if (s) { const t = numero('Sem parar há', s.ate - s.de < 6e4 ? 'agora' : tempo(s.ate - s.de), ac('relogio', 20), quedas ? 'quedas' : ''); t.title = quedas ? `Parou ${quedas} ${quedas === 1 ? 'vez' : 'vezes'} nas últimas 24 horas. Veja no Histórico.` : 'Nenhuma parada nas últimas 24 horas.'; nums.push(t); }
  const peso = pesoDe(c);
  if (peso) { const t = numero('Peso no PC', `${peso.toLocaleString('pt-BR')} MB`, ac('memoria', 20), 'peso'); t.title = 'Memória que o jogo usa neste computador, dividida pelo tamanho de cada conta na página. É uma estimativa.'; nums.push(t); }
  n.append(el('dl', { className: 'numeros' }, ...nums));
  const barra = el('i');
  barra.style.setProperty('--p', c.meta ? Math.min(1, c.nivel / c.meta.meta) : 1);
  n.append(el('div', { className: 'objetivo' }, el('div', {}, botaoMeta(c), el('b', { textContent: c.meta ? falta(c.meta) : '' })), el('div', { className: 'trilho' }, barra)));
  if (grande && c.alvo) n.append(el('p', { className: 'suave com-ic' }, ic('boost', 22), `Fim do Boost, no nível ${inteiro(c.alvo.meta)}: ${falta(c.alvo)}`));
  const time = (c.time ?? []).filter((p) => grande || p.campo);
  if (time.length) n.append(el('div', { className: 'time' }, ...time.map((p) => el('span', { className: p.campo ? 'campo' : '', title: p.campo ? 'Em campo' : '' }, figuras.icone(p.nome, 32), `${p.nome} ${p.nivel == null ? '' : inteiro(p.nivel)}`))));
  if (grande) n.append(grafico(el('span', { className: 'suave' }, ic('xp', 18), 'XP por hora, últimas 24 horas'), c.nick, estado.horas ?? [], 'x', 1));
  const bonus = bonusDe(c);
  if (bonus.length) n.append(el('p', { className: 'rodape' }, ...bonus.map((b) => el('span', {}, ic(/^VIP/.test(b) ? 'vip' : /boss/i.test(b) ? 'boss' : /^(Twitch|Kick)/.test(b) ? 'lives' : 'boost', 18), b))));
  return n;
}

const conta = (nick) => el('span', { className: `quem ${cor(nick)}` }, el('i'), nick);
const dia = (t) => new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
const hora = (t) => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

// Um grafico por conta, cada um na sua escala: com o Boost, a principal esmagaria as outras.
function grafico(titulo, nick, horas, campo, dias) {
  const passo = dias === 1 ? 36e5 : 6 * 36e5, n = dias === 1 ? 24 : 28, fim = Math.floor(Date.now() / passo) * passo + passo;
  const barras = Array.from({ length: n }, (_, i) => ({ t: fim - (n - i) * passo, v: 0, ms: 0 }));
  for (const h of horas) if (h.n === nick) { const b = barras[Math.floor((h.t - barras[0].t) / passo)]; if (b) { b.v += h[campo]; b.ms += h.ms; } }
  for (const b of barras) b.porHora = b.ms >= 6e5 ? b.v * 36e5 / b.ms : 0;
  const topo = Math.max(1, ...barras.map((b) => b.porHora)), W = 400, A = 90, larg = W / n;
  return el('figure', { className: cor(nick), dados: { chave: nick } }, el('figcaption', {}, titulo, el('span', { className: 'suave', textContent: topo > 1 ? `melhor: ${curto(Math.round(topo))} por hora` : 'medindo' })),
    svg('svg', { viewBox: `0 0 ${W} ${A}`, preserveAspectRatio: 'none', role: 'img', 'aria-label': `${campo === 'x' ? 'XP' : 'Coins'} por hora de ${nick}` }, svg('path', { d: `M0 ${A - 0.5}H${W}`, class: 'base' }),
      ...barras.map((b, i) => svg('g', {}, svg('title', {}, `${dia(b.t)}, ${hora(b.t)}: ${b.porHora ? `${curto(Math.round(b.porHora))} por hora` : 'sem medida'}`), svg('rect', { x: i * larg, y: 0, width: larg, height: A, class: 'alvo' }), svg('rect', { x: i * larg + 1, y: A - Math.max(b.porHora ? 2 : 0, (A - 4) * b.porHora / topo), width: larg - 2, height: Math.max(b.porHora ? 2 : 0, (A - 4) * b.porHora / topo) })))),
    el('div', { className: 'eixo' }, el('span', { textContent: dias === 1 ? hora(barras[0].t) : dia(barras[0].t) }), el('span', { textContent: 'agora' })));
}

// Emblemas de liga do proprio jogo.
const idLiga = (liga) => String(liga ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace('grao mestre', 'graomestre').trim().split(' ')[0];
const emblema = (liga, px = 64) => { const n = ic(`/img/ranks/${idLiga(liga)}.webp`, px); n.classList.add('emblema'); return n; };
function ligas(lista) {
  if (!lista?.length) return [el('p', { className: 'suave', textContent: 'Aparece aqui quando uma conta tiver liga. O ranqueado abre no nível 150.' })];
  const linhas = lista.map((p) => el('div', { className: 'liga', dados: { chave: p.nick } }, emblema(p.liga), el('div', {}, el('b', { textContent: p.liga }),
    el('p', { className: 'suave', textContent: `${p.nick}: ${inteiro(p.pr)} pontos${p.mudou ? `, ${sinal(p.mudou)} em 24 h` : ''}` }),
    ...(p.relogio ? [el('p', { className: p.urgente ? 'alerta' : 'suave', textContent: `Perde pontos em ${p.relogio}${p.urgente ? '. Jogue uma ranqueada.' : ''}` })] : []),
    ...(p.naReta ? [el('p', { className: p.jogou ? 'suave' : 'alerta', textContent: p.jogou ? 'Ranqueada para o prêmio: já jogou.' : 'Falta uma ranqueada para o prêmio da semana.' })] : []))));
  return [...linhas, el('p', { className: 'nota', textContent: `A semana fecha em ${tempo(lista[0].fim - Date.now())}, no sábado às 23h59 de Brasília.` })];
}

// Trilha das ligas da conta com mais pontos. Os degraus tem a mesma largura; dentro de cada um, o avanco e proporcional.
function trilha(p, degraus, conta) {
  const n = degraus.length, base = idLiga(p.liga);
  const naLiga = degraus.findIndex((d) => d.id === base), i = naLiga > 4 ? naLiga : degraus.slice(0, 5).findLastIndex((d) => p.pr >= d.pr);
  const prox = degraus[i + 1], dentro = prox ? Math.max(0, Math.min(0.96, (p.pr - degraus[i].pr) / Math.max(1, prox.pr - degraus[i].pr))) : 0;
  const ch = degraus[n - 1], falta = ch.pr - p.pr, lugar = (i + dentro) / (n - 1);
  const barra = el('div', { className: 'trilha-barra' }, el('i')); barra.style.setProperty('--p', lugar);
  const eu = el('span', { className: 'trilha-eu' }, conta?.boneco?.length ? el('img', { src: conta.boneco[0], alt: '', draggable: false }) : ic('treinador', 44), el('b', { textContent: inteiro(p.pr) })); eu.style.setProperty('--p', lugar);
  const passos = degraus.map((d, k) => { const s = el('li', { className: k < i ? 'passou' : k === i ? 'aqui' : '' }, ic(`/img/ranks/${d.id}.webp`, k === n - 1 ? 62 : 46), el('b', { textContent: d.nome }), el('small', { textContent: `${d.pr === 0 ? '0' : inteiro(d.pr)}${k > 4 && !d.atual ? ' ?' : ''}` })); return s; });
  const quando = ch.atual ? `O corte de ${inteiro(ch.pr)} foi lido na Tabela do jogo em ${dia(ch.em)}, às ${hora(ch.em)}.` : `O corte de ${inteiro(ch.pr)} é só uma referência ${ch.em ? 'da última semana lida' : 'de 01/01/2027'}. Abra a Tabela do PvP no jogo, na primeira página, e o Deck lê o certo.`;
  return [el('p', { className: 'trilha-frase' }, el('b', { textContent: p.nick }), base === 'challenger' ? ' já é Challenger.' : falta > 0 ? ` está em ${p.liga}. Faltam cerca de ${inteiro(falta)} pontos para o Challenger.` : ` está em ${p.liga} e já tem pontos perto do corte do Challenger.`),
    el('div', { className: 'trilha' }, eu, barra, el('ol', {}, ...passos)), el('p', { className: 'suave', textContent: `${quando} São 100 vagas, e a tabela zera todo sábado às 23h59.` })];
}

const dataHora = (t) => { const d = new Date(t), hoje = d.toDateString() === new Date().toDateString(); return `${hoje ? 'hoje' : d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}, ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`; };
const ICONE_HORA = [[/raid/i, 'boss'], [/showdown/i, 'torneio'], [/amador|campeonato|mundial|torneio/i, 'campeonato'], [/tipo|sazonal/i, 'evento'], [/ranque|semana|pvp/i, 'pvp'], [/catch|captur/i, 'bola'], [/passe/i, 'passe']];
const diaDe = (t) => String(t ?? '').split('-').reverse().join('/');
// Novidades do jogo: o arquivo dados/novidades.json do repositorio. O selo diz quando a mudanca mexe com a tier list.
function novidades(n) {
  const itens = n?.itens ?? [];
  return [...itens.map((x) => el('article', { className: 'novidade' }, el('h3', {}, ic(x.tier ? 'tier' : 'evento', 22), x.titulo), el('p', {}, x.texto), el('p', { className: 'suave' }, diaDe(x.data), ...(x.tier ? [el('b', { className: 'selo-tier', textContent: 'muda a tier list' })] : [])))),
    el('p', { className: 'suave com-ic' }, ic('tier', 18), `Jogo conferido em ${diaDe(n?.conferido)}. Tier list de ${diaDe(n?.tier)}.`)];
}
const horario = (x) => el('li', {}, el('span', {}, ic(ICONE_HORA.find(([r]) => r.test(x.nome))?.[1] ?? 'agenda'), x.nome), el('span', { className: x.quando - Date.now() < 36e5 ? 'alerta' : '', textContent: x.quando - Date.now() < 864e5 ? `em ${tempo(x.quando - Date.now())}` : dataHora(x.quando) }));

// O jogo mostra se o Passe esta por resgatar e se o voto abriu. O resto ele marca.
const TAREFAS = [['passe', 'Resgatar o Passe'], ['voto', 'Votar no jogo'], ['prey', 'Giro grátis da Prey'], ['live', 'Bônus de live ligado']];
function tarefas(contas, marcas) {
  const vale = contas.filter((c) => c.jogando && c.nick);
  if (!vale.length) return [el('p', { className: 'suave', textContent: 'Aparece quando as contas estiverem jogando.' })];
  const texto = (t, classe) => el('span', { className: classe, textContent: t });
  const celula = (c, id) => {
    if (id === 'passe') return c.pendente?.passe ? texto('falta', 'alerta') : texto('em dia', 'feito');
    if (id === 'live') return Object.values(c.lives ?? {}).some((l) => l?.ate > Date.now()) ? texto('ligado', 'feito') : Object.values(c.lives ?? {}).some((l) => l?.situacao === 'aovivo') ? texto('tem live agora', 'alerta') : texto('sem live', 'suave');
    if (id === 'voto' && c.pendente?.voto) return texto('já pode votar', 'alerta');
    return el('input', { type: 'checkbox', className: 'marca-dia', checked: !!marcas?.[`${c.nick} ${id}`], ariaLabel: `${id === 'voto' ? 'Votei' : 'Girei a Prey'} na ${c.nick}`, dados: { nick: c.nick, item: id } });
  };
  return [tabela(['', ...vale.map((c) => c.nick)], TAREFAS.map(([id, nome]) => [el('span', { className: 'com-ic' }, ic({ passe: 'passe', voto: 'voto', prey: 'prey', live: 'lives' }[id]), nome), ...vale.map((c) => celula(c, id))])), el('p', { className: 'nota', textContent: 'As caixinhas zeram à meia-noite de Brasília.' })];
}
const tabela = (titulos, linhas) => el('table', { className: 'tabela' }, el('thead', {}, el('tr', {}, ...titulos.map((t) => el('th', { textContent: t })))), el('tbody', {}, ...linhas.map((l) => el('tr', {}, ...l.map((v) => el('td', {}, v))))));

// Sugestoes tiradas so do que esta na tela do jogo.
const ESSENCIAIS = ['pocao', 'revive', 'voltarHunt', 'melhorHunt'];
const pesada = (m) => m && (m.livre / m.total < 0.1 || m.usa / m.total > 0.5);
function dicas({ contas, memoria, lives }) {
  const lista = [], dica = (nick, texto) => lista.push(el('li', {}, ic(/estoque/.test(texto) ? 'pocao' : /Passe/.test(texto) ? 'passe' : /live|pontos/.test(texto) ? 'lives' : /VIP/.test(texto) ? 'vip' : /mem[óo]ria/.test(texto) ? 'config' : /parada/.test(texto) ? 'corda' : 'estrela', 22), el('span', {}, el('b', { textContent: nick }), ` ${texto}`)));
  for (const c of contas) {
    const nick = nomeDe(c);
    if (!bem(c)) { dica(nick, `está parada: ${(c.situacao || 'fora do jogo').toLowerCase()}.`); continue; }
    const desligadas = (c.autos ?? []).filter((a) => ESSENCIAIS.includes(a.id) && !a.ligada && (c.vip || a.id !== 'melhorHunt')).map((a) => a.nome);
    if (desligadas.length) dica(nick, `está sem ${juntar(desligadas)}. Ligue em Automações.`);
    for (const e of (c.estoque ?? []).filter((x) => ['pocao', 'revive'].includes(x.id))) {
      if (e.dura ? e.dura < 3 * 36e5 : /^\d+$/.test(e.n) && Number(e.n) < (e.id === 'pocao' ? 30 : 5)) dica(nick, `está com pouco estoque: ${e.nome} ${e.n}${e.dura ? `, para cerca de ${tempo(e.dura)}` : ''}.`);
    }
    if (c.pendente?.passe) dica(nick, 'tem prêmio do Passe para resgatar.');
    const noAr = Object.entries(c.lives ?? {}).filter(([, l]) => l?.situacao === 'aovivo').map(([nome]) => nome);
    if (noAr.length) dica(nick, `pode ganhar bônus: tem live agora na ${juntar(noAr)}.`);
    if (c.vip && c.vipAte && c.vipAte - Date.now() < 3 * 864e5) dica(nick, 'está com o VIP perto de vencer.');
  }
  for (const [site, l] of Object.entries(lives ?? {})) {
    if (!l.aberta) continue;
    if (l.resgate?.hora) dica(site, `tem ${inteiro(l.pontos)} pontos: dá para ${l.resgate.horas} ${l.resgate.horas === 1 ? 'hora' : 'horas'} de +15% de XP. Resgate na aba Lives.`);
    if (l.bau) dica(site, 'está com o baú de +50 pontos aberto. Pegue na aba Lives.');
    if (l.caiu) dica(site, 'ficou sem live. Escolha outro canal na aba Lives.');
  }
  if (pesada(memoria)) dica('O computador', 'está com pouca memória livre. Ligue o Modo Economia do Multi nas contas de farm.');
  if (!lista.length) lista.push(el('li', { className: 'bem' }, ic('bola', 22), contas.length ? 'Tudo certo. As contas estão jogando com as automações principais ligadas.' : 'Feche o painel e entre nas suas contas. Elas aparecem aqui sozinhas.'));
  return lista;
}

// Um pulo da Pokebola a cada marco de 100 niveis, no maximo 1 por minuto por conta. Com o Boost, todo nivel seria demais.
const pulou = new Map(), ligaDe = new Map();
function animar(e) {
  for (const c of e.contas) {
    if (!c.nivel) continue;
    const p = pulou.get(c.nick);
    if (!p) { pulou.set(c.nick, { nivel: c.nivel, t: 0 }); continue; }
    if (Math.floor(c.nivel / 100) > Math.floor(p.nivel / 100) && Date.now() - p.t > 60_000) { p.t = Date.now(); uma(document.querySelector(`#contas [data-chave="${CSS.escape(c.nick)}"]`), 'subiu'); }
    p.nivel = c.nivel;
  }
  for (const p of e.pvp ?? []) {
    const v = ligaDe.get(p.nick);
    if (v && v.liga !== p.liga && p.pr > v.pr) uma(document.querySelector(`#ligas [data-chave="${CSS.escape(p.nick)}"]`), 'girou');
    ligaDe.set(p.nick, p);
  }
}
function uma(n, classe) { if (!n) return; n.classList.remove(classe); void n.getBoundingClientRect(); n.classList.add(classe); }

const desenhos = [];
function desenhar(e) {
  const abriu = e.painel && !estado.painel;
  estado = e;
  const contas = ordenar(e.contas), jogando = contas.filter(bem);
  $('painel').hidden = !e.painel;
  document.querySelector('.barra nav').hidden = !e.painel;
  $('fichas').hidden = e.painel; $('pontos').hidden = !e.painel; // com o jogo aberto a barra mostra so as contas
  $('abrir').setAttribute('aria-expanded', String(e.painel));
  $('abrir-texto').textContent = e.painel ? 'Voltar ao jogo' : 'Abrir o Deck';
  $('atualizar').hidden = !e.updateReady;
  $('atualizar').title = e.versaoNova ? `Instalar o Deck ${e.versaoNova}. O Deck fecha e abre de novo em segundos.` : 'Instalar a versão nova'; $('versao-barra').textContent = `v${e.versao}`;
  for (const b of document.querySelectorAll('[data-gaveta]')) b.setAttribute('aria-expanded', String(e.gaveta === b.dataset.gaveta));
  $('tem-notas').hidden = !e.notas; $('tem-notas').textContent = e.notas > 1 ? e.notas : '';
  document.body.classList.toggle('vivo', e.painel && !e.escondido && e.animar !== false);
  document.body.classList.toggle('parado', e.animar === false);
  document.documentElement.classList.toggle('noite', contas.some((c) => c.jogando) && contas.every((c) => !c.jogando || c.noite));
  figuras.correr(document.body.classList.contains('vivo'));
  if (e.escondido) return;
  trocar($('pontos'), pontosNaBarra(e));
  trocar($('fichas'), e.online === false ? [el('span', { className: 'ficha' }, luz(false), 'Sem conexão, tentando de novo')]
    : e.contas.map((c) => el('span', { className: 'ficha' }, luz(bem(c)), el('b', { textContent: nomeDe(c) }), c.jogando && c.nivel ? `Nv ${inteiro(c.nivel)}` : c.situacao)));
  const evento = contas.find((c) => c.evento)?.evento, tipo = contas.find((c) => c.tipoDia)?.tipoDia;
  $('evento').hidden = !evento && !tipo;
  const [frase, relogio] = $('evento').children;
  frase.textContent = evento?.texto ?? tipo ?? ''; relogio.textContent = evento?.relogio || evento?.tempo || '';
  $('janela').classList.toggle('cheia-janela', !!e.maximizada);
  if (!e.painel) return;
  $('titulo').textContent = !contas.length ? 'Nenhuma conta aberta' : jogando.length === contas.length ? `${contas.length === 1 ? 'Sua conta está' : `Suas ${contas.length} contas estão`} jogando` : `${jogando.length} de ${contas.length} contas jogando`;
  const soma = (campo) => jogando.some((c) => c[campo] != null) ? jogando.reduce((t, c) => t + (c[campo] ?? 0), 0) : null;
  $('resumo').textContent = contas.length ? `Somando tudo: Coins ${curto(contas.reduce((t, c) => t + (c.coins ?? 0), 0))}${soma('xpHora') == null ? '' : `, XP por hora ${curto(soma('xpHora'))}`}` : '';
  if (!document.querySelector('.meta-campo')) trocar($('contas'), contas.map(cartao)); // nao apaga o que ele esta digitando
  trocar($('ligas'), ligas(e.pvp));
  const topo = [...(e.pvp ?? [])].sort((a, b) => b.pr - a.pr)[0];
  $('caminho').hidden = !topo || !e.escada;
  if (topo && e.escada) trocar($('trilha'), trilha(topo, e.escada, contas.find((c) => c.nick === topo.nick)));
  trocar($('horarios'), (e.agenda ?? []).slice(0, 6).map(horario));
  trocar($('do-dia'), tarefas(contas, e.marcas));
  $('novidades').hidden = !e.novidades;
  if (e.novidades) trocar($('lista-novidades'), novidades(e.novidades));
  trocar($('dicas'), dicas(e));
  $('discord-forma').hidden = e.discord;
  $('discord-desligar').hidden = !e.discord;
  $('discord-texto').textContent = e.discord ? 'Ligado. Quando uma conta parar por mais de 1 minuto, chega uma mensagem no seu Discord.' : 'Receba no celular quando uma conta parar. Só saem o nome da conta e o motivo.';
  $('com-windows').checked = e.comWindows;
  $('janelinha').checked = e.janelinha;
  $('animar').checked = e.animar !== false;
  const giga = (n) => (n / 2 ** 30).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  $('memoria').textContent = e.memoria ? `O Deck usa ${giga(e.memoria.usa)} de ${giga(e.memoria.total)} GB de memória. Livres no computador: ${giga(e.memoria.livre)} GB.${pesada(e.memoria) ? ' Está pesado: ligue o Modo Economia do Multi.' : ''}` : '';
  $('versao').textContent = `Deck Pokeidle ${e.versao}. F5 recarrega o jogo.`;
  for (const f of desenhos) f(e);
  if (abriu) entrada();
  animar(e);
}
const entrada = () => uma($(`tela-${aba}`), 'entra');
const pontosNaBarra = (e) => Object.entries(e.lives ?? {}).filter(([, l]) => l.aberta).map(([site, l]) => el('button', { type: 'button', className: `pontos ${site.toLowerCase()}`, dados: { site }, title: l.canal ? `${site}: ${l.canal}` : 'Abrir a live' }, logoLive(site, 20), el('b', { textContent: l.canal ?? site }), l.pontos == null ? (l.logado === false ? 'entrar' : 'lendo') : inteiro(l.pontos)));

function mudarAba(id) {
  if (id === aba) return;
  aba = id;
  for (const b of document.querySelectorAll('[data-aba]')) { b.setAttribute('aria-selected', String(b.dataset.aba === id)); $(b.getAttribute('aria-controls')).hidden = b.dataset.aba !== id; }
  scrollTo(0, 0);
  dispatchEvent(new CustomEvent('aba', { detail: id }));
  entrada();
}

function editarMeta(b) {
  const nick = b.dataset.meta, c = estado.contas.find((x) => x.nick === nick);
  const i = el('input', { className: 'meta-campo', inputMode: 'numeric', value: c?.meta?.meta ?? '', ariaLabel: `Meta de nível de ${nick}` });
  let feito = false;
  // Vazio volta para a meta automatica.
  const fim = (salvar) => { if (feito) return; feito = true; i.replaceWith(b); if (salvar) hub.meta(nick, Number(i.value.replace(/\D/g, '')) || 0); };
  i.onkeydown = (ev) => { if (ev.key === 'Enter') fim(true); if (ev.key === 'Escape') { ev.stopPropagation(); fim(false); } };
  i.onblur = () => fim(true);
  b.replaceWith(i); i.select();
}

document.querySelector('.barra nav').onclick = (ev) => { const b = ev.target.closest('[data-aba]'); if (b) mudarAba(b.dataset.aba); };
$('contas').onclick = (ev) => { const b = ev.target.closest('[data-meta]'); if (b) editarMeta(b); };
$('do-dia').onchange = (ev) => { const { nick, item } = ev.target.dataset; if (item) hub.marcar(nick, item, ev.target.checked); };
document.querySelector('.barra').addEventListener('click', (ev) => { const b = ev.target.closest('[data-gaveta]'); if (b) hub.gaveta(b.dataset.gaveta, b.getBoundingClientRect().left); });
$('abrir').onclick = () => { hub.painel(!estado.painel); };
addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && estado.painel && !document.querySelector('dialog[open]')) { hub.painel(false); } });
$('com-windows').onchange = (ev) => hub.comWindows(ev.target.checked);
$('animar').onchange = (ev) => hub.animar(ev.target.checked);
$('janelinha').onchange = (ev) => hub.janelinha(ev.target.checked);
$('discord-forma').onsubmit = async (ev) => {
  ev.preventDefault();
  $('discord-erro').textContent = '';
  const r = await hub.discord('ligar', $('discord-link').value);
  if (r.erro) $('discord-erro').textContent = r.erro; else $('discord-link').value = '';
};
$('discord-desligar').onclick = () => hub.discord('desligar');
$('janela').onclick = (ev) => { const b = ev.target.closest('button'); if (b) { hub.janela(b.dataset.janela); } };
$('atualizar').onclick = () => { hub.atualizar(); };
$('porta').addEventListener('animationend', (ev) => { if (ev.target.className === 'baixo') $('porta').remove(); });
