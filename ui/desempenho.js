// Inicio: contra quem a conta principal mais perde e mais vence. Clicar num pokemon abre a ficha dele na Tier list.
{
  let nick = '', lido = 0, dados = null, pedindo = false;
  const MINIMO = 20, porcento = (v) => `${v.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}%`;
  const abre = (nome) => () => dispatchEvent(new CustomEvent('ficha', { detail: nome }));
  const linha = (x, valor, texto, cls = '') => {
    const i = el('i'), b = el('button', { type: 'button', className: `d-linha ${cls}`, dados: { chave: x.nome }, title: `Abrir a ficha de ${x.nome}`, onclick: abre(x.nome) }, figuras.icone(x.nome, 44), el('span', { className: 'd-nome' }, el('b', { textContent: x.nome }), el('small', { textContent: `${inteiro(x.lutas)} lutas` })), el('div', { className: 'trilho' }, i), el('strong', { textContent: texto }));
    i.style.setProperty('--p', Math.max(0, Math.min(1, valor / 100)));
    return b;
  };
  const bloco = (cls, icone, titulo, sub, filhos) => el('section', { className: `d-bloco ${cls}` }, el('h3', {}, ic(icone, 22), titulo), el('p', { textContent: sub }), ...filhos);

  const mostrar = () => {
    $('lutas').hidden = !nick || !dados;
    if (!nick || !dados) return;
    const alvo = $('lutas-corpo');
    if (dados.lutas < MINIMO) { alvo.replaceChildren(el('p', { className: 'suave', textContent: `Poucas lutas ainda: ${nick} tem ${inteiro(dados.lutas)}. Com ${MINIMO} ou mais, a lista aparece.` })); return; }
    const certo = (l) => l.filter((x) => x.lutas >= 10), maisDano = [...certo(dados.meus)].sort((a, b) => b.dano - a.dano)[0], maisCai = [...certo(dados.meus)].sort((a, b) => b.cai - a.cai)[0];
    const marca = (x) => [...(x === maisDano ? [el('em', { className: 'bom', textContent: 'mais dano' })] : []), ...(x === maisCai ? [el('em', { className: 'ruim', textContent: 'mais cai' })] : [])];
    const meu = (x) => el('button', { type: 'button', className: 'd-meu', dados: { chave: x.nome }, title: `Abrir a ficha de ${x.nome}`, onclick: abre(x.nome) }, figuras.icone(x.nome, 52), el('span', { className: 'd-nome' }, el('b', {}, x.nome, ...marca(x)), el('small', { textContent: x.lutas < 10 ? 'poucas lutas ainda' : `${porcento(x.dano)} do dano do time · cai em ${porcento(x.cai)} das lutas` }), el('small', { textContent: `${inteiro(x.lutas)} lutas, vence ${porcento(x.vence)}` })));
    const lista = (l, cls) => (certo(l).length ? certo(l).map((x) => linha(x, x.vence, porcento(x.vence), cls)) : [el('p', { className: 'suave', textContent: 'Poucas lutas ainda.' })]);
    alvo.replaceChildren(el('p', { className: 'trilha-frase' }, el('b', { textContent: nick }), ` venceu ${porcento(dados.vence)} de ${inteiro(dados.lutas)} lutas. Clique num pokémon para ver como vencer dele.`),
      el('div', { className: 'd-grade' }, bloco('perde', 'alvo', 'Times que mais vencem você', 'Sua porcentagem de vitórias quando o time rival tem este pokémon.', lista(dados.perde, 'ruim')), bloco('ganha', 'trofeu', 'Times que você mais vence', 'Sua porcentagem de vitórias quando o time rival tem este pokémon.', lista(dados.ganha, 'bom')), bloco('meus', 'bola', 'Seus pokémon nas lutas', 'Quem carrega o time e quem cai mais.', dados.meus.map(meu))),
      el('p', { className: 'suave', textContent: `Conta o time rival inteiro, não o duelo entre dois pokémon. Dados públicos do Tracker do jogo, lidos às ${hora(dados.em)}.` }));
  };
  const ler = async () => { // nomes proprios: funcao dentro de bloco vazaria para as outras telas
    if (!nick || pedindo || Date.now() - lido < 5 * 6e4) return;
    pedindo = true; lido = Date.now();
    const de = nick, antes = dados?.em;
    try { const r = await hub.desempenho(de); if (de === nick) { dados = r; if (r?.em !== antes) mostrar(); } } finally { pedindo = false; }
  };
  desenhos.push((e) => {
    if (!e.painel || aba !== 'inicio') return;
    const novo = [...(e.pvp ?? [])].sort((a, b) => b.pr - a.pr)[0]?.nick ?? '';
    if (novo !== nick) { nick = novo; dados = null; lido = 0; mostrar(); }
    ler();
  });
  addEventListener('figuras', mostrar);
}
