'use strict';
// Junta a janela e as telas por cima dela (jogo, lives, calculadora) numa imagem so. Cada camada: { buf (BGRA, alfa ja multiplicado), w, h, x, y } em pixels.
function montar(base, camadas) {
  const d = Buffer.from(base.buf);
  for (const c of camadas) {
    const x0 = Math.max(0, c.x), x1 = Math.min(base.w, c.x + c.w), y0 = Math.max(0, c.y), y1 = Math.min(base.h, c.y + c.h);
    if (x1 <= x0) continue;
    for (let y = y0; y < y1; y++) {
      let i = (y * base.w + x0) * 4, j = ((y - c.y) * c.w + x0 - c.x) * 4;
      if (!c.vidro) { c.buf.copy(d, i, j, j + (x1 - x0) * 4); continue; }
      for (let x = x0; x < x1; x++, i += 4, j += 4) {
        const a = 255 - c.buf[j + 3];
        for (let k = 0; k < 4; k++) d[i + k] = Math.min(255, c.buf[j + k] + Math.round(d[i + k] * a / 255));
      }
    }
  }
  return d;
}
module.exports = { montar };
