// Horarios fixos do jogo, sempre em Brasilia. So mostra e avisa; quem se inscreve e o jogador.
const { fimDaSemana } = require('./historico');
const MIN = 60_000, H = 60 * MIN, DIA = 24 * H, BRASILIA = -3 * H;

// Proxima vez de um dia da semana (0 = domingo; null = todo dia) e hora de Brasilia.
function proxima(agora, dia, hora) {
  const d = new Date(agora + BRASILIA);
  const quando = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), hora) - BRASILIA;
  const falta = dia === null ? 0 : (dia - d.getUTCDay() + 7) % 7;
  const t = quando + falta * DIA;
  return t > agora ? t : t + (dia === null ? DIA : 7 * DIA);
}

function agenda(agora) {
  return [
    { nome: 'Tipo do dia muda', quando: proxima(agora, null, 18) },
    { nome: 'Ranqueada e Top Catch fecham', quando: fimDaSemana(agora) - MIN },
    { nome: 'Fim da inscrição na Raid', quando: proxima(agora, 1, 16), inscricao: 'Raid Gigantamax. Custa 1 Boss Token e não tem volta.' },
    { nome: 'Raid Gigantamax', quando: proxima(agora, 1, 20) },
    { nome: 'Fim da inscrição no Showdown', quando: proxima(agora, 3, 20), inscricao: 'Showdown, a partir do nível 100.' },
    { nome: 'Lutas do Showdown', quando: proxima(agora, 3, 21) },
  ].filter((x) => x.quando > agora).sort((a, b) => a.quando - b.quando);
}

const diaDeBrasilia = (agora) => new Date(agora + BRASILIA).toISOString().slice(0, 10);

module.exports = { agenda, proxima, diaDeBrasilia };
