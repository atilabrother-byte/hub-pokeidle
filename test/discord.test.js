const test = require('node:test');
const assert = require('node:assert');
const { Discord } = require('../discord');
const LINK = `https://discord.com/api/webhooks/123456789012345678/${'x'.repeat(68)}`;
function novo(status) {
  const saidas = [], relogio = { t: 1e6 }, g = { v: '' };
  const d = new Discord({ ler: () => g.v, gravar: (l) => { g.v = l; }, apagar: () => { g.v = ''; } }, async (url, o) => { saidas.push([url, JSON.parse(o.body)]); const s = status.shift() ?? 204; if (s === 'x') throw new Error(); return { status: s }; }, () => relogio.t);
  return { d, saidas, relogio, g };
}
test('so aceita link do Discord e testa antes de guardar', async () => {
  const { d, saidas, g } = novo([404]);
  for (const l of ['', 'http://discord.com/api/webhooks/1/x', LINK.replace('discord.com', 'discord.com.mau.io'), `${LINK}?x=1`]) assert.ok((await d.ligar(l)).erro);
  assert.equal(saidas.length, 0);
  assert.ok((await d.ligar(LINK)).erro); assert.equal(g.v, '');
  assert.deepEqual(await d.ligar(LINK), {}); assert.equal(g.v, LINK);
});
test('sem internet guarda e tenta de novo; so vai nome e motivo', async () => {
  const { d, saidas, relogio } = novo([204, 'x', 204]);
  await d.ligar(LINK);
  d.parou('conta', 'motivo'); await d.andar(); assert.equal(d.fila.length, 1);
  await d.andar(); assert.equal(saidas.length, 2, 'espera 1 minuto');
  relogio.t += 61_000; await d.andar();
  assert.equal(d.fila.length, 0);
  assert.equal(saidas[2][1].content, '**conta** parou: motivo');
  assert.deepEqual(saidas[2][1].allowed_mentions, { parse: [] });
});
test('webhook apagado desliga; desligado nao envia', async () => {
  const { d, saidas, g } = novo([204, 404]);
  await d.ligar(LINK); d.parou('a', 'b'); await d.andar();
  assert.equal(d.ligado, false); assert.equal(g.v, '');
  d.parou('a', 'b'); await d.andar(); assert.equal(saidas.length, 2);
});
