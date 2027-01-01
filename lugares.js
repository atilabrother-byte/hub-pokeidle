// Onde cada hunt fica no mapa de cada regiao. Kanto, Johto, Outland e parte de Hoenn vem de um arquivo publico do jogo;
// o resto o Deck aprende lendo a janela Mapa, quando ele a abre.
const { chave } = require('./arte');
const REGIOES = { kanto: 'Kanto', johto: 'Johto', hoenn: 'Hoenn', sinnoh: 'Sinnoh', unova: 'Unova', kalos: 'Kalos', alola: 'Alola', galar: 'Galar', paldea: 'Paldea', outland: 'Outland' };
const TAMANHO = { kanto: [1788, 3364], outland: [642, 593], orre: [719, 666] };

// Posicao em fracao da imagem, para valer em qualquer zoom. Kanto e Johto dividem a mesma imagem.
function lerMarcadores(json) {
  const saida = {};
  for (const h of json?.hunts ?? []) {
    const t = TAMANHO[h.area], [x, y] = h.pixel ?? [], nome = chave(h.name ?? h.nome).replace(/^nidoranfe$/, 'nidoran female').replace(/^nidoranma$/, 'nidoran male');
    if (!t || !(x >= 0 && x <= t[0] && y >= 0 && y <= t[1]) || !nome) continue;
    // O nivel deste arquivo so bate com o jogo em Kanto e na Outland.
    for (const r of h.area === 'kanto' ? ['Kanto', 'Johto'] : h.area === 'outland' ? ['Outland'] : ['Hoenn']) (saida[r] ??= {})[nome] = [x / t[0], y / t[1], r === 'Kanto' || r === 'Outland' ? h.level || null : null];
  }
  return saida;
}

class Lugares {
  constructor(dados) { this.vistos = dados?.vistos ?? {}; this.site = {}; this.mudou = false; }

  somar(contas) {
    for (const { mapa } of contas) {
      const r = REGIOES[mapa?.regiao];
      if (!r) continue;
      const aqui = (this.vistos[r] ??= {});
      for (const m of mapa.pontos) {
        const k = chave(m.nome);
        if (!k || aqui[k] || !(m.x > 0 && m.x < 1 && m.y > 0 && m.y < 1) || Object.keys(aqui).length > 400) continue;
        aqui[k] = [+m.x.toFixed(4), +m.y.toFixed(4), m.nivel || null];
        this.mudou = true;
      }
    }
  }

  publico() { const s = {}; for (const r of Object.values(REGIOES)) s[r] = { ...this.site[r], ...this.vistos[r] }; return s; }
  dados() { return { vistos: this.vistos }; }
}
module.exports = { Lugares, lerMarcadores };
