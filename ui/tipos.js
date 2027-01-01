// Tabela de tipos classica (18 tipos, com Fada) e a analise de uma equipe. Usado na tela e nos testes.
const TIPOS = ['Normal', 'Fogo', 'Água', 'Elétrico', 'Planta', 'Gelo', 'Lutador', 'Veneno', 'Terra', 'Voador', 'Psíquico', 'Inseto', 'Pedra', 'Fantasma', 'Dragão', 'Sombrio', 'Aço', 'Fada'];
// Quem ataca: [dobro em, metade em, nada em].
const ATAQUE = {
  Normal: ['', 'Pedra Aço', 'Fantasma'], Fogo: ['Planta Gelo Inseto Aço', 'Fogo Água Pedra Dragão', ''], 'Água': ['Fogo Terra Pedra', 'Água Planta Dragão', ''], 'Elétrico': ['Água Voador', 'Elétrico Planta Dragão', 'Terra'],
  Planta: ['Água Terra Pedra', 'Fogo Planta Veneno Voador Inseto Dragão Aço', ''], Gelo: ['Planta Terra Voador Dragão', 'Fogo Água Gelo Aço', ''], Lutador: ['Normal Gelo Pedra Sombrio Aço', 'Veneno Voador Psíquico Inseto Fada', 'Fantasma'], Veneno: ['Planta Fada', 'Veneno Terra Pedra Fantasma', 'Aço'],
  Terra: ['Fogo Elétrico Veneno Pedra Aço', 'Planta Inseto', 'Voador'], Voador: ['Planta Lutador Inseto', 'Elétrico Pedra Aço', ''], 'Psíquico': ['Lutador Veneno', 'Psíquico Aço', 'Sombrio'], Inseto: ['Planta Psíquico Sombrio', 'Fogo Lutador Veneno Voador Fantasma Aço Fada', ''],
  Pedra: ['Fogo Gelo Voador Inseto', 'Lutador Terra Aço', ''], Fantasma: ['Psíquico Fantasma', 'Sombrio', 'Normal'], 'Dragão': ['Dragão', 'Aço', 'Fada'], Sombrio: ['Psíquico Fantasma', 'Lutador Sombrio Fada', ''], 'Aço': ['Gelo Pedra Fada', 'Fogo Água Elétrico Aço', ''], Fada: ['Lutador Dragão Sombrio', 'Fogo Veneno Aço', ''],
};
const tem = (t, x) => t.split(' ').includes(x);
const contra = (ataque, defesa) => defesa.reduce((m, d) => m * (tem(ATAQUE[ataque][0], d) ? 2 : tem(ATAQUE[ataque][1], d) ? 0.5 : tem(ATAQUE[ataque][2], d) ? 0 : 1), 1);
// O melhor golpe do proprio tipo contra um alvo.
const melhorGolpe = (meus, alvo) => Math.max(...meus.map((t) => contra(t, alvo)));

// equipe: [{ nome, tipos }]. meta: [{ nome, tipos, uso }].
function analisar(equipe, meta = []) {
  const por = TIPOS.map((tipo) => {
    const sofre = equipe.filter((p) => contra(tipo, p.tipos) > 1), segura = equipe.filter((p) => contra(tipo, p.tipos) < 1), bate = equipe.filter((p) => melhorGolpe(p.tipos, [tipo]) > 1);
    return { tipo, sofre, segura, bate, dobro: sofre.filter((p) => contra(tipo, p.tipos) > 2) };
  });
  const maioria = Math.max(3, Math.ceil(equipe.length * 0.8));
  const fracos = por.filter((x) => x.sofre.length >= 2 && x.sofre.length > x.segura.length).sort((a, b) => b.sofre.length - b.segura.length - (a.sofre.length - a.segura.length) || b.dobro.length - a.dobro.length);
  const fortes = por.filter((x) => x.bate.length >= 2).sort((a, b) => b.bate.length - a.bate.length);
  const buracos = por.filter((x) => !x.bate.length);
  const sobras = fortes.filter((x) => x.bate.length >= maioria);
  const repetidos = TIPOS.map((t) => ({ tipo: t, quem: equipe.filter((p) => p.tipos.includes(t)) })).filter((x) => x.quem.length >= 3);
  const duelos = meta.map((m) => {
    const ganha = equipe.filter((p) => melhorGolpe(p.tipos, m.tipos) > 1 && melhorGolpe(m.tipos, p.tipos) <= 1), bate = equipe.filter((p) => melhorGolpe(p.tipos, m.tipos) > 1), perde = equipe.filter((p) => melhorGolpe(m.tipos, p.tipos) > 1);
    const saldo = ganha.length + (bate.length - ganha.length) * 0.5 - perde.length * 0.6; // quem apanha dobrado desconta
    return { ...m, ganha, bate, perde, nota: !equipe.length || saldo < 0 ? 0 : saldo >= 1 ? 2 : 1 };
  });
  const total = duelos.reduce((t, d) => t + d.uso, 0);
  return { por, fracos, fortes, buracos, sobras, repetidos, duelos, cobre: total ? duelos.reduce((t, d) => t + d.uso * d.nota / 2, 0) / total : 0 };
}
// Quem vence quem, so pelos tipos. Cada rival entra em todos os grupos que servem; a ordem e a dos rivais recebidos.
function confronto(meus, rivais) {
  const g = { forte: [['Bate quádruplo', '×4', []], ['Bate dobrado', '×2', []], ['Não sofre os golpes dele', '×0', []], ['Aguenta os golpes dele', '×0,5 ou menos', []]], fraco: [['Leva quádruplo', '×4', []], ['Leva dobrado', '×2', []], ['Não consegue ferir', '×0', []], ['Bate pela metade', '×0,5 ou menos', []]] };
  const por = (lista, ataque, defesa, r) => { if (ataque >= 4) lista[0][2].push(r); else if (ataque >= 2) lista[1][2].push(r); if (defesa === 0) lista[2][2].push(r); else if (defesa < 1) lista[3][2].push(r); };
  for (const r of rivais) { const bate = melhorGolpe(meus, r.tipos), leva = melhorGolpe(r.tipos, meus); por(g.forte, bate, leva, r); por(g.fraco, leva, bate, r); }
  return g;
}
// So tipagem: quanto a equipe responde ao meta, menos as fraquezas empilhadas e os buracos.
function notaDaEquipe(equipe, meta) {
  const a = analisar(equipe, meta);
  return a.cobre * 100 - a.fracos.reduce((t, x) => t + (x.sofre.length - x.segura.length) * 1.5 + x.dobro.length, 0) - a.buracos.length * 1.5 - a.repetidos.reduce((t, x) => t + (x.quem.length - 2) * 3, 0);
}
// As trocas que mais melhoram: uma por lugar, sem repetir quem entra.
function sugerir(equipe, candidatos, meta, quantas = 3) {
  const base = notaDaEquipe(equipe, meta), saida = [];
  for (const c of candidatos) {
    if (equipe.some((p) => p.nome === c.nome)) continue;
    let melhor = null;
    for (let i = 0; i < equipe.length; i++) { const nova = equipe.slice(); nova[i] = c; const ganho = notaDaEquipe(nova, meta) - base; if (!melhor || ganho > melhor.ganho) melhor = { ganho, sai: equipe[i], entra: c }; }
    if (melhor && melhor.ganho > 2) saida.push(melhor);
  }
  return saida.sort((a, b) => b.ganho + (b.entra.bonus ?? 0) - a.ganho - (a.entra.bonus ?? 0)).slice(0, quantas);
}
// Classe de alcance no PvP, com os nomes e os simbolos do jogo. A equipe do jogo escolheu a de algumas especies; nas outras ela sai dos status base.
const CLASSES = [[1, 'Lutador', '🗡️', 'corpo a corpo'], [2, 'Atirador', '2🏹', 'ataca a 2 casas'], [3, 'Especialista', '3🏹', 'ataca a 3 casas'], [4, 'Caster', '4🏹', 'ataca a 4 casas']];
function classeDe(nome, base, definidas) {
  const fixa = definidas?.[String(nome).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()];
  if (fixa) return fixa;
  if (!base) return null;
  const folga = base.spa - Math.max(base.atk, base.hp);
  return folga <= 0 ? 1 : folga < 25 ? 2 : folga < 50 ? 3 : 4;
}
if (typeof module !== 'undefined') module.exports = { TIPOS, ATAQUE, contra, melhorGolpe, analisar, sugerir, notaDaEquipe, confronto, CLASSES, classeDe };
