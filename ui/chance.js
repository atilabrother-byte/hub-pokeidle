// Chance estimada de um time vencer outro, com o modelo de dados/chance-time.json (lutas reais do Tracker). Usado na tela e nos testes.
const nivelArena = (n) => (n <= 150 ? n : Math.round(150 * (n / 150) ** 0.45));
function criarChance(m) {
  // time: [{ nome, nivel (ja de arena), shiny }]. Devolve null se alguma especie nao esta no modelo.
  function preparar(time) {
    const ps = time.map((x) => { const e = m.especies[x.nome]; return e && { ...e, nivel: x.nivel, shiny: !!x.shiny, mega: /^Mega /.test(x.nome), v: x.nivel * (e.hp + 32) }; });
    if (!ps.length || ps.some((x) => !x)) return null;
    const v2 = ps.reduce((t, x) => t + x.v ** 2, 0), soma = (f) => ps.reduce((t, x) => t + f(x), 0);
    for (const x of ps) x.peso = x.v ** 2 / v2;
    return { ps, v: soma((x) => x.v), nivel: soma((x) => x.nivel), alc: soma((x) => x.alc), lnHp: soma((x) => Math.log(x.hp)), mega: soma((x) => x.mega && !x.shiny), shiny: soma((x) => x.shiny && !x.mega), megaShiny: soma((x) => x.mega && x.shiny), ef: soma((x) => x.ef), fortes: soma((x) => x.mega || x.shiny) };
  }
  const bate = (x, y) => Math.max(...x.t.map((t) => y.t.reduce((p, d) => p * (m.tabelaTipos[t]?.[d] ?? 1), 1)));
  function contra(a, b) {
    let tipo = 0;
    for (const x of a.ps) for (const y of b.ps) tipo += x.peso * y.peso * (Math.log(bate(x, y) + 1) - Math.log(bate(y, x) + 1));
    const w = m.pesos, z = w.vida * Math.log(a.v / b.v) + w.nivel * Math.log(a.nivel / b.nivel) + w.tipo * 5 * tipo + w.alcance * (a.alc - b.alc) + w.lnHpBase * (a.lnHp - b.lnHp) + w.mega * (a.mega - b.mega) + w.shiny * (a.shiny - b.shiny) + w.megaShiny * (a.megaShiny - b.megaShiny) + (a.ef - b.ef);
    return 100 / (1 + Math.exp(-z));
  }
  const prontos = new Map(m.faixas.map((f) => [f.id, { ...f, times: f.times.map((t) => ({ nomes: t.map((x) => x[0]), p: preparar(t.map(([nome, nivel, shiny]) => ({ nome, nivel, shiny }))) })).filter((t) => t.p) }]));
  // Contra uma faixa: media, e os times reais mais dificeis e mais faceis. semNumero: quase todos tem muito mais mega e shiny.
  function naFaixa(time, id) {
    const f = prontos.get(id), a = preparar(time);
    if (!f?.times.length || !a) return null;
    const res = f.times.map((t) => ({ nomes: t.nomes, chance: contra(a, t.p), dif: Math.abs(a.fortes - t.p.fortes) })), ordem = [...res].sort((x, y) => x.chance - y.chance);
    return { media: res.reduce((t, x) => t + x.chance, 0) / res.length, semNumero: res.filter((x) => x.dif >= 5).length > res.length / 2, aproximado: res.filter((x) => x.dif >= 3).length > res.length / 2, dificeis: ordem.slice(0, 3), faceis: ordem.slice(-3).reverse(), acerto: f.acerto, times: res.length };
  }
  return { preparar, contra, naFaixa, ids: [...prontos.keys()] };
}
if (typeof module !== 'undefined') module.exports = { nivelArena, criarChance };
