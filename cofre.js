// Cofre dos acessos. O arquivo fica so neste computador, com duas trancas:
// o PIN (scrypt + AES-256-GCM) e, por fora, a protecao do Windows (safeStorage).
const crypto = require('crypto');
const fs = require('fs');

const CAMPOS = ['nome', 'funcao', 'entrar', 'email', 'senha'];
const PIN_OK = /^\d{4,12}$/;
const ERROS_LIVRES = 5;
const derivar = (pin, sal) => crypto.scryptSync(pin, sal, 32, { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });

// protecao: { proteger(texto) -> Buffer, abrir(Buffer) -> texto }
class Cofre {
  constructor(arquivo, protecao, agora = Date.now) { Object.assign(this, { arquivo, protecao, agora, chave: null, sal: null, contas: null }); }

  get existe() { return fs.existsSync(this.arquivo); }
  get aberto() { return this.contas !== null; }

  ler() { return JSON.parse(this.protecao.abrir(fs.readFileSync(this.arquivo))); }

  // Grava ao lado e troca, para uma queda de energia nao estragar o que ja existia.
  gravar(caixa) {
    const novo = `${this.arquivo}.novo`;
    fs.writeFileSync(novo, this.protecao.proteger(JSON.stringify(caixa)), { mode: 0o600 });
    fs.renameSync(novo, this.arquivo);
  }

  salvar() {
    const iv = crypto.randomBytes(12), cifra = crypto.createCipheriv('aes-256-gcm', this.chave, iv);
    const dados = Buffer.concat([cifra.update(JSON.stringify(this.contas), 'utf8'), cifra.final()]);
    const b64 = (b) => b.toString('base64');
    this.gravar({ versao: 1, sal: b64(this.sal), iv: b64(iv), selo: b64(cifra.getAuthTag()), dados: b64(dados), erros: 0, ate: 0 });
  }

  criar(pin, contas = []) {
    if (this.existe) return { erro: 'Já existe um PIN neste computador.' };
    if (!PIN_OK.test(pin)) return { erro: 'Use de 4 a 12 números.' };
    this.sal = crypto.randomBytes(16);
    this.chave = derivar(pin, this.sal);
    this.contas = contas.map((c) => this.limpar(c));
    this.salvar();
    return {};
  }

  abrir(pin) {
    let caixa;
    try { caixa = this.ler(); } catch { return { erro: 'Não consegui ler os dados guardados neste computador.' }; }
    const falta = Math.ceil((caixa.ate - this.agora()) / 1000);
    if (falta > 0) return { erro: `Muitas tentativas. Espere ${falta} segundos.` };
    const b = (campo) => Buffer.from(caixa[campo], 'base64');
    try {
      const chave = derivar(String(pin), b('sal'));
      const decifra = crypto.createDecipheriv('aes-256-gcm', chave, b('iv'), { authTagLength: 16 });
      decifra.setAuthTag(b('selo'));
      const contas = JSON.parse(Buffer.concat([decifra.update(b('dados')), decifra.final()]).toString('utf8'));
      Object.assign(this, { chave, sal: b('sal'), contas });
    } catch {
      caixa.erros += 1;
      if (caixa.erros >= ERROS_LIVRES) caixa.ate = this.agora() + 30_000 * 2 ** Math.min(caixa.erros - ERROS_LIVRES, 7);
      this.gravar(caixa);
      return { erro: 'PIN errado.' };
    }
    if (caixa.erros) this.salvar();
    return {};
  }

  travar() { this.chave?.fill(0); this.chave = this.contas = null; }
  apagar() { this.travar(); fs.rmSync(this.arquivo, { force: true }); }

  limpar(c) {
    const limpa = { id: crypto.randomUUID(), criada: c.criada !== false };
    for (const campo of CAMPOS) limpa[campo] = String(c[campo] ?? '').slice(0, 300);
    return limpa;
  }

  // A senha nunca vai na lista; so sai quando ele manda mostrar ou copiar.
  lista() { return this.contas.map(({ senha, ...c }) => ({ ...c, temSenha: !!senha })); }
  campo(id, campo) { return CAMPOS.includes(campo) ? this.contas.find((c) => c.id === id)?.[campo] ?? '' : ''; }

  // Senha vazia na edicao quer dizer "nao mudar".
  guardar(c) {
    const i = this.contas.findIndex((x) => x.id === c.id), limpa = this.limpar(c);
    if (!limpa.nome.trim()) return { erro: 'Escreva o nome da conta.' };
    if (i >= 0) { limpa.id = c.id; limpa.senha ||= this.contas[i].senha; }
    if (limpa.entrar === 'google') limpa.senha = '';
    if (i >= 0) this.contas[i] = limpa; else this.contas.push(limpa);
    this.salvar();
    return {};
  }

  // Junta contas coladas: a que ja existe com o mesmo nome e atualizada, sem repetir.
  juntar(novas) {
    for (const n of novas) {
      const velha = this.contas.find((c) => c.nome.toLowerCase() === n.nome.toLowerCase()), limpa = this.limpar(n);
      if (!velha) { this.contas.push(limpa); continue; }
      Object.assign(velha, limpa, { id: velha.id, criada: velha.criada || limpa.criada, senha: limpa.senha || (limpa.entrar === 'google' ? '' : velha.senha) });
    }
    this.salvar();
  }

  remover(id) { this.contas = this.contas.filter((c) => c.id !== id); this.salvar(); return {}; }
}

module.exports = { Cofre };
