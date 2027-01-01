// Abas Mercado e Lives: reservam o espaco, e o Deck poe a pagina do site em cima dele.
{
  let pagina = null, site = 'Twitch', erro = {};
  const palco = () => (aba === 'mercado' && pagina !== 'precos' ? [$('palco-mercado'), 'Mercado'] : aba === 'lives' && estado.lives?.[site]?.aberta ? [$('palco-lives'), site] : null);
  let antes = '';
  function medir() {
    const p = estado.painel && palco(), r = p && p[0].getBoundingClientRect();
    const area = r && { x: r.x + 6, y: r.y + 6, width: Math.max(0, r.width - 12), height: Math.max(0, r.height - 12) }, novo = JSON.stringify([p?.[1], area]);
    if (novo !== antes) { antes = novo; hub.palco(p ? p[1] : '', area || null); }
  }
  addEventListener('resize', medir);

  function abrirMercado(qual) { const nossa = qual === 'precos'; pagina = qual; if (!nossa) hub.mercado(qual); $('meus-precos').hidden = !nossa; $('palco-mercado').hidden = nossa; $('m-sobre').textContent = nossa ? 'O que o Deck leu no RMT e na Mochila do seu jogo.' : 'Site PokeIdle Lab, feito por fãs, aberto aqui com os preços do momento.'; if (nossa) meusPrecos.mostrar(); medir(); for (const b of document.querySelectorAll('[data-pagina]')) b.setAttribute('aria-pressed', String(b.dataset.pagina === qual)); }
  $('m-paginas').onclick = (ev) => { if (ev.target.dataset.pagina) abrirMercado(ev.target.dataset.pagina); };

  async function fazer(acao, s, canal) { const r = await hub.live(acao, s, canal); erro[s] = r?.erro ?? ''; if (acao !== 'desligar') site = s; desenharLives(estado); medir(); }

  function situacao(s, l) {
    if (!l.aberta) return 'Fechada';
    if (l.logado === false) return 'Falta entrar na sua conta. Use a tela ao lado.';
    if (l.logado == null) return 'Abrindo a página';
    return !l.canal ? 'Escolha uma live na tela ao lado' : l.aoVivo ? 'Ao vivo, sem som' : 'Sem vídeo agora';
  }
  function cartaoLive(s, l) {
    const r = l.resgate, n = el('section', { className: `cartao live ${s.toLowerCase()}${s === site ? ' vendo' : ''}`, dados: { chave: s, site: s } });
    n.append(el('h2', {}, logoLive(s, 24), s, ...(l.canal ? [el('span', { className: 'canal', textContent: (l.canais?.lista ?? []).find((c) => c.canal === l.canal)?.nome ?? l.canal })] : [])), el('p', { className: `com-ic ${l.aberta && l.aoVivo ? 'feito' : 'suave'}` }, luz(!!(l.aberta && l.aoVivo)), situacao(s, l)));
    if (l.aberta) {
      const i = el('i'); i.style.setProperty('--p', l.pontos == null ? 0 : Math.min(1, l.pontos / l.precos.xp));
      n.append(el('p', { className: 'saldo' }, el('b', { textContent: l.pontos == null ? '?' : inteiro(l.pontos) }), 'pontos'), el('div', { className: 'trilho' }, i),
        el('p', { className: `com-ic ${r?.hora || l.bau ? 'alerta' : 'suave'}` }, ic(l.bau ? 'boss' : 'xp', 18), l.bau ? 'Baú de +50 aberto. Clique nele na live.' : l.pontos == null ? 'Os pontos aparecem quando você entrar na conta.' : r.horas ? `Dá para ${r.horas} ${r.horas === 1 ? 'hora' : 'horas'} de +15% de XP.` : `Faltam ${inteiro(r.falta)} para 1 hora de +15% de XP.`));
    }
    if (l.bonusAte > Date.now()) n.append(el('p', { className: 'com-ic feito' }, ic('estrela', 18), `Bônus ligado no jogo por ${tempo(l.bonusAte - Date.now())}.`));
    const canais = (l.canais?.lista ?? []).filter((c) => c.pontos && c.aoVivo && c.canal !== l.canal).slice(0, 6);
    if (canais.length) n.append(el('h3', {}, 'Ao vivo com pontos: clique para ver'), el('div', { className: 'acoes canais' }, ...canais.map((c) => el('button', { type: 'button', className: 'link', dados: { canal: c.canal }, title: `Assistir ${c.nome}` }, el('i', { className: 'luz ok' }), c.nome))));
    const botao = (acao, texto, icone, classe = 'link') => el('button', { type: 'button', className: classe, dados: { acao } }, ac(icone, 18), texto);
    const so = (acao, curtoNome, nome, icone, on) => el('button', { type: 'button', className: on ? 'forte' : 'link', dados: { acao }, title: nome, ariaLabel: nome }, ac(icone, 18), curtoNome);
    const forma = el('div', { className: `acoes${l.aberta ? ' quatro' : ''}` }, ...(l.aberta ? [so('ver', s === site ? 'Na tela' : 'Mostrar', s === site ? `A ${s} está na tela` : `Mostrar a ${s} na tela`, 'tela', s === site), so('inicio', 'Trocar live', 'Escolher outra live', 'trocar'), so('recarregar', 'Recarregar', 'Recarregar a página', 'recarregar'), so('desligar', 'Fechar', `Fechar a ${s}`, 'fechar')] : [botao('ligar', l.ultimo ? `Assistir ${l.ultimo}` : `Abrir a ${s}`, 'tocar', 'forte')]),
      ...(l.logado ? [] : [botao('entrar', 'Entrar', 'entrar')]));
    n.append(forma, el('p', { className: 'erro', role: 'alert', textContent: erro[s] ?? '' }));
    return n;
  }
  function desenharLives(e) {
    if (aba !== 'lives' || !e.lives) return;
    for (const [s, l] of Object.entries(e.lives)) { const velho = $('lives-lado').querySelector(`[data-chave="${s}"]`), novo = cartaoLive(s, l); if (velho) igualar(velho, novo); else $('lives-lado').append(novo); }
    if (!$('lives-nota')) $('lives-lado').append(el('section', { className: 'cartao', id: 'lives-nota' }, el('h2', {}, ic('professor', 24), 'Como resgatar'), el('ol', {}, ...['Clique nos seus pontos, embaixo do chat da live.', 'Escolha a recompensa do PokeIdle.', 'O bônus entra no jogo em segundos.'].map((t) => el('li', { textContent: t }))), el('p', { className: 'suave', textContent: 'O Deck avisa a hora, mas não clica: a Twitch e a Kick proíbem resgate automático. Para ver aqui os canais que dão pontos, abra uma vez o Bônus Twitch e o Bônus na Kick dentro do jogo. Se o login pelo Google for recusado, entre com e-mail e senha.' })));
  }
  $('lives-lado').onclick = (ev) => {
    const a = ev.target.dataset.acao, s = ev.target.closest('[data-chave]')?.dataset.chave;
    if (!s) return;
    if (ev.target.dataset.canal) fazer('ligar', s, ev.target.dataset.canal);
    else if (a === 'ver') { site = s; desenharLives(estado); medir(); } else if (a) fazer(a, s);
  };
  $('pontos').onclick = (ev) => { const b = ev.target.closest('[data-site]'); if (b) irAba('lives', b.dataset.site); };

  function irAba(qual, dado) { if (qual === 'lives' && dado) site = dado; if (!estado.painel) hub.painel(true); mudarAba(qual); desenharLives(estado); medir(); }
  hub.aoIr(irAba);
  desenhos.push((e) => { desenharLives(e); medir(); if (aba === 'mercado' && pagina === 'precos') meusPrecos.atualizar(); });
  addEventListener('aba', () => { document.body.classList.toggle('sem-rolar', aba === 'mercado' || aba === 'lives'); if (aba === 'mercado' && !pagina) meusPrecos.temDados().then((t) => abrirMercado(t ? 'precos' : 'conversor')); else if (aba === 'mercado') abrirMercado(pagina); desenharLives(estado); medir(); });
}
