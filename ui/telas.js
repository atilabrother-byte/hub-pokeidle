// Abas Mercado e Lives: reservam o espaco, e o Deck poe a pagina do site em cima dele.
{
  let pagina = null, erro = {};
  const lado = (s) => document.querySelector(`.lado-live[data-site=${s}]`);
  const palcos = () => (aba === 'mercado' && pagina !== 'precos' ? [['Mercado', $('palco-mercado')]] : aba === 'lives' ? ['Twitch', 'Kick'].filter((s) => estado.lives?.[s]?.aberta).map((s) => [s, lado(s).querySelector('.palco')]) : []);
  let antes = '';
  const medir = () => {
    const l = (estado.painel ? palcos() : []).map(([qual, n]) => { const r = n.getBoundingClientRect(); return { qual, area: { x: r.x + 6, y: r.y + 6, width: Math.max(0, r.width - 12), height: Math.max(0, r.height - 12) } }; }), novo = JSON.stringify(l);
    if (novo !== antes) { antes = novo; hub.palco(l); }
  };
  addEventListener('resize', medir);

  function abrirMercado(qual) { const nossa = qual === 'precos'; pagina = qual; if (!nossa) hub.mercado(qual); $('meus-precos').hidden = !nossa; $('palco-mercado').hidden = nossa; $('m-sobre').textContent = nossa ? 'O que o Deck leu no RMT e na Mochila do seu jogo.' : 'Site PokeIdle Lab, feito por fãs, aberto aqui com os preços do momento.'; if (nossa) meusPrecos.mostrar(); medir(); for (const b of document.querySelectorAll('[data-pagina]')) b.setAttribute('aria-pressed', String(b.dataset.pagina === qual)); }
  $('m-paginas').onclick = (ev) => { if (ev.target.dataset.pagina) abrirMercado(ev.target.dataset.pagina); };

  async function fazer(acao, s, canal) { const r = await hub.live(acao, s, canal); erro[s] = r?.erro ?? ''; desenharLives(estado); medir(); }

  const situacao = (l) => (l.logado === false ? 'Falta entrar na sua conta' : l.logado == null ? 'Abrindo a página' : !l.canal ? 'Escolha uma live abaixo' : l.aoVivo ? 'Ao vivo, sem som' : 'Sem vídeo agora');
  const botaoLive = (acao, texto, icone, classe = 'link', dica = texto) => el('button', { type: 'button', className: classe, dados: { acao, chave: acao }, title: dica }, ac(icone, 18), texto);
  function topoLive(s, l) {
    const r = l.resgate, nomeCanal = l.canal && ((l.canais?.lista ?? []).find((c) => c.canal === l.canal)?.nome ?? l.canal);
    const recado = erro[s] || (l.bau ? 'Baú de +50 aberto: clique nele na live' : l.bonusAte > Date.now() ? `Bônus ligado no jogo por ${tempo(l.bonusAte - Date.now())}` : l.pontos == null ? '' : r?.horas ? `Dá para ${r.horas} ${r.horas === 1 ? 'hora' : 'horas'} de +15% de XP` : `Faltam ${inteiro(r?.falta ?? 0)} para 1 hora de +15% de XP`);
    const linha = el('div', { className: 'live-linha' }, logoLive(s, 24), el('b', { className: 'canal', textContent: nomeCanal || s }), el('span', { className: 'com-ic' }, luz(!!(l.aberta && l.aoVivo)), l.aberta ? situacao(l) : 'Fechada'), el('span', { className: 'live-acoes' }, ...(!l.aberta ? [] : [...(l.logado ? [] : [botaoLive('entrar', 'Entrar', 'entrar')]), botaoLive('inicio', 'Trocar live', 'trocar'), botaoLive('recarregar', '', 'recarregar', 'link', 'Recarregar a página'), botaoLive('desligar', '', 'fechar', 'link', `Fechar a ${s}`)])));
    const canais = l.aoVivo ? [] : (l.canais?.lista ?? []).filter((c) => c.pontos && c.aoVivo && c.canal !== l.canal).slice(0, 4);
    return [linha, el('div', { className: 'live-linha' }, ...(l.pontos == null ? [] : [el('b', { className: 'live-pontos', textContent: `${inteiro(l.pontos)} pontos` })]), el('span', { className: r?.hora || l.bau ? 'alerta' : '', textContent: recado }), ...canais.map((c) => el('button', { type: 'button', className: 'link', dados: { canal: c.canal }, title: `Assistir ${c.nome}` }, el('i', { className: 'luz ok' }), c.nome)))];
  }
  function desenharLives(e) {
    if (aba !== 'lives' || !e.lives) return;
    for (const [s, l] of Object.entries(e.lives)) {
      const n = lado(s); if (!n) continue;
      trocar(n.querySelector('.live-topo'), topoLive(s, l));
      trocar(n.querySelector('.palco'), l.aberta ? [el('p', { dados: { chave: 'espera' }, textContent: `Abrindo a ${s}. Se não aparecer em 1 minuto, o site está fora do ar e o Deck continua tentando.` })] : [botaoLive('ligar', l.ultimo ? `Assistir ${l.ultimo}` : `Abrir a ${s}`, 'tocar', 'forte')]);
    }
  }
  $('tela-lives').onclick = (ev) => {
    const b = ev.target.closest('button'), s = b?.closest('[data-site]')?.dataset.site;
    if (s) fazer(b.dataset.canal ? 'ligar' : b.dataset.acao, s, b.dataset.canal);
  };
  // Um clique mostra as duas lives; outro volta ao jogo.
  const abrirLives = () => { for (const [s, l] of Object.entries(estado.lives ?? {})) if (!l.aberta) fazer('ligar', s); };
  $('b-lives').onclick = () => { if (estado.painel && aba === 'lives') { hub.painel(false); return; } irAba('lives'); abrirLives(); };
  naBarra.push((e) => { $('b-lives').setAttribute('aria-pressed', String(!!e.painel && aba === 'lives')); });

  function irAba(qual) { if (!estado.painel) hub.painel(true); mudarAba(qual); desenharLives(estado); medir(); }
  hub.aoIr(irAba);
  desenhos.push((e) => { desenharLives(e); medir(); if (aba === 'mercado' && pagina === 'precos') meusPrecos.atualizar(); });
  addEventListener('aba', () => { $('b-lives').setAttribute('aria-pressed', String(aba === 'lives')); document.body.classList.toggle('sem-rolar', aba === 'mercado' || aba === 'lives'); if (aba === 'mercado' && !pagina) meusPrecos.temDados().then((t) => abrirMercado(t ? 'precos' : 'conversor')); else if (aba === 'mercado') abrirMercado(pagina); desenharLives(estado); medir(); });
}
