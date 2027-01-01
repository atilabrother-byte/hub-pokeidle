// Abas Mercado e Lives: reservam o espaco, e o Deck poe a pagina do site em cima dele.
{
  let pagina = null, site = 'Twitch', erro = {};
  const palco = () => (aba === 'mercado' ? [$('palco-mercado'), 'Mercado'] : aba === 'lives' && estado.lives?.[site]?.aberta ? [$('palco-lives'), site] : null);
  let antes = '';
  function medir() {
    const p = estado.painel && palco(), r = p && p[0].getBoundingClientRect();
    const area = r && { x: r.x + 6, y: r.y + 6, width: Math.max(0, r.width - 12), height: Math.max(0, r.height - 12) }, novo = JSON.stringify([p?.[1], area]);
    if (novo !== antes) { antes = novo; hub.palco(p ? p[1] : '', area || null); }
  }
  addEventListener('resize', medir);

  function abrirMercado(qual) { pagina = qual; hub.mercado(qual); for (const b of document.querySelectorAll('[data-pagina]')) b.setAttribute('aria-pressed', String(b.dataset.pagina === qual)); }
  $('m-paginas').onclick = (ev) => { if (ev.target.dataset.pagina) abrirMercado(ev.target.dataset.pagina); };

  async function fazer(acao, s, canal) { const r = await hub.live(acao, s, canal); erro[s] = r?.erro ?? ''; if (acao !== 'desligar') site = s; desenharLives(estado); medir(); }

  function situacao(s, l) {
    if (!l.aberta) return 'Fechada';
    if (l.logado === false) return 'Falta entrar na sua conta. Use a tela ao lado.';
    if (l.logado == null) return 'Abrindo a página';
    return !l.canal ? 'Escolha uma live na tela ao lado' : l.aoVivo ? 'Ao vivo, sem som' : 'Sem vídeo agora';
  }
  function logoLive(s, px) { const k = s === 'Kick'; return svg('svg', { class: 'logo', viewBox: '0 0 24 24', width: px, height: px, 'aria-hidden': 'true' }, svg('rect', { width: 24, height: 24, rx: 5, fill: k ? '#53fc18' : '#9146ff' }), svg('path', { d: k ? 'M6 5h4v4h2V7h2V5h4v5h-2v4h2v5h-4v-2h-2v-2h-2v4H6z' : 'M6 5h13v9l-4 4h-3l-3 3v-3H6zM11 8v5h2V8zM15 8v5h2V8z', fill: k ? '#000' : '#fff', 'fill-rule': 'evenodd' })); }
  function cartaoLive(s, l) {
    const r = l.resgate, n = el('section', { className: `cartao live ${s.toLowerCase()}${s === site ? ' vendo' : ''}`, dados: { chave: s, site: s } });
    n.append(el('h2', {}, logoLive(s, 24), s, ...(l.canal ? [el('span', { className: 'canal', textContent: (l.canais?.lista ?? []).find((c) => c.canal === l.canal)?.nome ?? l.canal })] : [])), el('p', { className: l.aberta && l.aoVivo ? 'feito' : 'suave', textContent: situacao(s, l) }));
    if (l.aberta) {
      const i = el('i'); i.style.setProperty('--p', l.pontos == null ? 0 : Math.min(1, l.pontos / l.precos.xp));
      n.append(el('p', { className: 'saldo' }, el('b', { textContent: l.pontos == null ? '?' : inteiro(l.pontos) }), ic('coins', 22), 'pontos'), el('div', { className: 'trilho' }, i),
        el('p', { className: r?.hora || l.bau ? 'alerta' : 'suave', textContent: l.bau ? 'Baú de +50 aberto. Clique nele na live.' : l.pontos == null ? 'Os pontos aparecem quando você entrar na conta.' : r.horas ? `Dá para ${r.horas} ${r.horas === 1 ? 'hora' : 'horas'} de +15% de XP.` : `Faltam ${inteiro(r.falta)} para 1 hora de +15% de XP.` }));
    }
    if (l.bonusAte > Date.now()) n.append(el('p', { className: 'feito', textContent: `Bônus ligado no jogo por ${tempo(l.bonusAte - Date.now())}.` }));
    const canais = (l.canais?.lista ?? []).filter((c) => c.pontos && c.aoVivo && c.canal !== l.canal).slice(0, 6);
    if (canais.length) n.append(el('h3', {}, ic('estrela', 18), 'Canais com pontos, ao vivo'), el('div', { className: 'acoes canais' }, ...canais.map((c) => el('button', { type: 'button', className: 'link', dados: { canal: c.canal }, textContent: c.nome }))));
    const botao = (acao, texto, icone, classe = 'link') => el('button', { type: 'button', className: classe, dados: { acao } }, ic(icone, 18), texto);
    const forma = el('div', { className: 'acoes' }, ...(l.aberta ? [botao('ver', s === site ? 'Na tela' : 'Ver', 'lives', s === site ? 'forte' : 'link'), botao('recarregar', 'Recarregar', 'scanner'), botao('desligar', 'Fechar', 'corda')] : [botao('ligar', l.ultimo ? `Abrir ${l.ultimo}` : `Abrir ${s}`, 'lives', 'forte')]),
      ...(l.logado ? [] : [botao('entrar', 'Entrar na conta', 'chave')]));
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
  desenhos.push((e) => { desenharLives(e); medir(); });
  addEventListener('aba', () => { document.body.classList.toggle('sem-rolar', aba === 'mercado' || aba === 'lives'); if (aba === 'mercado' && !pagina) abrirMercado('conversor'); else if (aba === 'mercado') hub.mercado(pagina); desenharLives(estado); medir(); });
}
