const test = require('node:test');
const assert = require('node:assert');
const { Paradas } = require('../paradas');
const c = (nick, jogando, atencao = false) => ({ nick, jogando, atencao });

test('avisa uma vez depois de 1 minuto e guarda o horario da volta', () => {
  const p = new Paradas();
  assert.equal(p.somar([c('a', false)], 0).length, 0);
  assert.equal(p.somar([c('a', false)], 60_000).length, 1);
  assert.equal(p.somar([c('a', false)], 90_000).length, 0);
  p.somar([c('a', true)], 120_000);
  assert.deepEqual(p.lista.map(({ nick, de, ate }) => ({ nick, de, ate })), [{ nick: 'a', de: 0, ate: 120_000 }]);
  p.somar([c('a', true)], 120_000 + 25 * 3_600_000);
  assert.equal(p.lista.length, 0);
});
test('soluco de segundos nao entra na lista', () => {
  const p = new Paradas();
  p.somar([c('a', false)], 0); p.somar([c('a', true)], 10_000);
  assert.equal(p.lista.length, 0);
});
test('so recarrega quando todas estao fora e nenhuma pede uma pessoa', () => {
  const p = new Paradas();
  p.somar([c('a', false), c('b', false)], 0);
  assert.equal(p.todasForaHa([c('a', false), c('b', false)], 9000), 9000);
  assert.equal(p.todasForaHa([c('a', false), c('b', true)], 9000), 0);
  assert.equal(p.todasForaHa([c('a', false), c('b', false, true)], 9000), 0);
});
