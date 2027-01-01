// Gaveta "Telas": quantas contas aparecem, em que formato, qual fica grande e de que tamanho.
const NOME_FORMA = { uma: 'Tela inteira', lado: 'Lado a lado', pilha: 'Uma em cima da outra', lateral: 'Grande e ao lado', meio: 'Grande no meio', topo: 'Grande em cima', grade: 'Quatro iguais' };
// Cada quadro do desenho: esquerda, topo, largura, altura em 60 x 34. O primeiro e o da conta grande.
const DESENHO = {
  1: { uma: [[0, 0, 60, 34]] },
  2: { lado: [[0, 0, 29, 34], [31, 0, 29, 34]], lateral: [[0, 0, 41, 34], [43, 0, 17, 34]], pilha: [[0, 0, 60, 16], [0, 18, 60, 16]] },
  3: { lado: [[0, 0, 18, 34], [21, 0, 18, 34], [42, 0, 18, 34]], lateral: [[0, 0, 41, 34], [43, 0, 17, 16], [43, 18, 17, 16]], meio: [[13, 0, 34, 34], [0, 0, 11, 34], [49, 0, 11, 34]], topo: [[0, 0, 60, 21], [0, 23, 29, 11], [31, 23, 29, 11]] },
  4: { grade: [[0, 0, 29, 16], [31, 0, 29, 16], [0, 18, 29, 16], [31, 18, 29, 16]], lateral: [[0, 0, 41, 34], [43, 0, 17, 10], [43, 12, 17, 10], [43, 24, 17, 10]], lado: [[0, 0, 13.5, 34], [15.5, 0, 13.5, 34], [31, 0, 13.5, 34], [46.5, 0, 13.5, 34]], topo: [[0, 0, 60, 21], [0, 23, 18.6, 11], [20.7, 23, 18.6, 11], [41.4, 23, 18.6, 11]] },
};
const COM_GRANDE = new Set(['lateral', 'meio', 'topo']);
function desenhoTela(n, forma) {
  const quadros = forma ? DESENHO[n][forma] : [[0, 0, 41, 34], [43, 0, 17, 10], [43, 12, 17, 10], [43, 24, 17, 10]];
  return svg('svg', { class: 'desenho-tela', viewBox: '-1 -1 62 36', width: 62, height: 36, 'aria-hidden': 'true' }, ...quadros.map(([x, y, w, h], i) => svg('g', { class: !i && COM_GRANDE.has(forma) ? 'grande' : '' },
    svg('rect', { class: 'moldura-tela', x, y, width: w, height: h, rx: 2 }), svg('rect', { class: 'faixa-tela', x: x + 1, y: y + 1, width: w - 2, height: 3 }), svg('rect', { class: 'campo-tela', x: x + 1, y: y + 5, width: w - 2, height: Math.max(1, h - 6) }))));
}
const grupo = (titulo, icone, ...filhos) => el('div', { className: 'grupo-tela' }, el('h2', {}, ic(icone, 20), titulo), el('div', { className: 'linha-tela' }, ...filhos));
let puxando = false;
function desenharFaixa(e) {
  const aberta = !!e.faixa && !e.painel, t = e.telas;
  $('faixa').hidden = !aberta;
  $('escolher-tela').setAttribute('aria-expanded', String(aberta));
  if (!aberta || puxando) return;
  const n = t?.n ?? 0;
  const partes = [
    grupo('Quantas contas', 'bola',
      el('button', { type: 'button', className: 'cartao-tela jogo', dados: { n: 0 }, ariaPressed: String(!t) }, ic('/img/logo-bola-32.png', 32), 'Como no jogo'),
      ...[1, 2, 3, 4].map((k) => el('button', { type: 'button', className: 'cartao-tela numero', dados: { n: k }, ariaPressed: String(n === k) }, el('b', { textContent: k }), k === 1 ? 'conta' : 'contas'))),
  ];
  if (t) partes.push(grupo('Formato', 'scanner', ...Object.keys(DESENHO[n]).map((f) => el('button', { type: 'button', className: 'cartao-tela', dados: { forma: f }, ariaPressed: String(t.forma === f) }, desenhoTela(n, f), NOME_FORMA[f]))));
  if (t && COM_GRANDE.has(t.forma)) partes.push(grupo('Tamanho da grande', 'lupa', el('input', { type: 'range', id: 'tamanho-tela', min: 50, max: 80, step: 2, value: t.tamanho, ariaLabel: 'Tamanho da conta grande' })));
  if (e.contas.length > 1) partes.push(grupo(!t || COM_GRANDE.has(t.forma) ? 'Qual fica grande' : n < e.contas.length ? 'Qual aparece' : 'Qual está em uso', 'treinador', ...e.contas.map((c) => el('button', { type: 'button', className: 'cartao-tela conta', dados: { grande: c.vaga }, ariaPressed: String(!!c.grande) }, ic(c.boneco?.[0] ?? 'treinador', 36), nomeDe(c)))));
  partes.push(el('button', { type: 'button', className: 'fechar-tela', ariaLabel: 'Fechar as opções de tela', textContent: '×' }));
  trocar($('faixa'), partes);
}
$('escolher-tela').prepend(desenhoTela(4, 'grade'));
$('escolher-tela').onclick = () => hub.faixa(!estado.faixa);
const pedirTela = (muda) => hub.telas({ ...(estado.telas ?? { ordem: estado.contas.map((c) => c.vaga) }), ...muda });
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('#faixa button, #fichas button');
  if (!b) return;
  if (b.className === 'fechar-tela') return hub.faixa(false);
  if (b.dataset.n) return Number(b.dataset.n) ? pedirTela({ n: Number(b.dataset.n) }) : hub.telas(null);
  if (b.dataset.forma) return pedirTela({ forma: b.dataset.forma });
  if (b.dataset.grande) hub.contaGrande(Number(b.dataset.grande));
});
$('faixa').addEventListener('pointerdown', (ev) => { puxando = ev.target.id === 'tamanho-tela'; });
addEventListener('pointerup', () => { puxando = false; });
$('faixa').addEventListener('change', (ev) => { if (ev.target.id === 'tamanho-tela') pedirTela({ tamanho: Number(ev.target.value) }); });
addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && estado.faixa) hub.faixa(false); });
