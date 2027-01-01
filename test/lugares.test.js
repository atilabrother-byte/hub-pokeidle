const test = require('node:test'), assert = require('node:assert');
const { Lugares, lerMarcadores } = require('../lugares');
test('le o arquivo do jogo e ignora ponto fora da imagem', () => {
  const s = lerMarcadores({ hunts: [{ name: 'Oddish', area: 'kanto', pixel: [894, 1682], level: 1 }, { name: 'Nidoranfe', area: 'kanto', pixel: [10, 10] }, { name: 'Treecko', area: 'orre', pixel: [5000, 1] }] });
  assert.deepEqual(s.Kanto.oddish, [0.5, 0.5, 1]); assert.ok(s.Johto['nidoran female']); assert.equal(s.Hoenn, undefined);
});
test('aprende do Mapa aberto e guarda so uma vez', () => {
  const l = new Lugares(null), c = [{ mapa: { regiao: 'sinnoh', pontos: [{ nome: 'Gible', x: 0.25, y: 0.5, nivel: 1000 }, { nome: 'Ruim', x: NaN, y: 2 }] } }, {}];
  l.somar(c); assert.ok(l.mudou); assert.deepEqual(l.publico().Sinnoh, { gible: [0.25, 0.5, 1000] });
  l.mudou = false; l.somar(c); assert.equal(l.mudou, false);
  assert.deepEqual(new Lugares(l.dados()).publico().Sinnoh.gible, [0.25, 0.5, 1000]);
});
