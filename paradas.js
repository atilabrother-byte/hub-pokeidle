// Historico curto de quando cada conta parou, para ele ver de manha como foi a noite.
const ESPERA_MS = 60_000, GUARDAR_MS = 24 * 3_600_000;

class Paradas {
  constructor() { this.abertas = new Map(); this.lista = []; }

  // Ao reabrir o Deck: o que estava em aberto termina na ultima vez que ele viu as contas.
  carregar(lista, visto) { if (Array.isArray(lista)) this.lista = lista.map((p) => ({ ...p, ate: p.ate ?? Math.max(p.de, visto ?? p.de) })); }

  // Devolve as contas que acabaram de completar 1 minuto paradas (para avisar uma vez so).
  somar(contas, agora) {
    const avisar = [];
    for (const c of contas) {
      if (!c.nick) continue;
      const p = this.abertas.get(c.nick);
      if (c.jogando && !c.atencao) {
        if (p?.avisou) p.ate = agora;
        this.abertas.delete(c.nick);
      } else if (!p) this.abertas.set(c.nick, { nick: c.nick, de: agora, ate: null, avisou: false });
      else if (!p.avisou && agora - p.de >= ESPERA_MS) { p.avisou = true; this.lista.push(p); avisar.push(c); }
    }
    this.lista = this.lista.filter((p) => !p.ate || agora - p.ate < GUARDAR_MS).slice(-20);
    return avisar;
  }

  // Ha quanto tempo todas estao fora, sem nada que so uma pessoa resolva. 0 se alguma joga.
  todasForaHa(contas, agora) {
    if (!contas.length || contas.some((c) => (c.jogando && !c.atencao) || c.atencao)) return 0;
    return Math.min(...contas.map((c) => agora - (this.abertas.get(c.nick)?.de ?? agora)));
  }
}

module.exports = { Paradas };
