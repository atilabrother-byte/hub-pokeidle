// Leitura das contas: so le o que ja esta escrito na tela do jogo. Nao clica nem envia nada.
const META = 150; // o PvP ranqueado abre neste nivel
const TETO_BOOST = 3000, MULT = 500, MULT_DEPOIS = 10; // Boost dos Atrasados: x500 ate o 3.000, x10 dali ao alvo

const multiplicador = (nivel, boost) => (boost && nivel < boost ? (nivel < TETO_BOOST ? MULT : MULT_DEPOIS) : 1);

// Tempo ate um nivel no ritmo de agora, contando que o Boost enfraquece no 3.000 e acaba no alvo.
function tempoAte(meta, nivel, xpTotal, xpHora, boost) {
  if (!(meta > nivel) || xpTotal == null || !(xpHora > 0)) return null;
  const base = xpHora / multiplicador(nivel, boost);
  const degraus = [...new Set([boost > nivel ? Math.min(TETO_BOOST, boost) : 0, boost || 0, meta])].filter((n) => n > nivel && n <= meta).sort((a, b) => a - b);
  let horas = 0, xp = xpTotal, n = nivel;
  for (const d of degraus) { horas += (xpAte(d) - xp) / (base * multiplicador(n, boost)); xp = xpAte(d); n = d; }
  return horas * 3_600_000;
}

// Sem meta escolhida: 150, depois o 3.000 e o alvo do Boost, se houver.
const metaDe = (nivel, boost, escolhida) => (escolhida > nivel ? escolhida : nivel < META ? META : boost > nivel ? (nivel < TETO_BOOST ? Math.min(TETO_BOOST, boost) : boost) : null);

// XP de um nivel para o seguinte; confere com a barra que o jogo mostra.
const xpDoNivel = (n) => 50 * n * n - 150 * n + 200;
function xpAte(nivel) {
  let total = 0;
  for (let n = 1; n < nivel; n++) total += xpDoNivel(n);
  return total;
}

const inteiro = (texto) => {
  const s = String(texto ?? '').trim();
  return /^-?\d[\d.,\s\u00a0]*$/.test(s) ? Number(s.replace(/[^\d-]/g, '')) : null;
};

// Dica da barra de XP: "Faltam 243.138 xp para o nivel 109 (324.062 / 567.200 xp)"
function lerXp(dica, nivel) {
  const m = /\(([\d.,\s\u00a0]+)\/([\d.,\s\u00a0]+)xp\)/.exec(String(dica ?? ''));
  if (!m || !nivel) return null;
  const dentro = inteiro(m[1]), faixa = inteiro(m[2]);
  if (dentro === null || !faixa) return null;
  return { dentro, faixa, total: faixa === xpDoNivel(nivel) ? xpAte(nivel) + dentro : null };
}

// Roda dentro da pagina, num mundo separado do codigo do jogo.
function coletar() {
  const contas = [];
  document.querySelectorAll('.mt-vaga').forEach((vaga, i) => {
    if (!vaga.classList.contains('usada')) return;
    const texto = (raiz, s) => raiz?.querySelector(s)?.textContent.trim() ?? '';
    const c = { vaga: i + 1, nick: texto(vaga, '.mt-nick'), situacao: texto(vaga, '.mt-onde'), atencao: vaga.classList.contains('atencao'), jogando: false };
    const d = vaga.querySelector('iframe')?.contentDocument;
    if (d?.querySelector('#app:not(.hidden)')) {
      c.jogando = true;
      c.nick = texto(d, '#tr-nick') || c.nick;
      c.nivel = texto(d, '#tr-level');
      c.xpDica = d.querySelector('#tr-xp-txt')?.parentElement?.title ?? '';
      c.coins = texto(d, '#tr-gold');
      c.diamantes = texto(d, '#tr-diamantes');
      c.gemas = texto(d, '#tr-gemas');
      // O treinador como esta vestido agora. O jogo desenha quadro a quadro; aqui se guardam os quadros uma vez por roupa.
      const tr = d.querySelector('#tr-retrato canvas'), bonecos = (globalThis.deckBonecos ??= new WeakMap());
      if (tr) {
        if (!bonecos.has(tr)) {
          const quadros = [];
          bonecos.set(tr, quadros);
          let voltas = 0;
          const tira = () => {
            let q = '';
            try { const p = tr.getContext('2d').getImageData(0, 0, tr.width, tr.height).data; if (p.some((v) => v)) q = tr.toDataURL(); } catch { /* fica sem figura */ }
            if (q && q.length < 40_000 && !quadros.includes(q)) quadros.push(q);
            if (++voltas > 400 || quadros.length >= 8 || (quadros.length > 1 && voltas > 20 && voltas % 20 === 0)) clearInterval(relogio);
          };
          const relogio = setInterval(tira, 110);
          tira();
        }
        c.boneco = [...bonecos.get(tr)];
      }
      const guilda = d.querySelector('#tr-guild.tem-guild'), brasao = guilda?.querySelector('svg');
      c.guilda = guilda ? { nome: guilda.title.split(' · ')[0], brasao: brasao ? `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(brasao))}` : '' } : null;
      c.hunt = texto(d, '#hud-hunt');
      c.vipAte = Number(d.querySelector('#tr-ativos .vip [data-ate]')?.dataset.ate) || 0;
      c.vip = !!d.querySelector('#tr-ativos .tr-ativo.vip');
      // Linha da live: tw-ativo (bonus ligado), tw-aovivo (tem live agora), tw-vinculado, tw-conectar.
      const live = (nome, p) => {
        const l = d.querySelector(`#tr-ativos .${nome}`);
        return l && { situacao: [...l.classList].find((k) => k.startsWith(`${p}-`))?.slice(3) ?? '', ate: Number(l.dataset[`${p}Fim`]) || 0 };
      };
      c.lives = { Twitch: live('twitch', 'tw'), Kick: live('kick', 'kk') };
      // Nome e nivel dos 5 da equipe, na ordem; o cartao grande e quem esta em campo.
      c.time = [...d.querySelectorAll('#time > *')].map((p) => ({ texto: texto(p, '.pl-nome, .ativo-nome').replace(/\s+/g, ' '), nv: texto(p, '.pl-lv'), campo: p.id === 'ativo-card', id: p.dataset.id ?? '', nota: /N\s*(\d{1,2}[.,]\d{1,3})(?!\d)/.exec(p.textContent)?.[1] ?? '' })).filter((p) => p.nv);
      c.bonus = [...d.querySelectorAll('#tr-ativos .tr-ativo:not(.vip):not(.twitch):not(.kick) .tr-ativo-tempo[data-ate]')].map((b) => ({ nome: texto(b.parentElement, '.tr-ativo-nome').replace(/\s+/g, ' '), ate: Number(b.dataset.ate) || 0 }));
      // Depot e Colecao, so enquanto ele esta com a janela aberta. Pagina unica e sem filtro = lista completa.
      if (d.querySelector('#centro-depot-modal:not(.hidden)')) {
        const lado = d.querySelector('#depot-lados .depot-lado.on')?.dataset.lado, linhas = [...d.querySelectorAll('#depot-guardados .poke-linha')];
        const total = Number(texto(d, lado === 'colecao' ? '#depot-colecao-cnt' : '#depot-guardados-cnt').replace(/\D/g, ''));
        if (lado === 'colecao' || lado === 'depot') c.guardados = { lado, completo: total === linhas.length, lista: linhas.map((p) => ({ id: p.dataset.id, texto: texto(p, '.pl-nome'), titulo: p.title.split('\n')[0], nv: texto(p, '.pl-lv'), nota: /N\s*(\d{1,2}[.,]\d{1,3})(?!\d)/.exec(p.textContent)?.[1] ?? '' })) };
      }
      // Posicao das hunts, so enquanto a janela Mapa esta aberta.
      const tela = d.querySelector('#mapa-tela'), larg = parseFloat(tela?.style.width), alt = parseFloat(tela?.style.height);
      if (larg > 0 && alt > 0) c.mapa = { regiao: d.querySelector('#f-regiao .mapa-reg-bt.on')?.dataset.regiao ?? '', pontos: [...tela.querySelectorAll('.marcador')].map((m) => { const [nome, resto = ''] = m.title.split('\n')[0].split(' — '); return { nome, nivel: Number(resto.replace(/\D/g, '')) || 0, x: parseFloat(m.style.left) / larg, y: parseFloat(m.style.top) / alt }; }) };
      c.noite = d.documentElement.classList.contains('night-mode');
      // Lista oficial de canais, quando a janela do bonus de live esta aberta.
      for (const [site, k] of [['Twitch', 'tw'], ['Kick', 'kk']]) {
        const canais = [...d.querySelectorAll(`a.${k}-canal`)];
        if (canais.length) (c.canais ??= {})[site] = canais.map((a) => ({ url: a.href, nome: texto(a, `.${k}-canal-nome`), aoVivo: a.classList.contains('ao-vivo'), pontos: a.classList.contains('com-pontos') }));
      }
      const dia = d.querySelector('#cena-dia-tipo:not(.hidden)');
      c.tipoDia = dia?.title ?? '';
      const passe = d.querySelector('#btn-passe'), votar = d.querySelector('#btn-votar');
      c.pendente = { passe: !!passe?.classList.contains('tem-premio'), voto: !!votar?.classList.contains('tem-voto') };
      // O registro da cena guarda so 6 linhas, entao um observador junta os shinies entre uma leitura e outra.
      const log = d.querySelector('#hud-log'), vistos = (globalThis.deckVistos ??= new WeakMap());
      if (log) {
        if (!vistos.has(log)) {
          const novos = [];
          vistos.set(log, novos);
          new MutationObserver((ms) => { for (const m of ms) for (const no of m.addedNodes) if (/SHINY/i.test(no.textContent) && novos.length < 20) novos.push(no.textContent.trim()); }).observe(log, { childList: true });
        }
        c.achados = vistos.get(log).splice(0);
      }
      // Anuncio de item raro aparece para o servidor todo: so vale quando o nome e o desta conta.
      for (const a of ['lendario', 'drop']) {
        const caixa = d.querySelector(`#${a}-anuncio:not(.hidden)`);
        const que = texto(caixa, a === 'drop' ? '#drop-anuncio-item' : '#lendario-anuncio-poke');
        if (que && texto(caixa, `#${a}-anuncio-jogador`) === c.nick) (c.achados ??= []).push(que);
      }
      c.boostTexto = texto(d, '#tr-ativos .atrasados .tr-ativo-valor');
      const rank = d.querySelector('#tr-rank-box:not(.sem-rank)');
      c.pvp = rank ? { liga: texto(rank, '#tr-rank-nome'), emblema: d.querySelector('#tr-rank-emblema:not(.hidden)')?.getAttribute('src') ?? '', pr: texto(rank, '#tr-rank-pr').replace(/[^\d]/g, ''), relogio: texto(rank, '#tr-rank-decai:not(.hidden)').replace(/^\D+/, ''), urgente: !!rank.querySelector('#tr-rank-decai.urgente:not(.hidden)') } : null;
      // Tabela do PvP aberta: so a posicao e os pontos das vagas que fecham cada liga.
      const tabela = d.querySelector('.pvp-tab-pag')?.parentElement?.querySelector('.pvp-ladder');
      if (tabela) c.tabela = [100, 250, 500].map((p) => [p, Number(texto(tabela, `[data-pos="${p}"] .pvp-lad-pr`).replace(/\D/g, ''))]).filter((x) => x[1]);
      // Precos do Mercado e as medias de 7 dias da Mochila, so enquanto a janela esta aberta.
      const precos = [], preco = (n) => n && (n.title || n.textContent);
      for (const l of d.querySelectorAll('.cmi-linha[data-item]')) precos.push({ tipo: 'item', id: l.dataset.item, nome: texto(l, '.cmi-nome b'), ico: l.querySelector('.cmi-ico')?.dataset.ico ?? '', coins: preco(l.querySelector('.cm-preco:not(.orb)')), gemas: preco(l.querySelector('.cm-preco.orb')) });
      for (const l of d.querySelectorAll('.cm-card-especie:not(.cm-esp-vazia)')) precos.push({ tipo: 'pokemon', nome: texto(l, '.cm-nome-txt'), coins: preco(l.querySelector('.cm-preco:not(.orb)')), gemas: preco(l.querySelector('.cm-preco.orb')) });
      for (const l of d.querySelectorAll('.bolsa-card-rmt')) { const m = (k) => preco(l.querySelector(`.bolsa-rmt-linha[data-moeda="${k}"]:not(.vazio):not(.carregando)`)); precos.push({ tipo: 'item', media: true, id: l.querySelector('[data-rmt-item]')?.dataset.rmtItem ?? '', nome: texto(l, '.mk-nome'), coins: m('gold'), gemas: m('orb') }); }
      if (precos.length) c.precos = precos;
      // Parte de cada conta no desenho da pagina, para dividir a memoria do jogo entre elas.
      c.tamanho = d.getElementsByTagName('*').length + [...d.querySelectorAll('canvas')].reduce((t, k) => t + k.width * k.height / 256, 0);
      c.autos = [...d.querySelectorAll('#auto-corpo [data-am-abrir]')].map((e) => ({ id: e.dataset.amAbrir, nome: e.querySelector('.am-vit-nome')?.textContent.trim() ?? '', ligada: e.dataset.luz === 'on' }));
      c.estoque = [...d.querySelectorAll('#auto-itens .am-tem')].map((e) => ({ id: e.dataset.amAbrir, nome: e.querySelector('small')?.textContent.trim() ?? '', n: e.querySelector('b')?.textContent.trim() ?? '' }));
      const faixa = d.querySelector('#evento-faixa:not(.hidden)');
      c.evento = faixa ? { texto: texto(d, '#evento-texto'), relogio: texto(d, '#evento-tempo'), tempo: texto(d, '#evento-tempo').replace(/[^\d:dhms ]/g, '').trim() } : null;
    }
    contas.push(c);
  });
  return contas;
}

const JANELA_MS = 15 * 60_000, MINIMO_MS = 60_000;

// Guarda as medidas de cada conta e calcula o ritmo dos ultimos 15 minutos.
class Ritmo {
  constructor() { this.medidas = new Map(); }

  somar(c, agora, escolhida) {
    const nivel = inteiro(c.nivel), coins = inteiro(c.coins), xp = lerXp(c.xpDica, nivel);
    const saida = { ...c, nivel, coins, diamantes: inteiro(c.diamantes), gemas: inteiro(c.gemas), xp, xpHora: null, coinsHora: null };
    saida.boost = inteiro(/([\d.,]+)\s*$/.exec(c.boostTexto ?? '')?.[1]);
    saida.mult = multiplicador(nivel, saida.boost);
    const semNivel = (t) => t.replace(/\s*Nv\.?\s*[\d.]+.*$/s, '').replace(/\s*\+\d+\b/g, '').trim(), nivelDe = (p) => inteiro(p.nv.replace(/^\D+/, '')), notaDe = (p) => (p.nota ? Number(p.nota.replace(',', '.')) : null);
    saida.time = (c.time ?? []).map((p) => ({ id: p.id, nome: semNivel(p.texto), nivel: nivelDe(p), nota: notaDe(p), campo: p.campo }));
    // Com apelido, a dica da linha comeca pelo nome da especie; sem apelido, comeca pelo Poder.
    if (c.guardados) saida.guardados = { ...c.guardados, lista: c.guardados.lista.map((p) => ({ id: p.id, nome: /\d/.test(p.titulo) || !p.titulo ? semNivel(p.texto) : p.titulo, nivel: nivelDe(p), nota: notaDe(p) })) };
    saida.pvp = c.pvp && c.pvp.pr ? { ...c.pvp, pr: Number(c.pvp.pr) } : null;
    if (!c.jogando || !c.nick || !nivel) return saida;
    const mult = saida.mult; // Boost mudou: o ritmo antigo nao vale mais
    const lista = (this.medidas.get(c.nick) ?? []).filter((m) => agora - m.t <= JANELA_MS && m.mult === mult);
    lista.push({ t: agora, mult, xp: xp?.total ?? null, coins });
    this.medidas.set(c.nick, lista);
    const ritmo = (campo) => {
      const validas = lista.filter((m) => m[campo] !== null);
      const a = validas[0], b = validas.at(-1);
      return a && b.t - a.t >= MINIMO_MS ? Math.round((b[campo] - a[campo]) * 3_600_000 / (b.t - a.t)) : null;
    };
    saida.xpHora = ritmo('xp');
    saida.coinsHora = ritmo('coins');
    const ate = (meta) => ({ meta, tempo: tempoAte(meta, nivel, xp?.total, saida.xpHora, saida.boost) });
    const meta = metaDe(nivel, saida.boost, escolhida);
    saida.meta = meta && ate(meta);
    saida.alvo = saida.boost > nivel && saida.boost !== meta ? ate(saida.boost) : null;
    return saida;
  }
}

module.exports = { META, metaDe, tempoAte, Ritmo, coletar, inteiro, lerXp, xpAte, xpDoNivel };
