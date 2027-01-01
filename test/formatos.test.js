const test = require('node:test'), assert = require('node:assert');
const { FORMAS, limpar, grade, visiveis, estilo } = require('../formatos');
test('formato errado volta ao do jogo ou ao primeiro da quantidade', () => {
  assert.equal(limpar(null), null); assert.equal(limpar({ n: 9 }), null); assert.equal(limpar({ n: 'constructor' }), null);
  assert.deepEqual(limpar({ n: 3, forma: 'grade', ordem: [3, 3, 9], tamanho: 999 }), { n: 3, forma: 'lado', ordem: [3, 1, 2, 4], tamanho: 68 });
});
test('cada formato mostra a quantidade certa, sem conta repetida nem por cima de outra', () => {
  for (const n of [1, 2, 3, 4]) for (const forma of FORMAS[n]) for (const p of [1, 2, 3, 4]) {
    const t = limpar({ n, forma }), { areas } = grade(t, visiveis(t, p)), casas = new Set();
    assert.equal(Object.keys(areas).length, n); assert.ok(areas[p]);
    for (const a of Object.values(areas)) { const [l, c, al, ac] = a.split(' / ').map(Number); for (let i = l; i < al; i++) for (let j = c; j < ac; j++) { assert.ok(!casas.has(`${i},${j}`), `${forma} ${n}`); casas.add(`${i},${j}`); } }
  }
});
test('conta escolhida por ultimo aparece', () => {
  assert.deepEqual(visiveis(limpar({ n: 2, ordem: [3, 2] }), 3), [3, 2]);
  assert.ok(!estilo(null, 6).includes('mt-vaga')); assert.ok(estilo(limpar({ n: 2 }), 7).includes('padding-right:7px'));
});
