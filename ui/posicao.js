// Posicao no ranking mundial: resumo na barra de cima e grafico no Inicio.
{
  const DIA = 864e5;
  let alvo = null, dias = 7;
  const seta = (n) => (n ? el('em', { className: n > 0 ? 'sobe' : 'desce', textContent: `${n > 0 ? '▲' : '▼'} ${inteiro(Math.abs(n))}` }) : '');
  const botao = el('button', { type: 'button', id: 'posicao', hidden: true, onclick: () => {
    if (!estado.painel) hub.painel(true);
    setTimeout(() => { mudarAba('inicio'); $('ranking').scrollIntoView({ block: 'center', behavior: 'smooth' }); uma($('ranking'), 'girou'); }, 250);
  } });
  $('fichas').after(botao);

  // Posicao 1 fica em cima. A linha tracejada marca a virada da semana, quando a tabela zera.
  const curva = (p) => {
    const agora = Date.now(), de = agora - dias * DIA, pts = p.serie.filter((x) => x[0] >= de).map((x) => [x[0], x[1], x[2]]);
    if (pts.length < 2) return el('p', { className: 'suave', textContent: 'O gráfico começa a aparecer depois de 2 horas com o Deck aberto. Ele guarda uma marca por hora.' });
    const W = 1000, H = 240, E = 74, B = 26, t0 = pts[0][0], t1 = Math.max(pts.at(-1)[0], t0 + 1), ps = pts.map((x) => x[1]), folga = Math.max(5, (Math.max(...ps) - Math.min(...ps)) * 0.12), min = Math.max(1, Math.min(...ps) - folga), max = Math.max(...ps) + folga;
    const X = (t) => E + (t - t0) / (t1 - t0) * (W - E - 14), Y = (v) => 12 + (v - min) / (max - min) * (H - 12 - B), g = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `Posição de ${p.nick} nos últimos ${dias} dias` });
    for (const k of [0, 0.5, 1]) { const v = min + (max - min) * k, y = Y(v), n = svg('text', { x: E - 10, y: y + 5, 'text-anchor': 'end', class: 'g-texto' }); n.textContent = `${inteiro(Math.round(v))}º`; g.append(svg('line', { x1: E, x2: W - 14, y1: y, y2: y, class: 'g-grade' }), n); }
    const viradas = (p.viradas ?? []).filter((v) => v > t0 && v < t1);
    for (const v of viradas) { const n = svg('text', { x: X(v) + 6, y: 24, class: 'g-texto' }); n.textContent = 'a tabela zerou'; g.append(svg('line', { x1: X(v), x2: X(v), y1: 8, y2: H - B, class: 'g-virada' }), n); }
    // Cada semana e uma linha separada: a queda na virada nao e derrota.
    for (const [a, b] of [t0, ...viradas].map((v, i, l) => [v, l[i + 1] ?? Infinity])) { const s = pts.filter((x) => x[0] >= a && x[0] < b); if (s.length) g.append(svg('polyline', { points: s.map((x) => `${X(x[0]).toFixed(1)},${Y(x[1]).toFixed(1)}`).join(' '), class: 'g-linha' })); }
    for (const t of [t0, (t0 + t1) / 2, t1]) { const n = svg('text', { x: X(t), y: H - 5, 'text-anchor': t === t0 ? 'start' : t === t1 ? 'end' : 'middle', class: 'g-texto' }); n.textContent = t1 - t0 < DIA ? hora(t) : `${new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} ${hora(t)}`; g.append(n); }
    const bola = svg('circle', { r: 6, class: 'g-bola', cx: X(pts.at(-1)[0]), cy: Y(pts.at(-1)[1]) }), dica = el('span', { className: 'g-dica', hidden: true }), caixa = el('div', { className: 'g-caixa' }, g, dica);
    g.append(bola);
    caixa.onpointermove = (ev) => {
      const r = g.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * W, p2 = pts.reduce((m, q) => (Math.abs(X(q[0]) - x) < Math.abs(X(m[0]) - x) ? q : m));
      bola.setAttribute('cx', X(p2[0])); bola.setAttribute('cy', Y(p2[1]));
      dica.hidden = false; dica.textContent = `${inteiro(p2[1])}º lugar, ${inteiro(p2[2])} pontos, ${dataHora(p2[0])}`; dica.style.left = `${Math.min(80, Math.max(20, X(p2[0]) / W * 100))}%`;
    };
    caixa.onpointerleave = () => { dica.hidden = true; bola.setAttribute('cx', X(pts.at(-1)[0])); bola.setAttribute('cy', Y(pts.at(-1)[1])); };
    return caixa;
  };
  let antes = '';
  const mostrar = (e) => {
    alvo = e.posicao ?? null;
    botao.hidden = !alvo;
    $('ranking').hidden = !alvo;
    if (!alvo) return;
    const velho = Date.now() - alvo.em > 40 * 6e4;
    botao.title = `${alvo.nick}: ${inteiro(alvo.posicao)}º do mundo, lido às ${hora(alvo.em)}. Clique para ver o gráfico.`;
    trocar(botao, [ic('pvp', 20), el('b', { textContent: `${inteiro(alvo.posicao)}º` }), ...(alvo.subiu ? [seta(alvo.subiu)] : []), el('span', { textContent: `${inteiro(alvo.pontos)} pts${velho ? ` às ${hora(alvo.em)}` : ''}` })]);
    const chave = `${alvo.em} ${dias} ${alvo.nick}`;
    if (!e.painel || chave === antes) return;
    antes = chave;
    $('ranking-corpo').replaceChildren(el('p', { className: 'trilha-frase' }, el('b', { textContent: alvo.nick }), ` está em ${inteiro(alvo.posicao)}º do mundo, com ${inteiro(alvo.pontos)} pontos. ${alvo.subiu > 0 ? `Subiu ${inteiro(alvo.subiu)} lugares hoje.` : alvo.subiu < 0 ? `Caiu ${inteiro(-alvo.subiu)} lugares hoje.` : 'Sem mudança hoje.'}${alvo.pico ? ` Seu recorde é ${inteiro(alvo.pico)} pontos.` : ''}`),
      el('div', { className: 'opcoes' }, ...[[1, '24 horas'], [7, '7 dias'], [30, '30 dias']].map(([d, t]) => el('button', { type: 'button', ariaPressed: String(d === dias), textContent: t, onclick: () => { dias = d; antes = ''; mostrar(estado); } }))), curva(alvo));
  };
  naBarra.push(mostrar);
}
