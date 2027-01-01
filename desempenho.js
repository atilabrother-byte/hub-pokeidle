'use strict';
// Contra quem a conta mais perde e mais vence. Vem do Tracker publico do proprio jogo; so se consulta com o painel aberto.
const API = 'https://pokeidle.io/tracker/api/jogador?nick=';
const ESPERA = 10 * 6e4;
const num = (v) => (Number.isFinite(v) ? v : 0), nome = (v) => String(v ?? '').slice(0, 40);

function resumir(j) {
  if (!j?.totais) return null;
  const rival = (x) => ({ nome: nome(x.nome), lutas: num(x.partidas), vence: num(x.winrate) * 100 });
  const meus = (j.pokemons ?? []).filter((x) => num(x.entradas) > 0).map((x) => ({ nome: nome(x.nome), lutas: num(x.entradas), vence: num(x.winrate) * 100, dano: num(x.fatiaDano) * 100, cai: num(x.mortes) / x.entradas * 100, abates: num(x.abatesPorEntrada) })).sort((a, b) => b.lutas - a.lutas).slice(0, 8);
  return { rank: j.rank ? { posicao: num(j.rank.posicao), pontos: num(j.rank.pontos), pico: num(j.rank.pico) } : null, lutas: num(j.totais.partidas), vence: j.totais.partidas ? num(j.totais.vitorias) / j.totais.partidas * 100 : null, perde: (j.counters ?? []).slice(0, 6).map(rival), ganha: (j.vitimas ?? []).slice(0, 6).map(rival), meus };
}

class Desempenho {
  constructor(buscar, api = API) { this.buscar = buscar; this.api = api; this.guardado = new Map(); }
  async ver(nick, agora = Date.now()) {
    const g = this.guardado.get(nick);
    if (g && agora - g.em < ESPERA) return g.dados;
    this.guardado.set(nick, { em: agora, dados: g?.dados ?? null }); // marca antes, para uma falha nao virar consulta sem parar
    try { const dados = resumir(await this.buscar(this.api + encodeURIComponent(nick))); if (dados) this.guardado.set(nick, { em: agora, dados: { ...dados, em: agora } }); } catch { /* fica o ultimo que leu */ }
    return this.guardado.get(nick).dados;
  }
}
module.exports = { Desempenho, resumir };
