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
    return l.aoVivo ? 'Ao vivo, sem som' : 'Sem vídeo agora';
  }
  function cartaoLive(s, l) {
    const r = l.resgate, n = el('section', { className: `cartao live ${s.toLowerCase()}${s === site ? ' vendo' : ''}`, dados: { chave: s, site: s } });
    n.append(el('h2', { textContent: s }), el('p', { className: l.aberta && l.aoVivo ? 'feito' : 'suave', textContent: situacao(s, l) }));
    if (l.aberta) {
      const i = el('i'); i.style.setProperty('--p', l.pontos == null ? 0 : Math.min(1, l.pontos / l.precos.xp));
      n.append(el('p', { className: 'saldo' }, el('b', { textContent: l.pontos == null ? '?' : inteiro(l.pontos) }), ' pontos'), el('div', { className: 'trilho' }, i),
        el('p', { className: r?.hora || l.bau ? 'alerta' : 'suave', textContent: l.bau ? 'Baú de +50 aberto. Clique nele na live.' : l.pontos == null ? 'Os pontos aparecem quando você entrar na conta.' : r.horas ? `Dá para ${r.horas} ${r.horas === 1 ? 'hora' : 'horas'} de +15% de XP.` : `Faltam ${inteiro(r.falta)} para 1 hora de +15% de XP.` }));
    }
    if (l.bonusAte > Date.now()) n.append(el('p', { className: 'feito', textContent: `Bônus ligado no jogo por ${tempo(l.bonusAte - Date.now())}.` }));
    const canais = l.canais?.lista?.filter((c) => c.pontos) ?? [], id = `canal-${s}`;
    const campo = el('input', { id, value: l.canal ?? '', placeholder: 'nome do canal', autocomplete: 'off', spellcheck: false });
    campo.setAttribute('list', `${id}-lista`);
    const forma = el('form', { dados: { site: s } }, el('label', { htmlFor: id, textContent: 'Canal' }), campo,
      el('datalist', { id: `${id}-lista` }, ...[...canais].sort((a, b) => b.aoVivo - a.aoVivo).map((c) => el('option', { value: c.canal, textContent: `${c.nome}${c.aoVivo ? ', ao vivo' : ''}` }))),
      el('div', { className: 'acoes' }, el('button', { className: 'forte', textContent: l.aberta ? 'Trocar canal' : 'Abrir live' }),
        ...(l.aberta ? [el('button', { type: 'button', className: 'link', dados: { acao: 'ver' }, textContent: 'Ver' }), el('button', { type: 'button', className: 'link', dados: { acao: 'recarregar' }, textContent: 'Recarregar' }), el('button', { type: 'button', className: 'link', dados: { acao: 'desligar' }, textContent: 'Fechar' })] : []),
        ...(l.logado ? [] : [el('button', { type: 'button', className: 'link', dados: { acao: 'entrar' }, textContent: 'Entrar na conta' })])));
    n.append(forma, el('p', { className: 'erro', role: 'alert', textContent: erro[s] ?? '' }));
    return n;
  }
  function desenharLives(e) {
    if (aba !== 'lives' || !e.lives) return;
    const digitando = document.activeElement?.matches('#lives-lado input') ? document.activeElement.form.dataset.site : null;
    for (const [s, l] of Object.entries(e.lives)) {
      const velho = $('lives-lado').querySelector(`[data-chave="${s}"]`), novo = cartaoLive(s, l);
      if (!velho) $('lives-lado').append(novo); else if (digitando !== s) { const v = velho.querySelector('input').value; igualar(velho, novo); velho.querySelector('input').value = v; }
    }
    if (!$('lives-nota')) $('lives-lado').append(el('section', { className: 'cartao', id: 'lives-nota' }, el('h2', { textContent: 'Como resgatar' }), el('ol', {}, ...['Clique nos seus pontos, embaixo do chat da live.', 'Escolha a recompensa do PokeIdle.', 'O bônus entra no jogo em segundos.'].map((t) => el('li', { textContent: t }))), el('p', { className: 'suave', textContent: 'O Deck avisa a hora, mas não clica: a Twitch e a Kick proíbem resgate automático. Para aparecerem os canais oficiais na lista, abra uma vez o Bônus Twitch e o Bônus na Kick dentro do jogo. Se o login pelo Google for recusado, entre com e-mail e senha.' })));
  }
  $('lives-lado').onsubmit = (ev) => { ev.preventDefault(); const s = ev.target.dataset.site, i = ev.target.querySelector('input'); i.blur(); fazer('ligar', s, i.value); };
  $('lives-lado').onclick = (ev) => {
    const a = ev.target.dataset.acao, s = ev.target.closest('[data-chave]')?.dataset.chave;
    if (!s) return;
    if (a === 'ver') { site = s; desenharLives(estado); medir(); } else if (a) fazer(a, s);
  };
  $('pontos').onclick = (ev) => { const b = ev.target.closest('[data-site]'); if (b) irAba('lives', b.dataset.site); };

  function irAba(qual, dado) { if (qual === 'lives' && dado) site = dado; if (!estado.painel) hub.painel(true); mudarAba(qual); desenharLives(estado); medir(); }
  hub.aoIr(irAba);
  desenhos.push((e) => { desenharLives(e); medir(); });
  addEventListener('aba', () => { document.body.classList.toggle('sem-rolar', aba === 'mercado' || aba === 'lives'); if (aba === 'mercado' && !pagina) abrirMercado('conversor'); else if (aba === 'mercado') hub.mercado(pagina); desenharLives(estado); medir(); });
}
