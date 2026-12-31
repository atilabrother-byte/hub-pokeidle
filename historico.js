// Historico das contas, guardado so neste computador: resumo da noite e PvP.
const MIN = 60_000, H = 60 * MIN;
const AMOSTRA_MS = 2 * MIN, GUARDAR_MS = 48 * H, BURACO_MS = 5 * MIN;
const BRASILIA = -3 * H; // o Brasil nao tem horario de verao

// Fim da semana do PvP: domingo 00:00 de Brasilia (o sabado 23h59 do jogo).
function fimDaSemana(agora) {
  const d = new Date(agora + BRASILIA);
  const dias = 7 - d.getUTCDay();
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + dias) - BRASILIA;
}

// A noite vai das 22h as 8h. De dia mostra a ultima; de noite, a que esta correndo.
function noite(agora) {
  const de = new Date(agora);
  if (de.getHours() < 22) de.setDate(de.getDate() - 1);
  de.setHours(22, 0, 0, 0);
  const ate = new Date(de);
  ate.setDate(ate.getDate() + 1); ate.setHours(8, 0, 0, 0);
  return { de: de.getTime(), ate: Math.min(agora, ate.getTime()), correndo: agora < ate.getTime() };
}

class Historico {
  constructor(dados = {}) {
    this.amostras = Array.isArray(dados.amostras) ? dados.amostras : [];
    this.ranqueada = dados.ranqueada && typeof dados.ranqueada === 'object' ? dados.ranqueada : {}; // nick -> ultima vez que o PR mudou
    this.avisos = dados.avisos && typeof dados.avisos === 'object' ? dados.avisos : {};
    this.ultima = 0;
  }

  dados() { return { amostras: this.amostras, ranqueada: this.ranqueada, avisos: this.avisos }; }

  // PR que muda = partida jogada. A virada da semana tambem zera o PR, e nao conta.
  somar(contas, agora) {
    for (const c of contas) {
      if (!c.nick || c.pvp?.pr == null) continue;
      const antes = this.pr?.[c.nick] ?? this.amostras.findLast((a) => a.n === c.nick && a.p != null && agora - a.t < H)?.p;
      const virou = fimDaSemana(agora) - agora > 7 * 24 * H - 15 * MIN;
      // Queda com o relogio zerado e desconto por inatividade, nao partida.
      const relogio = this.relogio?.[c.nick], desconto = c.pvp.pr < antes && antes >= 1500 && (relogio == null || /^0:\d\d$/.test(relogio));
      if (antes != null && antes !== c.pvp.pr && !virou && !desconto) this.ranqueada[c.nick] = agora;
      (this.pr ??= {})[c.nick] = c.pvp.pr;
      (this.relogio ??= {})[c.nick] = c.pvp.relogio ?? '';
    }
    if (agora - this.ultima < AMOSTRA_MS) return false;
    this.ultima = agora;
    for (const c of contas) if (c.nick) this.amostras.push({ n: c.nick, t: agora, j: c.jogando && !c.atencao ? 1 : 0, l: c.nivel ?? null, c: c.coins ?? null, p: c.pvp?.pr ?? null });
    this.amostras = this.amostras.filter((a) => agora - a.t < GUARDAR_MS);
    return true;
  }

  // O que cada conta ganhou no periodo e quanto tempo ficou parada (Deck fechado tambem e parada).
  resumo(de, ate) {
    const porNick = Map.groupBy(this.amostras.filter((a) => a.t >= de && a.t <= ate), (a) => a.n);
    return [...porNick].map(([nick, v]) => {
      const com = v.filter((a) => a.l != null), a = com[0], b = com.at(-1);
      let parada = 0;
      for (let i = 1; i < v.length; i++) { const d = v[i].t - v[i - 1].t; if (d > BURACO_MS || !v[i].j) parada += d; }
      return { nick, de: v[0].t, ate: v.at(-1).t, parada, nivelDe: a?.l ?? null, nivelAte: b?.l ?? null, coins: a?.c != null && b?.c != null ? b.c - a.c : null };
    }).filter((r) => r.ate - r.de >= 10 * MIN);
  }

  // Lista do painel de PvP e os avisos que ainda nao foram dados.
  pvp(contas, agora) {
    const fim = fimDaSemana(agora), lista = [], avisar = [];
    const umaVez = (chave, titulo, texto) => { if (!this.avisos[chave]) { this.avisos[chave] = agora; avisar.push([titulo, texto]); } };
    for (const [k, t] of Object.entries(this.avisos)) if (agora - t > 8 * 24 * H) delete this.avisos[k];
    for (const c of contas) {
      if (!c.nick || c.pvp?.pr == null) continue;
      const ontem = this.amostras.find((a) => a.n === c.nick && a.p != null && agora - a.t <= 24 * H);
      const naReta = fim - agora <= 24 * H, jogou = (this.ranqueada[c.nick] ?? 0) >= fim - 24 * H;
      lista.push({ nick: c.nick, ...c.pvp, mudou: ontem ? c.pvp.pr - ontem.p : 0, ultima: this.ranqueada[c.nick] ?? null, fim, naReta, jogou });
      if (c.pvp.urgente) umaVez(`relogio ${c.nick} ${Math.floor(agora / (6 * H))}`, `${c.nick} vai perder PR`, 'Faltam menos de 3 horas. Jogue uma ranqueada para zerar o relógio.');
      if (naReta && !jogou) for (const h of [3, 12]) if (fim - agora <= h * H) { umaVez(`semana ${c.nick} ${fim} ${h}`, `${c.nick}: falta a ranqueada da semana`, `A semana fecha em menos de ${h} horas. Só ganha prêmio quem jogou nas últimas 24.`); break; }
    }
    return { lista, avisar };
  }
}

module.exports = { Historico, fimDaSemana, noite, AMOSTRA_MS };
