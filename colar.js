// Separa os acessos de um texto colado. Cada conta comeca numa linha como "02 Secundaria: foco em ouro";
// depois vem e-mail, nome e senha (ou "acesso pelo google"), com ou sem rotulo e marcador de lista.
const TITULO = /^\d{1,2}\s*[.)-]?\s+(.+)$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ROTULO = /^(e-?mail|nome|conta|nick|usu[aá]rio|login|senha|password)\s*:\s*(.+)$/i;

function separar(texto) {
  const contas = [];
  let c = null;
  for (const bruta of String(texto).slice(0, 20_000).split(/\r?\n/)) {
    const linha = bruta.replace(/^\s*[-•*]\s+/, '').trim();
    if (!linha) continue;
    const titulo = TITULO.exec(linha);
    if (titulo) {
      const funcao = titulo[1].split(':').map((p) => p.trim()).filter(Boolean).join(', ');
      contas.push(c = { nome: '', funcao, entrar: 'email', email: '', senha: '' });
      continue;
    }
    if (!c) continue;
    const rotulo = ROTULO.exec(linha), valor = rotulo ? rotulo[2].trim() : linha, qual = rotulo?.[1].toLowerCase() ?? '';
    if (/^(senha|password)$/.test(qual)) c.senha = valor;
    else if (!c.email && EMAIL.test(valor)) c.email = valor;
    else if (/^(nome|conta|nick|usu.rio|login)$/.test(qual)) c.nome = valor;
    else if (/google/i.test(valor) && /\s/.test(valor) && valor.length < 60) c.entrar = 'google';
    else if (/\s/.test(valor)) continue; // frase solta, nao e campo
    else if (!c.nome) c.nome = valor;
    else if (!c.senha && c.entrar !== 'google') c.senha = valor;
  }
  return contas.filter((x) => x.nome);
}

module.exports = { separar };
