const $ = (id) => document.getElementById(id);
const SVG = 'http://www.w3.org/2000/svg';
let estado = { contas: [], painel: false, meta: 150 };

function el(tag, props = {}, ...filhos) { const n = Object.assign(document.createElement(tag), props); n.append(...filhos); return n; }
function svg(tag, attrs, ...filhos) { const n = document.createElementNS(SVG, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); n.append(...filhos); return n; }

const inteiro = (n) => n.toLocaleString('pt-BR');
const curto = (n) => Math.abs(n) < 10_000 ? inteiro(n) : new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
const ritmo = (n) => n == null ? 'medindo' : curto(n);
function tempo(ms) {
  const min = Math.max(1, Math.round(ms / 60_000)), h = Math.floor(min / 60);
  if (h >= 48) return `${Math.round(h / 24)} dias`;
  return h ? `${h}h${String(min % 60).padStart(2, '0')}` : `${min} min`;
}
const juntar = (lista) => new Intl.ListFormat('pt-BR').format(lista);

function medidor(c) {
  const parte = c.nivel ? Math.min(1, c.nivel / (c.meta?.meta ?? c.nivel)) : 0, volta = 2 * Math.PI * 53;
  const nivel = c.nivel ? inteiro(c.nivel) : '?';
  return svg('svg', { class: 'medidor', viewBox: '0 0 112 112', role: 'img', 'aria-label': `Nível ${nivel}` },
    svg('circle', { class: 'trilho', cx: 56, cy: 56, r: 53 }),
    svg('circle', { class: 'anel', cx: 56, cy: 56, r: 53, 'stroke-dasharray': volta, 'stroke-dashoffset': volta * (1 - parte) }),
    svg('path', { d: 'M56 11a45 45 0 0 1 45 45H11A45 45 0 0 1 56 11z', fill: 'var(--vermelho)' }),
    svg('path', { d: 'M11 56h90a45 45 0 0 1-90 0z', fill: '#f4f4f5' }),
    svg('path', { d: 'M11 51h90v10H11z', fill: '#0b0b0d' }),
    svg('circle', { cx: 56, cy: 56, r: 29, fill: '#0b0b0d' }), svg('circle', { cx: 56, cy: 56, r: 23, fill: '#f4f4f5' }),
    svg('text', { x: 56, y: 57, class: nivel.length > 5 ? 'n5' : nivel.length > 3 ? 'n4' : '' }, nivel));
}

function rodape(c) {
  const partes = [];
  if (c.vip) partes.push(c.vipAte ? `VIP por ${Math.max(1, Math.ceil((c.vipAte - Date.now()) / 864e5))} dias` : 'VIP ativo');
  if (c.autos?.length) partes.push(`${c.autos.filter((a) => a.ligada).length} automações ligadas`);
  for (const [nome, l] of Object.entries(c.lives ?? {})) if (l?.ate > Date.now()) partes.push(`Bônus da ${nome} por ${tempo(l.ate - Date.now())}`);
  return partes.join(' · ');
}

// Clicar em "Até o nível X" troca a meta. Vazio volta para a automatica.
function rotuloMeta(c) {
  const b = el('button', { type: 'button', className: 'meta', textContent: c.meta ? `Até o nível ${inteiro(c.meta.meta)}` : 'Meta de nível', title: 'Clique para escolher outro nível' });
  b.onclick = () => {
    const i = el('input', { className: 'meta-campo', inputMode: 'numeric', value: c.meta?.meta ?? '', ariaLabel: `Meta de nível de ${c.nick}` });
    let feito = false;
    const fim = (salvar) => { if (feito) return; feito = true; i.replaceWith(b); if (salvar) hub.meta(c.nick, Number(i.value.replace(/\D/g, '')) || 0); };
    i.onkeydown = (ev) => { if (ev.key === 'Enter') fim(true); if (ev.key === 'Escape') { ev.stopPropagation(); fim(false); } };
    i.onblur = () => fim(true);
    b.replaceWith(i); i.select();
  };
  return b;
}

const tabela = (titulos, linhas) => el('table', { className: 'tabela' }, el('thead', {}, el('tr', {}, ...titulos.map((t) => el('th', { textContent: t })))), el('tbody', {}, ...linhas.map((l) => el('tr', {}, ...l.map((v) => el('td', {}, v))))));
const sinal = (n) => (n > 0 ? `+${curto(n)}` : curto(n));

function ligas(lista) {
  const fim = lista[0].fim - Date.now();
  const semana = (p) => (!p.naReta ? 'abre 24 h antes do fim' : p.jogou ? 'já jogou' : el('span', { className: 'alerta', textContent: 'falta jogar uma' }));
  const relogio = (p) => (!p.relogio ? 'só a partir de 1.500 PR' : p.urgente ? el('span', { className: 'alerta', textContent: `${p.relogio}, jogue uma` }) : p.relogio);
  return [tabela(['Conta', 'Liga', 'Pontos', 'Em 24 h', 'Perde PR em', 'Ranqueada para o prêmio'], lista.map((p) => [p.nick, p.liga, `${inteiro(p.pr)} PR`, sinal(p.mudou), relogio(p), semana(p)])),
    el('p', { className: 'nota', textContent: `A semana fecha em ${tempo(fim)}, no sábado às 23h59 de Brasília.` })];
}

function resumoNoite(n) {
  if (!n?.contas.length) return [el('p', { className: 'nota', textContent: 'O resumo começa às 22h e fica pronto às 8h, com a hub aberta.' })];
  const nivel = (r) => (r.nivelDe == null ? '?' : r.nivelAte > r.nivelDe ? `${inteiro(r.nivelDe)} para ${inteiro(r.nivelAte)}` : `${inteiro(r.nivelAte)}, não subiu`);
  return [tabela(['Conta', 'Nível', 'Coins', 'Tempo parada'], n.contas.map((r) => [r.nick, nivel(r), r.coins == null ? '?' : sinal(r.coins), r.parada >= 60_000 ? tempo(r.parada) : 'nenhum'])),
    el('p', { className: 'nota', textContent: n.correndo ? 'Desde as 22h, ainda contando. Coins já descontam o que foi gasto.' : 'Das 22h às 8h. Coins já descontam o que foi gasto.' })];
}

function cartao(c) {
  const numero = (nome, valor, classe = '') => el('div', {}, el('dt', { textContent: nome }), el('dd', { textContent: valor, className: classe }));
  const n = el('article', { className: 'conta' + (c.jogando && !c.atencao ? '' : ' parada') },
    el('div', { className: 'cabeca' }, medidor(c), el('div', {}, el('h3', { textContent: c.nick || `Conta ${c.vaga}` }),
      el('p', { className: 'onde', textContent: c.jogando && !c.atencao ? c.hunt || c.situacao : c.situacao || 'Fora do jogo' }))));
  if (!c.jogando) return n;
  const falta = (m) => (m ? (m.tempo ? `cerca de ${tempo(m.tempo)}` : 'medindo') : 'escolher');
  n.append(el('dl', { className: 'numeros' }, el('div', {}, el('dt', {}, rotuloMeta(c)), el('dd', { textContent: falta(c.meta) })), numero('Coins', c.coins == null ? '?' : curto(c.coins), 'ouro'), numero('XP por hora', ritmo(c.xpHora)), numero('Coins por hora', ritmo(c.coinsHora))));
  if (c.alvo) n.append(el('p', { className: 'rodape', textContent: `Fim do Boost, no nível ${inteiro(c.alvo.meta)}: ${falta(c.alvo)}` }));
  const pe = rodape(c);
  if (pe) n.append(el('p', { className: 'rodape', textContent: pe }));
  return n;
}

// Sugestoes tiradas so do que esta na tela do jogo.
const ESSENCIAIS = ['pocao', 'revive', 'voltarHunt', 'melhorHunt'];
function dicas(contas) {
  const lista = [], dica = (nick, texto) => lista.push(el('li', {}, el('span', {}, el('b', { textContent: nick }), ` ${texto}`)));
  for (const c of contas) {
    const nick = c.nick || `Conta ${c.vaga}`;
    if (!c.jogando || c.atencao) { dica(nick, `está parada: ${(c.situacao || 'fora do jogo').toLowerCase()}.`); continue; }
    const desligadas = (c.autos ?? []).filter((a) => ESSENCIAIS.includes(a.id) && !a.ligada && (c.vip || a.id !== 'melhorHunt')).map((a) => a.nome);
    if (desligadas.length) dica(nick, `está sem ${juntar(desligadas)}. Ligue em Automações.`);
    const baixo = (c.estoque ?? []).filter((e) => ['pocao', 'revive'].includes(e.id) && /^\d+$/.test(e.n) && Number(e.n) < (e.id === 'pocao' ? 30 : 5));
    if (baixo.length) dica(nick, `está com pouco estoque: ${juntar(baixo.map((e) => `${e.nome} ${e.n}`))}.`);
    const noAr = Object.entries(c.lives ?? {}).filter(([, l]) => l?.situacao === 'aovivo').map(([nome]) => nome);
    if (noAr.length) dica(nick, `pode ganhar bônus: tem live agora na ${juntar(noAr)}.`);
    if (c.vip && c.vipAte && c.vipAte - Date.now() < 3 * 864e5) dica(nick, 'está com o VIP perto de vencer.');
  }
  if (!lista.length) lista.push(el('li', { className: 'bem', textContent: contas.length ? 'Tudo certo. As contas estão jogando com as automações principais ligadas.' : 'Feche o painel e entre nas suas contas. Elas aparecem aqui sozinhas.' }));
  return lista;
}

function desenhar(e) {
  estado = e;
  const contas = e.contas, jogando = contas.filter((c) => c.jogando && !c.atencao);
  $('painel').hidden = !e.painel;
  $('abrir').setAttribute('aria-expanded', String(e.painel));
  $('abrir-texto').textContent = e.painel ? 'Voltar ao jogo' : 'Painel';
  $('atualizar').hidden = !e.updateReady;
  $('fichas').replaceChildren(...(e.online === false ? [el('span', { className: 'ficha' }, el('i', { className: 'luz para' }), 'Sem conexão, tentando de novo')]
    : contas.map((c) => el('span', { className: 'ficha' }, el('i', { className: 'luz ' + (c.jogando && !c.atencao ? 'ok' : 'para') }), el('b', { textContent: c.nick || `Conta ${c.vaga}` }), c.jogando && c.nivel ? `Nv ${inteiro(c.nivel)}` : c.situacao))));
  const evento = contas.find((c) => c.evento)?.evento;
  $('evento').textContent = evento ? `${evento.texto.replace(/^[^\p{L}\d+]+/u, '')} · ${evento.tempo}` : '';
  if (!e.painel) return;
  $('titulo').textContent = !contas.length ? 'Nenhuma conta aberta' : jogando.length === contas.length ? `${contas.length === 1 ? 'Sua conta está' : `Suas ${contas.length} contas estão`} jogando` : `${jogando.length} de ${contas.length} contas jogando`;
  const soma = (campo) => jogando.some((c) => c[campo] != null) ? jogando.reduce((t, c) => t + (c[campo] ?? 0), 0) : null;
  $('resumo').textContent = contas.length ? `Somando tudo: Coins ${curto(contas.reduce((t, c) => t + (c.coins ?? 0), 0))}${soma('xpHora') == null ? '' : `, XP por hora ${curto(soma('xpHora'))}`}` : '';
  if (!document.querySelector('.meta-campo')) $('contas').replaceChildren(...contas.map(cartao)); // nao apaga o que ele esta digitando
  $('pvp').hidden = !e.pvp?.length;
  if (e.pvp?.length) $('ligas').replaceChildren(...ligas(e.pvp));
  $('noites').replaceChildren(...resumoNoite(e.noite));
  $('discord-forma').hidden = e.discord;
  $('discord-desligar').hidden = !e.discord;
  $('discord-texto').textContent = e.discord ? 'Ligado. Quando uma conta parar por mais de 1 minuto, chega uma mensagem no seu Discord.' : 'Receba no celular quando uma conta parar. Só saem o nome da conta e o motivo.';
  $('dicas').replaceChildren(...dicas(contas));
  $('com-windows').checked = e.comWindows;
  const hora = (t) => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  $('paradas').replaceChildren(...(e.paradas ?? []).slice(-6).reverse().map((p) => el('li', { textContent: p.ate ? `${p.nick} parou às ${hora(p.de)} e voltou às ${hora(p.ate)}.` : `${p.nick} está parada desde ${hora(p.de)}.` })));
  $('versao').textContent = `Hub Pokeidle ${e.versao}. F5 recarrega o jogo.`;
}

$('abrir').onclick = () => hub.painel(!estado.painel);
addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && estado.painel) hub.painel(false); });
$('com-windows').onchange = (ev) => hub.comWindows(ev.target.checked);
$('discord-forma').onsubmit = async (ev) => {
  ev.preventDefault();
  $('discord-erro').textContent = '';
  const r = await hub.discord('ligar', $('discord-link').value);
  if (r.erro) $('discord-erro').textContent = r.erro; else $('discord-link').value = '';
};
$('discord-desligar').onclick = () => hub.discord('desligar');
$('atualizar').onclick = () => hub.atualizar();
hub.aoMudar(desenhar);
