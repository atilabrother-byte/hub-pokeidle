const test = require('node:test');
const assert = require('node:assert');
const { Ritmo, inteiro, lerXp, xpAte, xpDoNivel } = require('../leitura');

test('formula de XP confere com a barra do jogo', () => assert.equal(xpDoNivel(108), 567200));
test('numeros', () => {
  assert.equal(inteiro('985.515'), 985515);
  assert.equal(inteiro('—'), null);
  assert.equal(inteiro('1,2 mi'), null);
});
test('dica da barra de XP, em portugues e ingles', () => {
  assert.equal(lerXp('Faltam 243.138 xp para o nível 109 (324.062 / 567.200 xp)', 108).total, xpAte(108) + 324062);
  assert.equal(lerXp('243,138 xp to level 109 (324,062 / 567,200 xp)', 108).dentro, 324062);
  assert.equal(lerXp('', 108), null);
  assert.equal(lerXp('Faltam 1 xp para o nível 109 (1 / 2 xp)', 108).total, null);
});
test('ritmo e tempo ate o 150', () => {
  const r = new Ritmo();
  const c = (dentro, coins) => ({ jogando: true, nick: 'a', nivel: '149', coins: String(coins), xpDica: `(${dentro} / ${xpDoNivel(149)} xp)` });
  assert.equal(r.somar(c(0, 1000), 0).xpHora, null);
  const s = r.somar(c(10000, 900), 600_000);
  assert.equal(s.xpHora, 60000);
  assert.equal(s.coinsHora, -600);
  assert.ok(Math.abs(s.ate150 / 3_600_000 - (xpDoNivel(149) - 10000) / 60000) < 1e-6);
});
test('conta fora do jogo nao quebra', () => assert.equal(new Ritmo().somar({ jogando: false, nick: '' }, 0).nivel, null));
