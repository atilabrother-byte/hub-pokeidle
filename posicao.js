'use strict';
// Posicao no ranking mundial da conta com mais pontos. Uma marca por hora, 60 dias, so neste computador.
const HORA = 36e5, GUARDA = 60 * 24 * HORA;
const inicioDoDia = (t) => new Date(t).setHours(0, 0, 0, 0);

class Posicao {
  constructor(dados) { this.contas = dados && typeof dados === 'object' ? dados : {}; this.mudou = false; }
  dados() { return this.contas; }
  somar(nick, rank, agora) {
    if (!nick || !(rank?.posicao > 0)) return;
    const c = (this.contas[nick] ??= { serie: [] });
    c.ultimo = { posicao: rank.posicao, pontos: rank.pontos, pico: rank.pico, em: agora };
    const fim = c.serie.at(-1), marca = [agora, rank.posicao, rank.pontos];
    if (fim && Math.floor(fim[0] / HORA) === Math.floor(agora / HORA)) c.serie[c.serie.length - 1] = marca; else c.serie.push(marca);
    c.serie = c.serie.filter((x) => agora - x[0] < GUARDA);
    this.mudou = true;
  }
  // virada: ultima vez que a tabela zerou. Comparar com antes dela pareceria queda.
  publico(nick, agora, virada) {
    const c = this.contas[nick];
    if (!c?.ultimo) return null;
    const desde = Math.max(inicioDoDia(agora), virada), antes = c.serie.findLast((x) => x[0] < desde && x[0] >= virada), base = antes ?? c.serie.find((x) => x[0] >= desde);
    return { nick, ...c.ultimo, subiu: base ? base[1] - c.ultimo.posicao : 0, serie: c.serie };
  }
}
module.exports = { Posicao };
