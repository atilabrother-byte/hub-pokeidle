const test = require('node:test'), assert = require('node:assert');
test('o guia tem as 18 passivas que a tier list usa', () => {
  const g = require('../dados/passivas.json').lista.map((x) => x.nome), t = require('../dados/tierlist.json');
  assert.equal(new Set(g).size, 18);
  for (const p of t.pokemon) for (const f of p.formas) if (f.pvp?.passiva) assert.ok(g.includes(f.pvp.passiva), f.pvp.passiva);
});
