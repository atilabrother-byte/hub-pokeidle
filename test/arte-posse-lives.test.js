const test = require('node:test');
const assert = require('node:assert');
const { juntarCatalogos, lerManifesto, chave } = require('../arte');
const { Posse, limpar } = require('../posse');
const { numeroDe, canalDe, canalAgora, resgate, Lives } = require('../lives');

test('figura: o catalogo novo vale mais, e a mega sai do indice', () => {
  const d = juntarCatalogos({ atlas: { slots: { 60009: [8, 0] }, image: '/assets/x.webp', cols: 16, rows: 2 }, lab: { patches: [] }, catalogos: [{ creatures: [{ pokeId: 9, name: 'Blastoise', looktype: 33 }] }],
    indice: { outfits: { 60009: { manifest: '/assets-packs/a.json', kind: 'pokemon', name: 'blastoise' }, 70: { manifest: '/assets-packs/b.json', name: 'mega_swampert', kind: 'pokemon' } } } });
  assert.equal(d.figura.blastoise, 60009);
  assert.equal(d.figura[chave('Mega Swampert')], 70);
  assert.deepEqual(d.casas, { 60009: [8, 0] });
  assert.equal(lerManifesto({ categories: { a: { pages: [{ image: '/assets-packs/i.webp', width: 200, height: 66 }] } }, assets: { '/x/1_1_1_3.png': { width: 64, frames: [{ page: 0, x: 2, y: 2 }] } } }).url, 'https://pokeidle.io/assets/asset-packs/i.webp');
  assert.equal(lerManifesto({}), null);
});

test('posse: equipe troca, pagina parcial so soma, e a mao fica', () => {
  const p = new Posse();
  const time = (...l) => ({ nick: 'A', jogando: true, time: l });
  p.somar([time({ id: '1', nome: 'Tyranitar', nivel: 50, nota: 2.3 }, { id: '2', nome: 'Jynx', nivel: 9 })]);
  p.somar([time({ id: '1', nome: 'Tyranitar', nivel: 51 })]);
  assert.deepEqual(Object.keys(p.lista()), ['tyranitar']);
  p.somar([{ ...time(), guardados: { lado: 'colecao', completo: false, lista: [{ id: '7', nome: '✨ Shiny Gible', nivel: 1 }] } }]);
  p.somar([{ ...time(), guardados: { lado: 'colecao', completo: false, lista: [{ id: '8', nome: 'Oddish', nivel: 1 }] } }]);
  assert.ok(p.lista().gible && p.lista().oddish);
  p.somar([{ ...time(), guardados: { lado: 'colecao', completo: true, lista: [{ id: '8', nome: 'Oddish', nivel: 1 }] } }]);
  assert.ok(!p.lista().gible);
  p.marcar('A', 'Lapras', true);
  assert.deepEqual(p.lista().lapras, [{ nick: 'A', mao: true }]);
  assert.equal(limpar('Blastoise+2'), 'Blastoise');
});

test('lives: pontos, canal e hora de resgatar', () => {
  assert.deepEqual(['1.234', '1,2 mil', '12.5K', 'Entrar', ''].map(numeroDe), [1234, 1200, 12500, null, null]);
  assert.deepEqual(['https://www.twitch.tv/Fulano?x=1', '@fulano', 'kick.com/a_b', 'a b', 'https://mal.com/x'].map(canalDe), ['fulano', 'fulano', 'a_b', null, null]);
  assert.equal(resgate('Twitch', 299, 0, 1000).hora, false);
  assert.equal(resgate('Twitch', 650, 0, 1000).horas, 2);
  assert.equal(resgate('Kick', 200, 1000 + 36e5, 1000).hora, false);
});

test('lives: descobre o canal pelo endereco da tela', () => {
  assert.deepEqual(['https://www.twitch.tv/fulano', 'https://kick.com/Beltrano/videos', 'https://www.twitch.tv/', 'https://www.twitch.tv/directory/following', 'https://kick.com/browse'].map(canalAgora), ['fulano', 'beltrano', null, null, null]);
});
test('lives: avisa uma vez, e nunca clica', async () => {
  const avisos = [], rodou = [];
  const c = { setAudioMuted() {}, setWindowOpenHandler() {}, on() {}, loadURL: async () => {}, isDestroyed: () => false, isLoading: () => false, getURL: () => 'https://www.twitch.tv/fulano', executeJavaScriptInIsolatedWorld: async (_m, [{ code }]) => { rodou.push(code); return { logado: true, aoVivo: true, pontos: '400', bau: true }; } };
  const l = new Lives({ ver: () => ({ webContents: c }), guardar: { ler: () => null, gravar() {} }, mudou() {}, aviso: (t) => avisos.push(t), fora() {} });
  assert.deepEqual(l.ligar('Twitch', 'fulano'), {});
  await l.ler([], 1e12); await l.ler([], 1e12 + 5000);
  assert.deepEqual(avisos, ['Dá para resgatar na Twitch']);
  assert.ok(rodou.every((x) => !/\.click\(|dispatchEvent|fetch\(/.test(x)));
  assert.equal(l.publico([]).Twitch.pontos, 400);
  assert.equal(l.publico([]).Twitch.canal, 'fulano');
});
test('boneco: quadro que nao e quadrado guarda largura e altura', () => {
  const m = lerManifesto({ categories: { a: { pages: [{ image: '/assets-packs/i.webp', width: 200, height: 66 }] } }, assets: { '/x/1_1_1_3.png': { width: 32, height: 64, frames: [{ page: 0, x: 2, y: 2 }] } } });
  assert.equal(m.lado, 32); assert.equal(m.alto, 64);
});
