'use strict';
// O Windows guarda o icone antigo pelo caminho do programa. Um arquivo de icone com outro nome, na pasta de dados, faz os atalhos mostrarem o novo.
const fs = require('fs');
const path = require('path');

const ICONE = 'deck-master.ico';
const igual = (a, b) => path.win32.normalize(String(a ?? '')).toLowerCase() === path.win32.normalize(String(b ?? '')).toLowerCase();

// So mexe no atalho que abre este programa (ou o antigo Hub, na mesma pasta). Devolve null quando nao ha o que trocar.
function novoAtalho(atual, exe, icone) {
  const meu = igual(atual.target, exe), antigo = igual(atual.target, path.win32.join(path.win32.dirname(exe), 'Hub Pokeidle.exe'));
  if (!meu && !antigo) return null;
  if (meu && igual(atual.icon, icone) && !atual.iconIndex) return null;
  return { ...atual, target: exe, icon: icone, iconIndex: 0 };
}

function trocarIcones({ shell, pastas, exe, origem, destino }) {
  const icone = path.join(destino, ICONE), novo = fs.readFileSync(origem);
  if (!fs.existsSync(icone) || !fs.readFileSync(icone).equals(novo)) fs.writeFileSync(icone, novo);
  let trocados = 0;
  for (const pasta of pastas) {
    let nomes = [];
    try { nomes = fs.readdirSync(pasta).filter((n) => /\.lnk$/i.test(n)); } catch { continue; }
    for (const nome of nomes) {
      const arquivo = path.join(pasta, nome);
      try { const d = novoAtalho(shell.readShortcutLink(arquivo), exe, icone); if (d && shell.writeShortcutLink(arquivo, 'update', d)) trocados++; } catch { /* atalho de outro tipo ou sem permissao */ }
    }
  }
  return { icone, trocados };
}

module.exports = { ICONE, novoAtalho, trocarIcones };
