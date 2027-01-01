// Quando o personagem comemora: shiny, subiu de liga ou marco de nivel. So decide; quem mostra e a tela por cima do jogo.
const MARCO = 500, ESPERA_MS = 60_000, NOVO_JOGO = 150;
const LIGAS = ['bronze', 'prata', 'ouro', 'platina', 'diamante', 'mestre', 'graomestre', 'challenger'];
const semAcento = (t) => String(t ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const idLiga = (liga) => { const t = semAcento(liga).replace('grao mestre', 'graomestre').split(' ')[0]; return LIGAS.includes(t) ? t : null; };
const ROMANOS = { I: 1, II: 2, III: 3, IV: 4, V: 5 };
// Diamante III vale menos que Diamante II.
const altura = (liga) => { const i = LIGAS.indexOf(idLiga(liga)), r = ROMANOS[String(liga).trim().split(' ').at(-1)]; return i < 0 ? -1 : i * 10 + (r ? 6 - r : 0); };

class Festa {
  constructor() { this.antes = new Map(); }
  somar(contas, achados, agora) {
    const festas = [], limpo = (t) => t.replace(/^[^\p{L}]+/u, '').slice(0, 90);
    const de = (c) => ({ nick: c.nick, boneco: c.boneco ?? [] });
    for (const a of achados) { const c = contas.find((x) => x.nick === a.n); if (c && /shiny/i.test(a.texto)) festas.push({ ...de(c), tipo: 'shiny', titulo: 'Shiny!', texto: limpo(a.texto) }); }
    for (const c of contas) {
      if (!c.nick || !c.jogando) continue;
      const v = this.antes.get(c.nick), n = { nivel: c.nivel || v?.nivel, liga: c.pvp?.liga ?? v?.liga, pr: c.pvp?.pr ?? v?.pr, festa: v?.festa ?? 0 };
      if (v) {
        if (c.pvp && v.liga && c.pvp.pr > v.pr && altura(c.pvp.liga) > altura(v.liga)) festas.push({ ...de(c), tipo: 'liga', liga: idLiga(c.pvp.liga), titulo: 'Subiu de liga!', texto: `Agora em ${c.pvp.liga}, com ${c.pvp.pr.toLocaleString('pt-BR')} pontos` });
        const marco = Math.floor(c.nivel / MARCO) * MARCO, primeiro = v.nivel < NOVO_JOGO && c.nivel >= NOVO_JOGO ? NOVO_JOGO : 0, chegou = marco > v.nivel ? marco : primeiro;
        if (v.nivel && chegou && agora - n.festa >= ESPERA_MS) { n.festa = agora; festas.push({ ...de(c), tipo: 'nivel', titulo: `Nível ${chegou.toLocaleString('pt-BR')}!`, texto: chegou === NOVO_JOGO ? 'O PvP ranqueado está liberado' : 'Mais um marco do treinador' }); }
      }
      this.antes.set(c.nick, n);
    }
    return festas;
  }
}
module.exports = { Festa, idLiga, altura };
