const test = require('node:test'), assert = require('node:assert'), { montar } = require('../print');
test('o print junta as telas na posicao certa, corta o que sai e respeita a transparencia', () => {
  const cor = (n, v, a = 255) => Buffer.concat(Array.from({ length: n }, () => Buffer.from([v, v, v, a])));
  const base = { buf: cor(12, 100), w: 4, h: 3 }, r = montar(base, [{ buf: cor(4, 10), w: 2, h: 2, x: 3, y: 1 }, { buf: cor(2, 0, 0), w: 2, h: 1, x: 0, y: 0, vidro: true }, { buf: cor(1, 50, 128), w: 1, h: 1, x: 0, y: 2, vidro: true }]);
  const v = Array.from({ length: 12 }, (_, i) => r[i * 4]);
  assert.deepEqual(v, [100, 100, 100, 100, 100, 100, 100, 10, 100, 100, 100, 10].map((x, i) => (i === 8 ? 100 : x)));
  assert.equal(base.buf[0], 100);
});
