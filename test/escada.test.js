const test = require('node:test'), assert = require('node:assert');
const { Escada } = require('../escada');
const DIA = 864e5, sexta = Date.parse('2027-01-01T20:00:00Z');
test('aprende o corte das vagas e o dado vence na virada de sabado', () => {
  const e = new Escada({ mestre: { pr: 'x' } }), ch = (t) => e.publico(t).at(-1);
  assert.deepEqual([ch(sexta).pr, ch(sexta).em, ch(sexta).atual], [5334, null, false]);
  e.somar([{ tabela: [[99, 5600], [100, 5510], [101, 5500]] }, {}], sexta);
  assert.ok(e.mudou); assert.equal(ch(sexta).pr, 5510); assert.ok(ch(sexta).atual); assert.ok(!ch(sexta + 3 * DIA).atual);
  e.mudou = false; e.somar([{ tabela: [[100, 5510], [250, 20]] }], sexta + 1000); assert.equal(e.mudou, false);
  assert.equal(new Escada(JSON.parse(JSON.stringify(e.dados()))).publico(sexta).at(-1).pr, 5510);
});
