const test = require('node:test');
const assert = require('node:assert');
const { metaDe, tempoAte, Ritmo, inteiro, lerXp, xpAte, xpDoNivel } = require('../leitura');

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
  assert.equal(s.meta.meta, 150);
  assert.ok(Math.abs(s.meta.tempo / 3_600_000 - (xpDoNivel(149) - 10000) / 60000) < 1e-6);
});
test('conta fora do jogo nao quebra', () => assert.equal(new Ritmo().somar({ jogando: false, nick: '' }, 0).nivel, null));
test('metas com o Boost dos Atrasados', () => {
  assert.equal(metaDe(100, null), 150);
  assert.equal(metaDe(1820, 5799), 3000);
  assert.equal(metaDe(3100, 5799), 5799);
  assert.equal(metaDe(3100, 5799, 4000), 4000);
  assert.equal(metaDe(400, null), null);
  const h = (ms) => ms / 3_600_000, r = 1e11;
  const ate3000 = h(tempoAte(3000, 2000, xpAte(2000), r, 5799));
  assert.ok(Math.abs(ate3000 - (xpAte(3000) - xpAte(2000)) / r) < 1e-6);
  assert.ok(Math.abs(h(tempoAte(5799, 2000, xpAte(2000), r, 5799)) - ate3000 - (xpAte(5799) - xpAte(3000)) / (r / 50)) < 1e-6, 'depois do 3.000 o ritmo cai 50 vezes');
  assert.ok(Math.abs(h(tempoAte(5799, 3100, xpAte(3100), r, 5799)) - (xpAte(5799) - xpAte(3100)) / r) < 1e-6);
});
test('le o alvo do Boost e o PvP', () => {
  const s = new Ritmo().somar({ jogando: true, nick: 'a', nivel: '1.820', coins: '1', boostTexto: '→ nv 5.799', pvp: { liga: 'Bronze II', pr: '165', relogio: '', urgente: false } }, 0);
  assert.equal(s.boost, 5799); assert.equal(s.pvp.pr, 165); assert.equal(s.meta.meta, 3000); assert.equal(s.alvo.meta, 5799);
});
