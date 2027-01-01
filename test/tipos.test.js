const test = require('node:test'), assert = require('node:assert');
const { TIPOS, ATAQUE, contra, analisar, sugerir } = require('../ui/tipos');
test('tabela de tipos completa e com os valores conhecidos', () => {
  for (const t of TIPOS) for (const l of ATAQUE[t]) for (const x of l.split(' ').filter(Boolean)) assert.ok(TIPOS.includes(x), `${t}: ${x}`);
  // 51 super efetivos, 61 pouco efetivos e 8 imunidades na tabela da geracao 6 em diante.
  assert.deepEqual([0, 1, 2].map((i) => TIPOS.reduce((t, k) => t + ATAQUE[k][i].split(' ').filter(Boolean).length, 0)), [51, 61, 8]);
  assert.equal(contra('Água', ['Pedra', 'Terra']), 4); assert.equal(contra('Elétrico', ['Água', 'Terra']), 0); assert.equal(contra('Gelo', ['Dragão', 'Voador']), 4);
});
test('time so de agua: sobra contra fogo, falta cobrir agua, fraco a planta', () => {
  const agua = ['Blastoise', 'Vaporeon', 'Feraligatr', 'Milotic', 'Floatzel'].map((nome) => ({ nome, tipos: ['Água'] })), meta = [{ nome: 'Charizard', tipos: ['Fogo', 'Voador'], uso: 58 }, { nome: 'Venusaur', tipos: ['Planta', 'Veneno'], uso: 29 }];
  const a = analisar(agua, meta);
  assert.ok(a.sobras.some((x) => x.tipo === 'Fogo')); assert.deepEqual(a.fracos.map((x) => x.tipo).sort(), ['Elétrico', 'Planta']); assert.ok(a.buracos.some((x) => x.tipo === 'Água')); assert.equal(a.repetidos[0].quem.length, 5); assert.deepEqual(a.duelos.map((d) => d.nota), [2, 0]);
  const s = sugerir(agua, [{ nome: 'Magmortar', tipos: ['Fogo'] }, { nome: 'Lapras', tipos: ['Água', 'Gelo'] }, { nome: 'Poliwrath', tipos: ['Água'] }], meta);
  assert.ok(s.length); assert.ok(!s.some((x) => x.entra.nome === 'Poliwrath'));
  assert.equal(analisar([], meta).cobre, 0);
});
test('classe: a escolhida pelo jogo vale mais que a conta dos status', () => {
  const { classeDe } = require('../ui/tipos'), def = require('../dados/classes.json').classes, b = (hp, atk, spa) => ({ hp, atk, spa });
  assert.equal(classeDe('Lapras', b(130, 85, 85), def), 2); assert.equal(classeDe('Jynx', b(65, 50, 115), def), 3); assert.equal(classeDe('Blastoise', b(79, 83, 85), def), 2);
  assert.equal(classeDe('Rampardos', b(97, 165, 65), def), 1); assert.equal(classeDe('X', b(60, 60, 110), def), 4); assert.equal(classeDe('X', null, def), null);
});
test('confronto: cada rival cai nos grupos certos', () => {
  const { confronto } = require('../ui/tipos'), r = (nome, ...tipos) => ({ nome, tipos }), n = (g) => g.map((x) => x[2].map((y) => y.nome).join());
  const g = confronto(['Água', 'Terra'], [r('Charizard', 'Fogo', 'Voador'), r('Venusaur', 'Planta', 'Veneno'), r('Raichu', 'Elétrico'), r('Golem', 'Pedra', 'Terra')]);
  assert.deepEqual(n(g.forte), ['Golem', 'Charizard,Raichu', 'Raichu', '']);
  assert.deepEqual(n(g.fraco), ['Venusaur', '', '', '']);
});
