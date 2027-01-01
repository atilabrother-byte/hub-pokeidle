const test = require('node:test'), assert = require('node:assert');
const { calcular, porExtenso, resumido, converter } = require('../ui/conta');
test('entende os jeitos de escrever Coins', () => {
  for (const [t, v] of [['1,5kk', 1.5e6], ['1.5kk', 1.5e6], ['1.500.000', 1.5e6], ['300 mil', 3e5], ['12 bi / 3', 4e9], ['2 tri', 2e12], ['200kk - 15%', 1.7e8], ['10% ', 0.1], ['2x(3+4)', 14], ['1 milhão e 500 mil', 1.5e6], ['1 000 000', 1e6], ['56mi*0,85', 47600000], ['-5+2', -3]]) assert.equal(calcular(t), v, t);
  for (const t of ['', 'abc', '1++', '2 (3', '1/0', '5 xyz', '9999999 tri']) assert.equal(calcular(t), null, t);
});
test('escreve por extenso e resumido', () => {
  assert.equal(porExtenso(1250300), '1 milhão, 250 mil e 300'); assert.equal(porExtenso(1e12), '1 trilhão'); assert.equal(porExtenso(1000), 'mil'); assert.equal(porExtenso(0), '0');
  assert.equal(resumido(47600000), '47,6 mi');
});
test('converte com as cotacoes e deixa vazio o que nao da', () => {
  const t = { dolar: 5, coinsPorGema: 2e6, faixas: [{ minimo: 100, centavos: 40 }, { minimo: 1, centavos: 50 }] };
  const r = converter(1000, 'gemas', t); assert.deepEqual([r.coins, r.dolar, r.real, r.diamantes], [2e9, 10, 50, 125]);
  assert.equal(converter(10, 'diamantes', t).real, 5); assert.equal(converter(5e6, 'coins', { ...t, coinsPorGema: null }).gemas, null);
});
test('a queima arredonda como o jogo e segue a faixa do pokemon em Gemas', () => {
  const { queima, sobra, anunciarPor } = require('../ui/conta');
  assert.equal(sobra(100), 85); assert.equal(queima(101), 16); assert.equal(anunciarPor(85), 100);
  assert.equal(sobra(10000, 'pokemon-gemas'), 9110); assert.equal(sobra(10000, 'itens-gemas'), 8500); assert.equal(queima(0), 0);
  for (const t of ['coins', 'pokemon-gemas']) for (const q of [1, 7, 435, 4485, 4486, 9110, 47600000]) { const p = anunciarPor(q, t); assert.ok(sobra(p, t) >= q && sobra(p - 1, t) < q, `${t} ${q}`); }
});
