const test = require('node:test');
const assert = require('node:assert');
const { agenda, proxima } = require('../agenda');
const { Consumo, Diario } = require('../diario');
const M = 60_000, H = 60 * M;
const br = (d, h, m = 0) => Date.UTC(2027, 0, d, h + 3, m); // 1/1/2027 e sexta

test('agenda em horario de Brasilia', () => {
  assert.equal(proxima(br(1, 17), null, 18), br(1, 18));
  assert.equal(proxima(br(1, 18), null, 18), br(2, 18));
  assert.equal(proxima(br(1, 23), 1, 16), br(4, 16));
  assert.equal(proxima(br(4, 16), 1, 16), br(11, 16));
  const a = agenda(br(1, 12));
  assert.equal(a.find((x) => x.nome.startsWith('Ranqueada')).quando, br(2, 23, 59));
  assert.equal(a.find((x) => x.nome === 'Lutas do Showdown').quando, br(6, 21));
  assert.deepEqual(a.map((x) => x.quando), a.map((x) => x.quando).sort((p, q) => p - q));
});
const c = (xp, coins, o = {}) => ({ nick: 'a', jogando: true, hunt: 'Rota', mult: 500, coins, xp: { total: xp }, ...o });
test('horas, caderno sem o Boost e recordes', () => {
  const d = new Diario(); let t = br(1, 10);
  for (let i = 0; i <= 721; i++) d.somar([c(i * 1000, i % 100 === 99 ? 0 : i * 10)], t + i * 5000);
  const cheia = d.horas[0];
  assert.equal(cheia.x, 719_000); assert.ok(cheia.c > 0);
  const [r] = d.ranking();
  assert.equal(r.xpHora, 1440); // 720 mil por hora com x500
  assert.equal(d.recordes.a.xp.v, 719_000);
  assert.equal(d.recordes.a.seguida.v, 721 * 5000);
  const e = new Diario(JSON.parse(JSON.stringify(d.dados())));
  e.somar([c(1e9, 1e9)], t + 2 * H); // reabriu: o salto nao conta
  assert.equal(e.horas.length, d.horas.length);
  assert.equal(e.seguidas.a.de, t + 2 * H);
});
test('achado repetido so entra uma vez; a lista do dia zera a meia-noite', () => {
  const d = new Diario(), t = br(1, 23, 50);
  assert.equal(d.somar([c(1, 1, { achados: ['SHINY x'] })], t).length, 1);
  assert.equal(d.somar([c(1, 1, { achados: ['SHINY x'] })], t + 5000).length, 0);
  d.marcar('a', 'prey', true, t); d.marcar('a', 'dia', true, t);
  assert.deepEqual(d.hoje(t), { dia: '2027-01-01', 'a prey': true });
  assert.deepEqual(d.hoje(t + 11 * M), { dia: '2027-01-02' });
});
test('duracao do estoque ignora a compra', () => {
  const g = new Consumo(); let r;
  for (let i = 0; i <= 20; i++) r = g.somar({ nick: 'a', estoque: [{ id: 'pocao', n: String((i < 10 ? 100 : 160) - i * 2) }] }, i * M);
  assert.equal(Math.round(r[0].dura / M), Math.round(120 * 20 / 38));
  assert.equal(g.somar({ nick: 'a', estoque: [{ id: 'x', n: '1,2 mil' }] }, 0)[0].dura, undefined);
});
