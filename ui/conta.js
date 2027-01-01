// Conta em Coins: entende 1,5kk, 300 mil, 12 bi, 2 tri, + - x / parenteses e "- 15%". Usado na tela e nos testes.
const ESCALAS = { k: 1e3, mil: 1e3, kk: 1e6, m: 1e6, mi: 1e6, milhao: 1e6, milhoes: 1e6, kkk: 1e9, b: 1e9, bi: 1e9, bilhao: 1e9, bilhoes: 1e9, t: 1e12, tri: 1e12, trilhao: 1e12, trilhoes: 1e12 };
function lerNumero(s) {
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) return Number(s.replace(/\./g, '').replace(',', '.'));
  return /^\d+([.,]\d+)?$/.test(s) ? Number(s.replace(',', '.')) : NaN;
}
function calcular(texto) {
  const s = String(texto).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[×x*]/g, '*').replace(/[÷:]/g, '/').replace(/[−–]/g, '-').replace(/(\d)\s+(?=\d{3}(\D|$))/g, '$1');
  const pecas = s.match(/\d[\d.,]*|[a-z]+|[-+*/()%]|\S/g) ?? [];
  let i = 0;
  const erro = () => { throw new Error('conta'); };
  function valor() {
    const p = pecas[i++];
    if (p === '-') return { v: -valor().v };
    if (p === '+') return valor();
    if (p === '(') { const r = soma(); if (pecas[i++] !== ')') erro(); return { v: r }; }
    let v = lerNumero((p ?? '').replace(/[.,]$/, ''));
    if (Number.isNaN(v)) erro();
    while (/^[a-z]/.test(pecas[i] ?? '')) { const e = ESCALAS[pecas[i]]; if (!e) { if (['e', 'de', 'coins', 'coin'].includes(pecas[i])) { if (pecas[i] === 'e') break; i++; continue; } erro(); } v *= e; i++; }
    // "1 milhao e 500 mil"
    if (pecas[i] === 'e') { i++; v += valor().v; }
    if (pecas[i] === '%') { i++; return { v: v / 100, pct: true }; }
    return { v };
  }
  function produto() {
    let a = valor();
    while (pecas[i] === '*' || pecas[i] === '/') { const op = pecas[i++], b = valor(); a = { v: op === '*' ? a.v * b.v : a.v / b.v }; }
    return a;
  }
  function soma() {
    let a = produto().v;
    while (pecas[i] === '+' || pecas[i] === '-') { const op = pecas[i++], b = produto(), d = b.pct ? a * b.v : b.v; a = op === '+' ? a + d : a - d; }
    return a;
  }
  try {
    if (!pecas.length) return null;
    const v = soma();
    if (i < pecas.length || !Number.isFinite(v) || Math.abs(v) > 9e15) return null;
    return Number(v.toPrecision(15));
  } catch { return null; }
}
const NOMES = [[1e12, 'trilhão', 'trilhões'], [1e9, 'bilhão', 'bilhões'], [1e6, 'milhão', 'milhões'], [1e3, 'mil', 'mil']];
// 1.250.300 vira "1 milhão, 250 mil e 300".
function porExtenso(n) {
  let r = Math.floor(Math.abs(n)); const partes = [];
  for (const [e, um, mais] of NOMES) { const q = Math.floor(r / e); if (q) partes.push(e === 1e3 && q === 1 ? 'mil' : `${q.toLocaleString('pt-BR')} ${q === 1 ? um : mais}`); r %= e; }
  if (r || !partes.length) partes.push(String(r));
  return (n < 0 ? 'menos ' : '') + (partes.length > 1 ? `${partes.slice(0, -1).join(', ')} e ${partes.at(-1)}` : partes[0]);
}
const casas = (n, d = 2) => n.toLocaleString('pt-BR', { maximumFractionDigits: d });
function resumido(n) { const a = Math.abs(n), f = a >= 1e12 ? [1e12, 'tri'] : a >= 1e9 ? [1e9, 'bi'] : a >= 1e6 ? [1e6, 'mi'] : a >= 1e3 ? [1e3, 'mil'] : [1, '']; return `${casas(n / f[0], 3)} ${f[1]}`.trim(); }
// Preco do diamante por quantidade, da propria loja do jogo.
const unitarioDiamante = (q, faixas) => ((faixas ?? []).find((f) => q >= f.minimo)?.centavos ?? faixas?.at(-1)?.centavos ?? 44) / 100;
// Tudo passa por real: Gema = US$ 0,01; Diamante = preco da loja; Coins = o que ele anotou que 1 Gema vale.
function converter(n, de, t) {
  const gema = t.dolar ? t.dolar / 100 : null, r = { coins: null, gemas: null, diamantes: null, real: null, dolar: null };
  if (de === 'coins') r.gemas = t.coinsPorGema ? n / t.coinsPorGema : null;
  if (de === 'gemas') r.gemas = n;
  if (de === 'dolar') r.gemas = n * 100;
  if (de === 'real') r.gemas = gema ? n / gema : null;
  if (de === 'diamantes') { r.real = n * unitarioDiamante(n, t.faixas); r.gemas = gema ? r.real / gema : null; }
  if (r.gemas != null) { r.coins = t.coinsPorGema ? r.gemas * t.coinsPorGema : null; r.dolar = r.gemas / 100; r.real ??= gema ? r.gemas * gema : null; }
  if (de === 'real') r.real = n;
  if (r.real != null) { let q = r.real / unitarioDiamante(1, t.faixas); for (const f of t.faixas ?? []) { const x = r.real / (f.centavos / 100); if (x >= f.minimo) { q = x; break; } } r.diamantes = q; }
  r[de] = n;
  return r;
}
// Taxas do jogo, com o arredondamento dele: a queima sobe para o inteiro de cima. So pokemon em Gemas paga por faixa.
const FAIXAS_GEMA = [[500, 1300], [5000, 1000], [Infinity, 750]];
function queima(total, tipo) {
  const t = Math.floor(total); if (!(t > 0)) return 0;
  if (tipo !== 'pokemon-gemas') return Math.min(t, Math.ceil(t * 1500 / 10000));
  let piso = 0, soma = 0;
  for (const [ate, bp] of FAIXAS_GEMA) { const teto = Math.min(t, ate); if (teto <= piso) break; soma += (teto - piso) * bp; piso = teto; }
  return Math.min(t, Math.ceil(soma / 10000));
}
const sobra = (t, tipo) => Math.floor(Math.max(0, t)) - queima(t, tipo);
// Menor preco que deixa pelo menos "quero" na mao.
function anunciarPor(quero, tipo) { const q = Math.ceil(quero); if (!(q > 0)) return 0; let a = q, b = Math.ceil(q / 0.85) + 2; while (a < b) { const m = Math.floor((a + b) / 2); if (sobra(m, tipo) >= q) b = m; else a = m + 1; } return a; }
if (typeof module !== 'undefined') module.exports = { calcular, porExtenso, resumido, converter, queima, sobra, anunciarPor };
