const test = require('node:test'), assert = require('node:assert/strict');
const { Desempenho, resumir } = require('../desempenho');
const j = { totais: { partidas: 40, vitorias: 22 }, counters: [{ nome: 'Floatzel', partidas: 20, winrate: 0.35 }], vitimas: [], pokemons: [{ nome: 'Tyranitar', entradas: 40, mortes: 10, winrate: 0.55, fatiaDano: 0.3, abatesPorEntrada: 1 }, { nome: 'Novo', entradas: 0 }] };
test('desempenho: resume o Tracker', () => {
  const r = resumir(j);
  assert.equal(Math.round(r.vence), 55); assert.deepEqual(r.perde[0], { nome: 'Floatzel', lutas: 20, vence: 35 }); assert.equal(r.meus.length, 1); assert.equal(r.meus[0].cai, 25);
  assert.equal(resumir({}), null);
});
test('desempenho: uma consulta a cada 20 minutos, e falha mantem o que tinha', async () => {
  let n = 0, falha = false; const d = new Desempenho(async () => { n++; if (falha) throw new Error(); return j; });
  await d.ver('a', 1e9); await d.ver('a', 1e9 + 6e4); assert.equal(n, 1);
  falha = true; assert.equal((await d.ver('a', 1e9 + 3e6)).lutas, 40); await d.ver('a', 1e9 + 3e6 + 1); assert.equal(n, 2);
});
