$('abrir-deck').onclick = () => hub.abrirDeck();
hub.aoMudar(({ contas, online }) => trocar($('linhas'), online === false ? [el('li', {}, luz(false), 'Sem conexão')] : !contas.length ? [el('li', { textContent: 'Nenhuma conta aberta' })]
  : contas.map((c) => el('li', {}, luz(bem(c)), el('b', { textContent: nomeDe(c) }), el('span', { textContent: bem(c) ? `Nv ${inteiro(c.nivel ?? 0)}` : 'parada' })))));
