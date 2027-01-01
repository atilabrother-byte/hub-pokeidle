// Precos do Mercado da Comunidade: guarda o que o jogo mostra quando ele abre o Mercado ou a Mochila. Nao pede nada ao servidor.
const { diaDeBrasilia } = require('./agenda');
const MAX = 800, DIAS = 30, LETRAS = { K: 1e3, M: 1e6, B: 1e9, T: 1e12 };

// "1.250.000", "1,25M" ou a dica "1.250.000 por unidade, em media". O traco quer dizer sem oferta.
function valor(texto) {
  const m = /(\d[\d.\u00a0]*(?:,\d+)?)\s*([KMBT])?(?![a-z])/i.exec(String(texto ?? ''));
  if (!m) return null;
  const n = Number(m[1].replace(/[.\u00a0]/g, '').replace(',', '.')) * (LETRAS[m[2]?.toUpperCase()] ?? 1);
  return Number.isFinite(n) && n > 0 ? n : null;
}
// O jogo escreve "img:/img/..." ou "img:site/assets/...". Outros formatos ficam sem figura.
function figura(ico) {
  const c = /^(?:img:)?(\/img\/[\w./-]+|site\/assets\/[\w./-]+)$/.exec(String(ico ?? ''))?.[1];
  return !c || c.includes('..') ? '' : c.startsWith('/') ? c : `/assets/${c}`;
}

class Precos {
  constructor(d) { this.itens = new Map(Array.isArray(d?.itens) ? d.itens.filter((x) => typeof x?.nome === 'string' && typeof x.tipo === 'string').map((x) => [`${x.tipo} ${x.nome}`, x]) : []); this.mudou = false; }
  dados() { return { itens: [...this.itens.values()] }; }

  somar(contas, agora) {
    for (const c of contas) for (const v of c.precos ?? []) {
      const coins = valor(v.coins), gemas = valor(v.gemas), nome = String(v.nome ?? '').trim().slice(0, 60);
      if (!nome || (coins == null && gemas == null)) continue;
      const tipo = v.tipo === 'pokemon' ? 'pokemon' : 'item', qual = v.media ? 'media' : 'menor', chave = `${tipo} ${nome}`;
      const x = this.itens.get(chave) ?? { nome, tipo }, velho = x[qual];
      if (velho && velho.coins === coins && velho.gemas === gemas && agora - velho.em < 60_000) continue;
      const ico = figura(v.ico); if (ico) x.ico = ico;
      if (v.id) x.id = Number(v.id) || undefined;
      x[qual] = { coins, gemas, em: agora };
      if (coins != null) {
        const dia = diaDeBrasilia(agora), campo = qual === 'media' ? 1 : 2, dias = (x.dias ??= []);
        let h = dias.at(-1); if (h?.[0] !== dia) { h = [dia, null, null]; dias.push(h); }
        h[campo] = coins; x.dias = dias.slice(-DIAS);
      }
      this.itens.set(chave, x); this.mudou = true;
    }
    if (this.itens.size > MAX) { const t = (x) => Math.max(x.menor?.em ?? 0, x.media?.em ?? 0); for (const [k] of [...this.itens].sort((a, b) => t(a[1]) - t(b[1])).slice(0, this.itens.size - MAX)) this.itens.delete(k); }
  }

  // Quanto vale 1 Gema em Coins, pelos itens vendidos nas duas moedas. A mediana ignora os precos fora da curva.
  coinsPorGema() {
    const razoes = [], em = [];
    for (const x of this.itens.values()) if (x.tipo === 'item' && x.media?.coins && x.media?.gemas) { razoes.push(x.media.coins / x.media.gemas); em.push(x.media.em); }
    if (razoes.length < 3) return null;
    razoes.sort((a, b) => a - b);
    return { valor: Number(razoes[Math.floor(razoes.length / 2)].toPrecision(3)), itens: razoes.length, em: Math.max(...em) };
  }
  publico() { return [...this.itens.values()]; }
}
module.exports = { Precos, valor };
