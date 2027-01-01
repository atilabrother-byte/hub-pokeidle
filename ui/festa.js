// O personagem dele pula na tela por uns segundos. Um clique tira.
{
  const DURA_MS = 6_000, CORES = ['#ffd166', '#ff6a58', '#7fc4ff', '#7fe39a', '#e77ad2', '#fff'];
  let relogio, passos, indo = false;
  function sair() { if (indo) return; indo = true; clearTimeout(relogio); $('palco').classList.add('sai'); setTimeout(() => { clearInterval(passos); $('palco').hidden = true; hub.festaFim(); }, 350); }
  document.onclick = sair;
  hub.aoFestejar((f) => {
    indo = false; clearTimeout(relogio); clearInterval(passos);
    const p = $('palco'); p.hidden = true; p.className = f.tipo;
    $('nick').textContent = f.nick; $('titulo').textContent = f.titulo; $('texto').textContent = f.texto;
    const quadros = f.boneco?.length ? f.boneco : [`${SITE_JOGO}${ICONES.treinador}`];
    let q = 0; $('boneco').src = quadros[0]; if (quadros.length > 1) passos = setInterval(() => { $('boneco').src = quadros[++q % quadros.length]; }, 150);
    $('selo').src = SITE_JOGO + (f.tipo === 'liga' ? `/img/ranks/${f.liga}.webp` : f.tipo === 'shiny' ? ICONES.shiny : ICONES.trofeu);
    $('confete').replaceChildren(...Array.from({ length: 34 }, (_, i) => { const n = el('i'); for (const [k, v] of Object.entries({ x: (i * 37) % 100, c: CORES[i % 6], t: `${1.5 + (i % 7) * 0.22}s`, d: `${-(i % 11) * 0.2}s`, v: (i % 9 - 4) * 12 })) n.style.setProperty(`--${k}`, v); return n; }));
    void p.offsetWidth; p.hidden = false;
    relogio = setTimeout(sair, DURA_MS);
  });
}
