// Aba Historico: resumo da noite, graficos, caderno de hunts, recordes, achados e paradas.
{
  let campo = 'x', dias = 1;
  const nota = (textContent) => el('p', { className: 'nota', textContent });

  function noite(n) {
    if (!n?.contas.length) return [nota('O resumo começa às 22h e fica pronto às 8h, com o Deck aberto.')];
    const nivel = (r) => (r.nivelDe == null ? '?' : r.nivelAte > r.nivelDe ? `${inteiro(r.nivelDe)} para ${inteiro(r.nivelAte)}` : `${inteiro(r.nivelAte)}, não subiu`);
    return [tabela(['Conta', 'Nível', 'Coins', 'Tempo parada'], n.contas.map((r) => [conta(r.nick), nivel(r), r.coins == null ? '?' : sinal(r.coins), r.parada >= 60_000 ? el('span', { className: 'alerta', textContent: tempo(r.parada) }) : 'nenhum'])),
      nota(`${n.correndo ? 'Desde as 22h, ainda contando.' : 'Das 22h às 8h.'} Coins já descontam o que foi gasto.`)];
  }

  const RECORDES = [['xp', 'Melhor hora de XP', (r) => curto(r.v)], ['coins', 'Melhor hora de Coins', (r) => curto(r.v)], ['noite', 'Melhor noite', (r) => `+${inteiro(r.v)} níveis`], ['seguida', 'Mais tempo sem parar', (r) => tempo(r.v)]];
  function recordes(todos, nicks) {
    const blocos = nicks.filter((n) => todos?.[n]).map((n) => el('div', { className: 'recorde', dados: { chave: n } }, conta(n), el('ul', { className: 'lista' }, ...RECORDES.filter(([id]) => todos[n][id]).map(([id, nome, valor]) => el('li', { title: `Em ${dia(todos[n][id].t)}` }, nome, el('b', { textContent: valor(todos[n][id]) }))))));
    return blocos.length ? blocos : [nota('Aparecem depois da primeira hora de jogo.')];
  }

  function hunts(lista, nicks) {
    const linhas = nicks.flatMap((n) => (lista ?? []).filter((h) => h.nick === n).slice(0, 5));
    if (!linhas.length) return [nota('Cada hunt entra aqui depois de 10 minutos. As melhores de cada conta ficam em cima.')];
    return [tabela(['Conta', 'Hunt', 'XP por hora', 'Coins por hora', 'Medido por'], linhas.map((h) => [conta(h.nick), h.hunt, curto(h.xpHora), curto(h.coinsHora), tempo(h.ms)])), nota('O XP já desconta o Boost dos Atrasados, para comparar direito. VIP, lives e eventos ainda pesam na conta.')];
  }

  desenhos.push((e) => {
    if (aba !== 'historico') return;
    const nicks = [...cores.keys()];
    trocar($('noites'), noite(e.noite));
    trocar($('grafico-titulo'), [ic(campo === 'x' ? 'xp' : 'coins', 24), `${campo === 'x' ? 'XP' : 'Coins'} por hora`]);
    for (const b of document.querySelectorAll('#grafico button')) b.setAttribute('aria-pressed', String(b.dataset.campo ? b.dataset.campo === campo : Number(b.dataset.dias) === dias));
    trocar($('graficos'), nicks.map((n) => grafico(conta(n), n, e.horas ?? [], campo, dias)));
    trocar($('lista-recordes'), recordes(e.recordes, nicks));
    trocar($('hunts'), hunts(e.hunts, nicks));
    trocar($('lista-achados'), e.achados?.length ? [...e.achados].reverse().map((a) => el('li', {}, el('span', { className: 'achado' }, conta(a.n), ` ${a.texto}`), el('span', { textContent: `${dia(a.t)}, ${hora(a.t)}` }))) : [el('li', { textContent: 'Nada ainda. Você recebe um aviso quando cair.' })]);
    trocar($('paradas'), e.paradas?.length ? [...e.paradas].reverse().map((p) => el('li', {}, conta(p.nick), el('span', { textContent: p.ate ? `parou às ${hora(p.de)} e voltou às ${hora(p.ate)}` : `parada desde ${hora(p.de)}` }))) : [el('li', { textContent: 'Nenhuma parada.' })]);
  });
  addEventListener('aba', () => { if (aba === 'historico') for (const f of desenhos) f(estado); });
  $('grafico').onclick = (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.campo) campo = b.dataset.campo; else dias = Number(b.dataset.dias);
    for (const f of desenhos) f(estado);
  };
}
