const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { Cofre } = require('../cofre');

const nada = { proteger: (t) => Buffer.from(t), abrir: (b) => b.toString() };
function novo(t) {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'cofre-'));
  t.after(() => fs.rmSync(pasta, { recursive: true }));
  const relogio = { t: 1000 }, arquivo = path.join(pasta, 'c');
  return { arquivo, relogio, abrir: () => new Cofre(arquivo, nada, () => relogio.t) };
}

test('guarda, trava e reabre so com o PIN certo', (t) => {
  const { arquivo, abrir } = novo(t), a = abrir();
  assert.ok(a.criar('12').erro);
  assert.deepEqual(a.criar('0000'), {});
  a.guardar({ nome: 'Exemplo', entrar: 'email', email: 'a@example.com', senha: 'segredo-de-teste' });
  assert.ok(!('senha' in a.lista()[0]) && a.lista()[0].temSenha);
  assert.ok(!fs.readFileSync(arquivo, 'utf8').includes('segredo-de-teste'));
  a.travar();
  assert.equal(a.aberto, false);
  const b = abrir();
  assert.equal(b.abrir('1111').erro, 'PIN errado.');
  assert.deepEqual(b.abrir('0000'), {});
  const [c] = b.lista();
  b.guardar({ ...c, funcao: 'ouro', senha: '' });
  assert.equal(b.campo(c.id, 'senha'), 'segredo-de-teste');
  assert.ok(b.criar('2222').erro, 'nao pode trocar um cofre que ja existe');
});
test('trava depois de 5 erros, mesmo reabrindo o app', (t) => {
  const { relogio, abrir } = novo(t);
  abrir().criar('0000');
  for (let i = 0; i < 5; i++) abrir().abrir('9999');
  assert.match(abrir().abrir('0000').erro, /Espere 30/);
  relogio.t += 31_000;
  assert.deepEqual(abrir().abrir('0000'), {});
});
test('arquivo estragado nao vira cofre vazio', (t) => {
  const { arquivo, abrir } = novo(t);
  fs.writeFileSync(arquivo, 'xx');
  assert.match(abrir().abrir('0000').erro, /Não consegui ler/);
  assert.equal(fs.readFileSync(arquivo, 'utf8'), 'xx');
});
