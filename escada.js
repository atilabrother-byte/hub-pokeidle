// Caminho ate o Challenger. Mestre, Grao Mestre e Challenger sao vagas: o corte e o PR de quem esta na ultima vaga.
// O Deck le os cortes da Tabela do PvP quando ela e aberta no jogo. A tabela zera todo sabado, entao cada corte vale para uma semana.
const { fimDaSemana } = require('./historico');
const DEGRAUS = [['bronze', 'Bronze', 0], ['prata', 'Prata', 300], ['ouro', 'Ouro', 600], ['platina', 'Platina', 900], ['diamante', 'Diamante', 1200], ['mestre', 'Mestre', null], ['graomestre', 'Grão Mestre', null], ['challenger', 'Challenger', null]];
const VAGAS = { mestre: 500, graomestre: 250, challenger: 100 };
// Medido na amostra do Tracker de 01/01/2027. So vale ate o Deck ler a Tabela pela primeira vez.
const INICIAL = { mestre: 5092, graomestre: 5200, challenger: 5334 };

class Escada {
  constructor(dados) { this.cortes = {}; for (const k in VAGAS) { const c = dados?.[k]; if (Number.isFinite(c?.pr) && Number.isFinite(c?.em)) this.cortes[k] = { pr: c.pr, em: c.em }; } this.mudou = false; }
  dados() { return this.cortes; }
  somar(contas, agora) {
    for (const { tabela } of contas) for (const [pos, pr] of tabela ?? []) for (const k in VAGAS) {
      if (pos !== VAGAS[k] || !(pr >= 1500)) continue;
      if (this.cortes[k]?.pr !== pr || agora - this.cortes[k].em > 6e5) { this.cortes[k] = { pr, em: agora }; this.mudou = true; }
    }
  }
  publico(agora) {
    const semana = fimDaSemana(agora);
    return DEGRAUS.map(([id, nome, pr]) => {
      if (pr != null) return { id, nome, pr };
      const c = this.cortes[id];
      return { id, nome, pr: c?.pr ?? INICIAL[id], em: c?.em ?? null, atual: !!c && fimDaSemana(c.em) === semana };
    });
  }
}
module.exports = { Escada };
