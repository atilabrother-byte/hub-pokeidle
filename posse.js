// Em qual conta esta cada pokemon. Junta a equipe, lida sempre, e o Depot e a Colecao, lidos quando ele abre essas telas.
const { chave } = require('./arte');

const limpar = (nome) => String(nome ?? '').replace(/shiny/gi, '').replace(/\+\d+/g, '').replace(/^[^\p{L}]+|[^\p{L}.♀♂0-9]+$/gu, '').replace(/\s+/g, ' ').trim();

class Posse {
  constructor(dados) { this.contas = dados?.contas ?? {}; this.mudou = false; }

  conta(nick) { return (this.contas[nick] ??= { vistos: {}, mao: {} }); }

  somar(contas) {
    for (const c of contas) {
      if (!c.jogando || !c.nick) continue;
      const equipe = (c.time ?? []).filter((p) => p.id && p.nome);
      if (equipe.length) this.trocar(c.nick, 'equipe', equipe, true);
      if (c.guardados) this.trocar(c.nick, c.guardados.lado, c.guardados.lista, c.guardados.completo);
    }
  }

  // Lista completa tira quem saiu daquele lugar; lista parcial (pagina ou filtro) so acrescenta.
  trocar(nick, onde, lista, completo) {
    const { vistos } = this.conta(nick), antes = JSON.stringify(vistos);
    const ids = new Set(lista.map((p) => String(p.id)));
    if (completo) for (const id in vistos) if (vistos[id].onde === onde && !ids.has(id)) delete vistos[id];
    for (const p of lista) { const nome = limpar(p.nome); if (nome) vistos[p.id] = { nome, nivel: p.nivel ?? null, nota: p.nota ?? null, onde }; }
    if (JSON.stringify(vistos) !== antes) this.mudou = true;
  }

  marcar(nick, nome, on) {
    if (typeof nick !== 'string' || !this.contas[nick] || typeof nome !== 'string' || nome.length > 60) return;
    const { mao } = this.conta(nick);
    if (on) mao[chave(nome)] = 1; else delete mao[chave(nome)];
    this.mudou = true;
  }

  // { nome do pokemon: [{ nick, nivel, nota, onde }] }, com o de maior nivel de cada conta.
  lista() {
    const saida = {};
    for (const [nick, { vistos, mao }] of Object.entries(this.contas)) {
      const melhor = {};
      for (const p of Object.values(vistos)) { const k = chave(p.nome); if (!melhor[k] || (p.nivel ?? 0) > (melhor[k].nivel ?? 0)) melhor[k] = { nick, nivel: p.nivel, nota: p.nota, onde: p.onde }; }
      for (const k in mao) melhor[k] ??= { nick, mao: true };
      for (const k in melhor) (saida[k] ??= []).push(melhor[k]);
    }
    return saida;
  }

  dados() { return { contas: this.contas }; }
}

module.exports = { Posse, limpar };
