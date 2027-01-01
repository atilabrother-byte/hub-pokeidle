const test = require('node:test'), assert = require('node:assert/strict');
const { novoAtalho } = require('../atalho');
test('atalho: troca so o do Deck e uma vez', () => {
  const exe = 'C:\\P\\hub-pokeidle\\Deck Pokeidle.exe', ico = 'C:\\D\\deck-master.ico';
  const d = novoAtalho({ target: exe.toLowerCase(), icon: exe, iconIndex: 0, appUserModelId: 'app.x' }, exe, ico);
  assert.deepEqual(d, { target: exe, icon: ico, iconIndex: 0, appUserModelId: 'app.x' });
  assert.equal(novoAtalho(d, exe, ico), null);
  assert.equal(novoAtalho({ target: 'C:\\Spotify.exe', icon: '' }, exe, ico), null);
  assert.equal(novoAtalho({ target: 'C:\\P\\hub-pokeidle\\Hub Pokeidle.exe' }, exe, ico).target, exe);
});
