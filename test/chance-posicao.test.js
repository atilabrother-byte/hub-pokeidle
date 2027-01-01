const test = require('node:test'), assert = require('node:assert/strict');
const { criarChance, nivelArena } = require('../ui/chance'), { Posicao } = require('../posicao');
const m = require('../dados/chance-time.json');
test('chance: bate com os tres casos prontos do modelo', () => {
  const c = criarChance(m), t = (l) => c.preparar(l.map((x) => ({ nome: x.nome, nivel: nivelArena(x.nivelFicha), shiny: x.shiny })));
  for (const e of m.exemplos) assert.ok(Math.abs(c.contra(t(e.a), t(e.b)) - e.chanceA) < 0.02, String(e.chanceA));
  const f = c.naFaixa(m.exemplos[0].a.map((x) => ({ ...x, nivel: nivelArena(x.nivelFicha) })), 'top50');
  assert.equal(f.semNumero, true); assert.equal(f.dificeis.length, 3); assert.ok(f.dificeis[0].chance <= f.faceis[0].chance);
  assert.equal(c.preparar([{ nome: 'Nada', nivel: 1 }]), null);
});
test('posicao: uma marca por hora, seta do dia e virada da semana', () => {
  const p = new Posicao(), d = new Date(2027, 0, 5, 10).getTime(), h = 36e5;
  p.somar('a', { posicao: 3000, pontos: 5000 }, d - 14 * h); p.somar('a', { posicao: 2900, pontos: 5010 }, d); p.somar('a', { posicao: 2800, pontos: 5020 }, d + 6e4);
  assert.equal(p.dados().a.serie.length, 2); assert.equal(p.publico('a', d + 6e4, 0).subiu, 200);
  assert.equal(p.publico('a', d + 6e4, d - h).subiu, 0); assert.equal(p.publico('b', d, 0), null);
});
