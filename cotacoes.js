// Cotacoes da calculadora: dolar do Banco Central e preco do Diamante na loja do jogo. Guarda a ultima lida, com a data.
const DIA = 864e5, VALE_MS = 6 * 36e5;
const mdy = (t) => { const d = new Date(t); return `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}-${d.getFullYear()}`; };
const PTAX = (agora) => `https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/CotacaoDolarPeriodo(dataInicial=@i,dataFinalCotacao=@f)?@i='${mdy(agora - 10 * DIA)}'&@f='${mdy(agora)}'&$top=1&$orderby=dataHoraCotacao%20desc&$format=json`;
const LOJA = 'https://pokeidle.io/diamantes/precos';

class Cotacoes {
  constructor(d, buscar) { this.dolar = d?.dolar ?? null; this.faixas = d?.faixas ?? null; this.gema = d?.gema ?? null; this.buscar = buscar; this.tentou = 0; }
  dados() { const { dolar, faixas, gema } = this; return { dolar, faixas, gema }; }
  async atualizar(agora) {
    if (agora - this.tentou < VALE_MS && this.dolar && this.faixas) return false;
    this.tentou = agora;
    const [d, l] = await Promise.allSettled([this.buscar(PTAX(agora)), this.buscar(LOJA)]);
    const v = d.value?.value?.[0];
    if (v?.cotacaoVenda > 1 && v.cotacaoVenda < 50) this.dolar = { valor: v.cotacaoVenda, em: Date.parse(`${String(v.dataHoraCotacao).slice(0, 10)}T15:00:00Z`) || agora, fonte: 'Banco Central' };
    const f = (l.value?.faixas ?? []).map((x) => ({ minimo: Number(x.minimo ?? x.min ?? x.de), centavos: Number(x.centavosUnidade ?? x.centavos) })).filter((x) => x.minimo >= 0 && x.centavos > 0);
    const base = Number(l.value?.centavosUnidade);
    if (base > 0) f.push({ minimo: 0, centavos: base });
    if (f.length) this.faixas = { lista: f.sort((a, b) => b.minimo - a.minimo).filter((x, i, t) => t.findIndex((y) => y.minimo === x.minimo) === i), em: agora };
    return true;
  }
  // O que ele digitar vale ate ele trocar; vazio volta para a cotacao lida.
  digitar(qual, n, agora) {
    const v = Number(n);
    if (qual === 'gema') this.gema = v > 0 && v < 1e12 ? { valor: v, em: agora } : null;
    if (qual === 'dolar' && v > 1 && v < 50) this.dolar = { valor: v, em: agora, fonte: 'digitado por você' };
    if (qual === 'dolar' && !(v > 0)) { this.dolar = null; this.tentou = 0; }
  }
}
module.exports = { Cotacoes };
