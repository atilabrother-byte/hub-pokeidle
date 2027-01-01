// Opcoes de tela: quantas contas aparecem e em que formato. So muda a aparencia da pagina do Multi, nada do jogo.
// Sem formato escolhido, vale o arranjo do proprio jogo.
const VAGAS = [1, 2, 3, 4];
const FORMAS = { 1: ['uma'], 2: ['lado', 'lateral', 'pilha'], 3: ['lado', 'lateral', 'meio', 'topo'], 4: ['grade', 'lateral', 'lado', 'topo'] };

function limpar(t) {
  if (!Object.hasOwn(FORMAS, t?.n)) return null;
  const ordem = [...new Set((Array.isArray(t.ordem) ? t.ordem : []).filter((v) => VAGAS.includes(v)))], tamanho = Math.round(Number(t.tamanho));
  return { n: Number(t.n), forma: FORMAS[t.n].includes(t.forma) ? t.forma : FORMAS[t.n][0], ordem: [...ordem, ...VAGAS.filter((v) => !ordem.includes(v))], tamanho: tamanho >= 50 && tamanho <= 80 ? tamanho : 68 };
}

const fr = (...n) => n.map((x) => `minmax(0,${x}fr)`).join(' ');
const iguais = (n) => fr(...Array(n).fill(1));
// Devolve as colunas, as linhas e a area de cada conta, com a grande em primeiro.
function grade({ n, forma, tamanho: g }, [grande, ...resto]) {
  const em = (linha, coluna, ateL = linha + 1, ateC = coluna + 1) => `${linha} / ${coluna} / ${ateL} / ${ateC}`, todas = [grande, ...resto].sort(), areas = {};
  if (forma === 'lado') { todas.forEach((v, i) => { areas[v] = em(1, i + 1); }); return { c: iguais(n), l: iguais(1), areas }; }
  if (forma === 'pilha') { todas.forEach((v, i) => { areas[v] = em(i + 1, 1); }); return { c: iguais(1), l: iguais(n), areas }; }
  if (forma === 'grade') { todas.forEach((v, i) => { areas[v] = em((i >> 1) + 1, (i % 2) + 1); }); return { c: iguais(2), l: iguais(2), areas }; }
  if (forma === 'meio') { areas[grande] = em(1, 2); areas[resto[0]] = em(1, 1); areas[resto[1]] = em(1, 3); return { c: fr((100 - g) / 2, g, (100 - g) / 2), l: iguais(1), areas }; }
  if (forma === 'lateral') { areas[grande] = em(1, 1, n); resto.forEach((v, i) => { areas[v] = em(i + 1, 2); }); return { c: fr(g, 100 - g), l: iguais(n - 1), areas }; }
  if (forma === 'topo') { areas[grande] = em(1, 1, 2, n); resto.forEach((v, i) => { areas[v] = em(2, i + 1); }); return { c: iguais(n - 1), l: fr(g, 100 - g), areas }; }
  return { c: iguais(1), l: iguais(1), areas: { [grande]: em(1, 1) } };
}
const visiveis = ({ n, ordem }, principal) => { const [p, ...r] = [principal, ...ordem.filter((v) => v !== principal)].slice(0, n); return [p, ...r.sort()]; };

// `folga` alterna entre 6 e 7 px: a pagina so refaz o encaixe das contas quando o palco muda de tamanho.
function estilo(t, folga) {
  if (!t) return `#mt-palco{padding-right:${folga}px!important}`;
  const regras = [`#mt-palco{padding-right:${folga}px!important}`, '.mt-arranjos{display:none!important}'];
  if (t.n < 4) regras.push('.mt-abas{display:flex!important}');
  for (const p of VAGAS) {
    // Com o botao de ampliar do jogo ligado, vale a tela do jogo.
    const palco = `#mt-palco:not(:has(>.ampliada)):has(>.mt-vaga:nth-child(${p}).principal)`, { c, l, areas } = grade(t, visiveis(t, p));
    regras.push(`${palco}{grid-template:${l} / ${c}!important}`);
    for (const v of VAGAS) regras.push(`${palco}>.mt-vaga:nth-child(${v}){${areas[v] ? `grid-area:${areas[v]}!important` : 'grid-area:1 / 1!important;visibility:hidden;pointer-events:none'}}`);
  }
  return regras.join('\n');
}

module.exports = { FORMAS, limpar, grade, visiveis, estilo };
