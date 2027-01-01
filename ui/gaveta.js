// Calculadora e bloco de notas: abrem por cima do jogo, ao lado do botao Abrir o Deck.
{
  const NOMES = { coins: 'Coins', gemas: 'Gemas', diamantes: 'Diamantes', real: 'Reais', dolar: 'Dólares' };
  let aberta = '', moeda = 'coins', modo = 'trocar', cobra = 'coins', valor = 0, tabela = { dolar: null, faixas: null, gema: null, mercado: null };
  const dataCurta = (t) => new Date(t).toLocaleDateString('pt-BR');
  const dinheiro = (n) => n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const puro = (n) => String(Math.round(n)); // sem ponto nem virgula, como o jogo aceita

  async function copiar(texto, b) {
    if (!(await hub.copiar(texto))) return;
    const antes = b.lastChild.data; b.classList.add('feito');
    if (b.id === 'copiar') b.lastChild.data = 'Copiado';
    setTimeout(() => { b.classList.remove('feito'); if (b.id === 'copiar') b.lastChild.data = antes; }, 1200);
  }
  function linha(icone, nome, n, texto, semTexto) {
    const b = el('button', { type: 'button', title: `Copiar ${nome}`, ariaLabel: `Copiar ${nome}` }, ac('copiar', 16)); b.onclick = () => copiar(n.toFixed(/Reais|Dólares/.test(nome) ? 2 : 0), b);
    return el('div', {}, el('dt', {}, ...(icone ? [typeof icone === 'string' ? ic(icone, 20) : icone] : []), nome), ...(n == null ? [el('dd', { className: 'sem', textContent: semTexto })] : [el('dd', { textContent: texto }), el('dd', {}, b)]));
  }
  const gema = () => tabela.gema ?? (tabela.mercado && { ...tabela.mercado, lida: true });

  function desenhar() {
    const v = calcular($('conta').value), vazio = !$('conta').value.trim();
    valor = v ?? 0;
    $('inteiro').textContent = v == null && !vazio ? 'Não entendi' : Number(valor.toFixed(2)).toLocaleString('pt-BR');
    $('extenso').textContent = v == null && !vazio ? 'Exemplos: 1,5 bi  ·  300 mil + 20 mil  ·  2 tri / 5' : valor ? porExtenso(valor) : '';
    $('copiar').disabled = v == null || valor < 0;
    for (const b of document.querySelectorAll('[data-moeda]')) b.setAttribute('aria-pressed', String(b.dataset.moeda === moeda));
    for (const b of document.querySelectorAll('[data-modo]')) b.setAttribute('aria-pressed', String(b.dataset.modo === modo));
    $('trocar').hidden = modo !== 'trocar'; $('taxa').hidden = modo !== 'taxa';
    const g = gema(), r = converter(Math.max(0, valor), moeda, { dolar: tabela.dolar?.valor, coinsPorGema: g?.valor, faixas: tabela.faixas?.lista });
    const falta = { coins: 'falta o valor da Gema', gemas: moeda === 'coins' ? 'falta o valor da Gema' : 'falta o dólar', diamantes: !g && moeda === 'coins' ? 'falta o valor da Gema' : 'falta o dólar', real: !g && moeda === 'coins' ? 'falta o valor da Gema' : 'falta o dólar', dolar: !g && moeda === 'coins' ? 'falta o valor da Gema' : 'falta o dólar' };
    const escrito = (k, n) => (k === 'real' ? `R$ ${dinheiro(n)}` : k === 'dolar' ? `US$ ${dinheiro(n)}` : k === 'coins' && n >= 1e6 ? resumido(n) : n.toLocaleString('pt-BR', { maximumFractionDigits: n < 100 ? 2 : 0 }));
    $('trocas').replaceChildren(...['coins', 'gemas', 'diamantes', 'real', 'dolar'].filter((k) => k !== moeda).map((k) => linha({ coins: 'coins', gemas: 'gemas', diamantes: 'diamantes' }[k], NOMES[k], r[k], r[k] == null ? '' : escrito(k, r[k]), falta[k])));
    for (const b of document.querySelectorAll('[data-cobra]')) b.setAttribute('aria-pressed', String(b.dataset.cobra === cobra));
    // A mesma ordem da janela do jogo: o que sai, o que queima, o que chega.
    const gemas = cobra !== 'coins', moedaTaxa = gemas ? 'gemas' : 'coins', preco = Math.floor(Math.max(0, valor)), fogo = queima(preco, cobra), fica = preco - fogo, pedir = anunciarPor(preco, cobra), n = (v) => v.toLocaleString('pt-BR'), pct = preco ? (fogo / preco * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) : gemas && cobra !== 'itens-gemas' ? '13' : '15';
    const chama = linha(ac('chama', 20), `Taxa de ${pct}%`, fogo, `−${n(fogo)}`); chama.className = 'queima'; chama.firstChild.append(el('small', { textContent: gemas ? 'sai de circulação' : 'queimada, não vai para ninguém' }));
    $('taxas').replaceChildren(linha(moedaTaxa, gemas ? 'Você vende por' : 'Você vende ou envia', preco, n(preco)), chama, linha(moedaTaxa, 'Quem recebe fica com', fica, n(fica)));
    $('pedir').replaceChildren(linha(moedaTaxa, 'Peça este preço', pedir, n(pedir)));
    $('taxa-nota').textContent = { coins: 'Vale para venda no Mercado da Comunidade e para Coins enviados a outra conta. Pokémon anunciado paga também 100 mil Coins por dia.', 'itens-gemas': 'Item vendido em Gemas paga 15% em qualquer valor.', 'pokemon-gemas': 'Pokémon em Gemas paga por pedaço: 13% até 500, 10% de 500 a 5.000 e 7,5% no que passar. Mais 100 mil Coins por dia de anúncio.' }[cobra];
    $('fontes').replaceChildren(...[g ? (g.lida ? `1 Gema = ${resumido(g.valor)} Coins: preço do meio de ${g.itens} itens lidos na sua Mochila em ${dataCurta(g.em)}.` : `1 Gema = ${resumido(g.valor)} Coins: digitado por você em ${dataCurta(g.em)}.`) : 'O jogo não publica quantos Coins vale 1 Gema. Digite acima, ou abra a Mochila no jogo com os preços do RMT, que o Deck calcula.',
      tabela.dolar ? `Dólar: ${tabela.dolar.fonte}, ${dataCurta(tabela.dolar.em)}.` : 'Dólar: sem cotação agora. Digite acima.', '100 Gemas = US$ 1, preço de compra no jogo.', 'Aqui a queima ainda não entrou: para virar Gemas de verdade, os Coins passam por uma venda, que queima uma parte. Veja em Taxa e queima.', tabela.faixas ? `Diamante: preço da loja do jogo, lido em ${dataCurta(tabela.faixas.em)}. Comprando mais, sai mais barato.` : 'Diamante: R$ 0,44 cada, preço da loja em 01/01/2027.'].map((t) => el('li', { textContent: t })));
  }
  function campos() { const g = gema(); if (document.activeElement !== $('c-gema')) $('c-gema').value = g ? resumido(g.valor) : ''; if (document.activeElement !== $('c-dolar')) $('c-dolar').value = tabela.dolar ? tabela.dolar.valor.toLocaleString('pt-BR', { maximumFractionDigits: 4 }) : ''; }
  async function cotar(qual, n) { tabela = (await hub.cotacoes(qual, n)) ?? tabela; campos(); desenhar(); }
  for (const qual of ['gema', 'dolar']) $(`c-${qual}`).onchange = (ev) => { const t = ev.target.value.trim(), n = calcular(t); if (!t || n > 0) cotar(qual, n ?? ''); else campos(); };
  $('conta').oninput = desenhar;
  $('conta').onkeydown = (ev) => { if (ev.key === 'Enter' && !$('copiar').disabled) copiar(puro(valor), $('copiar')); };
  $('copiar').onclick = () => copiar(puro(valor), $('copiar'));
  $('atalhos').onclick = (ev) => { const p = ev.target.dataset.por, c = $('conta'); if (!p) return; c.focus(); c.setRangeText(` ${p} `, c.selectionStart, c.selectionEnd, 'end'); c.value = c.value.replace(/^\s+/, '').replace(/ {2,}/g, ' '); desenhar(); };
  $('modo').onclick = (ev) => { const b = ev.target.closest('button'); if (b) { modo = b.dataset.modo; desenhar(); } };
  $('moeda').onclick = (ev) => { const b = ev.target.closest('button'); if (b) { moeda = b.dataset.moeda; desenhar(); } };

  $('cobra').onclick = (ev) => { const b = ev.target.closest('button'); if (b) { cobra = b.dataset.cobra; desenhar(); } };

  // Notas
  let notas = { paginas: [{ texto: '' }], atual: 0 }, espera = null, certeza = null;
  const titulo = (p, i) => p.texto.trim().split('\n')[0].slice(0, 24) || `Página ${i + 1}`;
  function desenharNotas(trocarTexto = true) {
    $('paginas').replaceChildren(...notas.paginas.map((p, i) => el('button', { type: 'button', ariaCurrent: String(i === notas.atual), title: titulo(p, i), onclick: () => mexer('ir', i) }, el('span', { textContent: titulo(p, i) }))), el('button', { type: 'button', title: 'Criar outra página', onclick: () => mexer('nova') }, ac('mais', 15), el('span', { textContent: 'Nova' })));
    if (trocarTexto) $('texto').value = notas.paginas[notas.atual].texto;
  }
  async function salvar() { if (!espera) return; clearTimeout(espera); espera = null; const r = await hub.notas('escrever', notas.atual, $('texto').value); $('nota-estado').textContent = r?.erro ?? 'Guardado neste computador'; }
  async function mexer(acao, i) { await salvar(); const r = await hub.notas(acao, i); if (r?.paginas) notas = r; desarmar(); desenharNotas(); if (acao !== 'ver') $('texto').focus(); }
  function desarmar() { clearTimeout(certeza); certeza = null; $('apagar').classList.remove('confirma'); $('apagar').lastChild.data = 'Apagar página'; }
  $('texto').oninput = () => { notas.paginas[notas.atual].texto = $('texto').value; desenharNotas(false); $('nota-estado').textContent = 'Guardando'; clearTimeout(espera); espera = setTimeout(salvar, 500); };
  $('texto').onblur = salvar;
  // Pagina com texto pede um segundo clique.
  $('apagar').onclick = () => { if (!certeza && $('texto').value.trim()) { $('apagar').classList.add('confirma'); $('apagar').lastChild.data = 'Clique de novo para apagar'; certeza = setTimeout(desarmar, 4000); return; } mexer('apagar', notas.atual); };

  async function fechar() { await salvar(); hub.gaveta(''); }
  for (const b of document.querySelectorAll('.fechar')) b.onclick = fechar;
  addEventListener('keydown', (ev) => { if (ev.key === 'Escape') fechar(); });
  hub.aoAbrir(async (qual) => {
    if (aberta === 'notas') await salvar();
    aberta = qual;
    $('calculadora').hidden = qual !== 'calculadora'; $('notas').hidden = qual !== 'notas'; $('versoes').hidden = qual !== 'versao';
    if (qual === 'versao') $('v-lista').replaceChildren(...(await hub.versoes()).map((v) => el('article', {}, el('h3', {}, `Deck ${v.v}`, el('small', { textContent: v.em.split('-').reverse().join('/') })), el('ul', {}, ...v.itens.map((t) => el('li', { textContent: t }))))));
    if (qual === 'calculadora') { desenhar(); $('conta').focus(); $('conta').select(); cotar(); }
    if (qual === 'notas') { $('nota-estado').textContent = ''; await mexer('ver'); $('texto').focus(); }
  });
  $('v-atualizar').onclick = async () => { await salvar(); hub.atualizar(); };
  hub.aoMudar((e) => {
    if (!e.versao) return;
    $('v-atual').textContent = `v${e.versao}`; $('v-atualizar').hidden = !e.updateReady;
    $('v-estado').textContent = [e.updateReady ? `A versão ${e.nova || 'nova'} está pronta para instalar.` : e.conferiu ? `Você está na mais nova. Conferido às ${new Date(e.conferiu).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}.` : 'Ainda não consegui conferir se há versão nova.', e.conferidoJogo ? `Dados do jogo conferidos em ${e.conferidoJogo.split('-').reverse().join('/')}.` : ''].join(' ');
    document.documentElement.classList.toggle('noite', e.contas?.some((c) => c.jogando) && e.contas.every((c) => !c.jogando || c.noite)); document.body.classList.toggle('parado', e.animar === false); });
}
