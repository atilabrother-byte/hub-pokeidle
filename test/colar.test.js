const test = require('node:test');
const assert = require('node:assert');
const { separar } = require('../colar');

const TEXTO = `Contas:

01 Principal:
- e-mail: um@example.com
- ContaUm
- acesso pelo google

02 Secundária: foco em ouro
- e-mail: dois@example.com
- ContaDois
- 12345678@Xy

04 Quarta: 
- e-mail: quatro@example.com
- ContaQuatro
- 12345678@Xy

Oi, tem essas informações aqui. A senha do PIN é 0000, e o acesso é meu.`;
const esperado = [
  { nome: 'ContaUm', funcao: 'Principal', entrar: 'google', email: 'um@example.com', senha: '' },
  { nome: 'ContaDois', funcao: 'Secundária, foco em ouro', entrar: 'email', email: 'dois@example.com', senha: '12345678@Xy' },
  { nome: 'ContaQuatro', funcao: 'Quarta', entrar: 'email', email: 'quatro@example.com', senha: '12345678@Xy' },
];
test('separa a mensagem', () => assert.deepEqual(separar(TEXTO), esperado));
test('sem marcadores, como sai ao copiar do chat', () => assert.deepEqual(separar(TEXTO.replace(/^- /gm, '').replace(/\n/g, '\r\n')), esperado));
test('com rotulos e texto sem contas', () => {
  assert.equal(separar('1. Ouro\nsenha: a b c\nnome: Fulano')[0].senha, 'a b c');
  assert.deepEqual(separar('nada aqui'), []);
});
