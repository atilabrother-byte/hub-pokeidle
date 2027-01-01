// Bloco de notas com paginas. Fica so neste computador.
const MAX_PAGINAS = 30, MAX_TEXTO = 20_000;
class Anotacoes {
  // antigas: o texto unico que o Deck guardava ate a 4.2, que vira a primeira pagina.
  constructor(d, antigas = '') {
    const p = Array.isArray(d?.paginas) ? d.paginas.filter((x) => typeof x?.texto === 'string').slice(0, MAX_PAGINAS).map((x) => ({ texto: x.texto.slice(0, MAX_TEXTO) })) : null;
    this.paginas = p?.length ? p : [{ texto: antigas }];
    this.atual = Number.isInteger(d?.atual) ? Math.max(0, Math.min(this.paginas.length - 1, d.atual)) : 0;
  }
  dados() { return { paginas: this.paginas, atual: this.atual }; }
  get escritas() { return this.paginas.filter((p) => p.texto.trim()).length; }
  escrever(i, texto) { if (this.paginas[i] && typeof texto === 'string') this.paginas[i].texto = texto.slice(0, MAX_TEXTO); }
  ir(i) { if (this.paginas[i]) this.atual = i; }
  nova() { if (this.paginas.length < MAX_PAGINAS) { this.paginas.push({ texto: '' }); this.atual = this.paginas.length - 1; } }
  apagar(i) { if (!this.paginas[i]) return; this.paginas.splice(i, 1); if (!this.paginas.length) this.paginas.push({ texto: '' }); this.atual = Math.max(0, Math.min(this.paginas.length - 1, this.atual >= i ? this.atual - 1 : this.atual)); }
}
module.exports = { Anotacoes };
