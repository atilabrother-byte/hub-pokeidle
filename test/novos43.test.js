const test = require('node:test'), assert = require('node:assert');
const { Precos, valor } = require('../precos'), { Cotacoes } = require('../cotacoes'), { Anotacoes } = require('../anotacoes'), { Festa, altura } = require('../festa');
test('precos: le, guarda e estima a Gema', () => {
  assert.equal(valor('1.250.000'), 1250000); assert.equal(valor('1,25M'), 1250000); assert.equal(valor('—'), null); assert.equal(valor('864.000.000 por unidade, em média · 12 vendidas'), 864e6); assert.equal(valor('35 de ouro'), 35);
  const p = new Precos(), v = (nome, coins, gemas) => ({ nome, coins, gemas, media: true, ico: 'img:/img/itens/x.png' });
  p.somar([{ precos: [v('A', '2.000.000', '1'), v('B', '4.200.000', '2'), v('C', '9.000.000', '1'), v('D', '—', '—')] }], 1e12);
  assert.equal(p.publico().length, 3); assert.equal(p.coinsPorGema().valor, 2.1e6); assert.equal(p.publico()[0].ico, '/img/itens/x.png');
  const q = new Precos(JSON.parse(JSON.stringify(p.dados()))); q.somar([{ precos: [{ nome: 'A', coins: '1.000.000', gemas: '—' }] }], 1e12 + 864e5);
  const a = q.publico()[0]; assert.equal(a.menor.coins, 1e6); assert.equal(a.media.coins, 2e6); assert.equal(a.dias.length, 2);
});
test('cotacoes: fontes, falha e valor digitado', async () => {
  const c = new Cotacoes(null, async (u) => { if (u.includes('bcb')) return { value: [{ cotacaoVenda: 5.6768, dataHoraCotacao: '2026-12-31 13:10:00' }] }; return { centavosUnidade: 44, faixas: [{ minimo: 2000, centavosUnidade: 34 }] }; });
  await c.atualizar(1e12); assert.equal(c.dolar.valor, 5.6768); assert.deepEqual(c.faixas.lista.map((f) => f.centavos), [34, 44]);
  const d = new Cotacoes(c.dados(), async () => { throw new Error('fora'); }); await d.atualizar(2e12); assert.equal(d.dolar.valor, 5.6768);
  d.digitar('gema', 2e6, 5); assert.equal(d.gema.valor, 2e6); d.digitar('gema', '', 5); assert.equal(d.gema, null);
});
test('anotacoes: leva as antigas e nunca fica sem pagina', () => {
  const n = new Anotacoes({}, 'plano'); assert.equal(n.paginas[0].texto, 'plano'); assert.equal(n.escritas, 1);
  n.nova(); assert.equal(n.atual, 1); n.escrever(1, 'x'); n.apagar(0); assert.deepEqual(n.dados(), { paginas: [{ texto: 'x' }], atual: 0 }); n.apagar(0); assert.equal(n.paginas.length, 1); assert.equal(n.escritas, 0);
  assert.equal(new Anotacoes({ paginas: [{ texto: '' }] }, 'plano').escritas, 0);
});
test('festa: shiny, liga e marco, sem festa na primeira leitura nem quando a tabela zera', () => {
  const f = new Festa(), c = (nivel, liga, pr) => [{ nick: 'A', jogando: true, nivel, pvp: { liga, pr } }];
  assert.ok(altura('Diamante II') > altura('Diamante III')); assert.ok(altura('Mestre') > altura('Diamante I'));
  assert.equal(f.somar(c(1490, 'Ouro I', 700), [], 0).length, 0);
  assert.deepEqual(f.somar(c(1502, 'Platina V', 905), [{ n: 'A', texto: '✨ SHINY capturado: Gastly' }], 1e6).map((x) => x.tipo), ['shiny', 'liga', 'nivel']);
  assert.equal(f.somar(c(1503, 'Bronze I', 0), [], 2e6).length, 0);
});
