// Aviso no Discord. O link e segredo: fica cifrado no computador e nunca vai para o painel nem para log.
// So saem o nome da conta e o motivo da parada.
const LINK = /^https:\/\/(?:(?:ptb|canary)\.)?discord(?:app)?\.com\/api\/webhooks\/\d{5,25}\/[\w-]{20,120}$/;
const TENTAR_MS = 60_000, DESISTIR_MS = 60 * 60_000;

class Discord {
  // guarda: { ler() -> texto ou '', gravar(texto), apagar() }; enviar: funcao igual ao fetch
  constructor(guarda, enviar, agora = Date.now) { Object.assign(this, { guarda, enviar, agora, fila: [], ocupado: false, tentou: 0 }); try { this.link = guarda.ler(); } catch { this.link = ''; } }

  get ligado() { return !!this.link; }

  async postar(link, content) {
    const r = await this.enviar(link, { method: 'POST', redirect: 'error', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: 'Deck Pokeidle', content: content.slice(0, 300), allowed_mentions: { parse: [] } }), signal: AbortSignal.timeout(15_000) });
    return r.status;
  }

  async ligar(link) {
    link = String(link ?? '').trim();
    if (!LINK.test(link)) return { erro: 'Esse link não é de webhook do Discord. Ele começa com https://discord.com/api/webhooks/' };
    let status;
    try { status = await this.postar(link, 'Aviso ligado. Quando uma conta parar, eu escrevo aqui.'); } catch { return { erro: 'Não consegui falar com o Discord. Confira a internet e tente de novo.' }; }
    if (status < 200 || status > 299) return { erro: 'O Discord recusou esse link. Copie de novo ou crie outro.' };
    this.guarda.gravar(link);
    this.link = link;
    return {};
  }

  desligar() { this.link = ''; this.fila = []; this.guarda.apagar(); return {}; }

  parou(nick, motivo) {
    if (!this.ligado) return;
    this.fila.push({ t: this.agora(), texto: `**${nick}** parou: ${motivo}` });
    this.fila = this.fila.slice(-10);
    this.tentou = 0;
  }

  // Chamado de tempos em tempos: sem internet, guarda e tenta de novo por ate 1 hora.
  async andar() {
    this.fila = this.fila.filter((m) => this.agora() - m.t < DESISTIR_MS);
    if (this.ocupado || !this.ligado || !this.fila.length || this.agora() - this.tentou < TENTAR_MS) return;
    this.ocupado = true;
    this.tentou = this.agora();
    try {
      while (this.fila.length && this.ligado) {
        const m = this.fila[0], status = await this.postar(this.link, m.texto);
        if (status === 429 || status >= 500) break;
        if (status === 401 || status === 404) { this.desligar(); break; } // apagado no Discord
        this.fila = this.fila.filter((x) => x !== m);
      }
    } catch { /* tenta de novo em 1 minuto */ } finally { this.ocupado = false; }
  }
}

module.exports = { Discord };
