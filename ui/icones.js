// Icones do proprio jogo, lidos do site dele. Sem internet, somem e o texto continua.
const SITE_JOGO = 'https://pokeidle.io';
const ICONES = {
  casa: '/img/itens/casa-rara.png', tier: '/img/menu-ranks.png', mercado: '/assets/site/assets/ui/menu-market.png', lives: '/img/itens/vs-recorder.png', historico: '/img/menu-pokepedia.png', chave: '/img/itens/fragmento-chave.png',
  fazer: '/img/pvp-quests.png', pvp: '/img/menu-pvp.png', agenda: '/img/campeonato-logo.png', dia: '/img/icone-voto.png', notas: '/img/itens/name-tag.png', config: '/img/icone-config.png', mapa: '/assets/site/assets/ui/menu-mapa.png', hunt: '/img/itens/melhor-hunt.png',
  gemas: '/img/moeda-gema.png', diamantes: '/img/moeda-diamante.png', guilda: '/img/itens/guild-escudo-32.png',
  xp: '/img/loja/mini-xp-pokemon.png', coins: '/assets/site/assets/ui/moeda-ouro.png', porhora: '/img/loja/loot.png', pocao: '/assets/site/assets/markitems/small_potion.png', revive: '/assets/site/assets/markitems/revive.png', vip: '/img/loja/mini-vip.png',
  boost: '/img/itens/boost-guild-32.png', boss: '/img/boss-cabeca-20.png', bola: '/assets/site/assets/ui/ball-poke.png', ultra: '/assets/site/assets/ui/ball-ultra.png', mochila: '/img/itens/mochila.png', depot: '/img/icone-depot.png', bolsa: '/assets/site/assets/ui/menu-bolsa.png', pokedex: '/assets/site/assets/ui/menu-pokedex.png', calculadora: '/img/icone-calculadora.png',
  passe: '/img/passe-vip.png', voto: '/img/icone-voto.png', prey: '/img/itens/prey-estrela.png', shiny: '/img/loja/mini-shiny.png', mega: '/img/itens/fragmento-mega-shiny.png', estrela: '/img/itens/prey-estrela.png', trofeu: '/assets/site/assets/ui/trofeu-1.png', campeonato: '/assets/site/assets/ui/menu-ranking.png', lupa: '/img/itens/wide-lens.png',
  scanner: '/img/itens/scanner.png', alvo: '/img/pvp-treino.png', prova: '/img/bestiario/medalha-ouro.png', treinador: '/img/loja/mini-xp-treinador.png', amigos: '/img/menu-afiliados.png', torneio: '/img/showdown-logo.png', noite: '/img/menu-torre.png', evento: '/img/itens/ovo-shiny.png', professor: '/img/itens/style-card.png', equipe: '/img/menu-ginasio.png', rmt: '/img/menu-gema.png', colecao: '/assets/site/assets/ui/menu-depot.png', status: '/img/itens/prey-dano.png', defesa: '/img/itens/prey-defesa.png', corda: '/img/itens/escape-rope.png',
};
const TIPO_ICONE = { Normal: 'normal', Fogo: 'fire', 'Água': 'water', Elétrico: 'electric', Planta: 'grass', Gelo: 'ice', Lutador: 'fighting', Veneno: 'poison', Terra: 'ground', Voador: 'flying', Psíquico: 'psychic', Inseto: 'bug', Pedra: 'rock', Fantasma: 'ghost', Dragão: 'dragon', Sombrio: 'dark', Aço: 'steel', Fada: 'fairy' };
function ic(nome, px = 20) {
  const n = el('img', { className: 'ic', alt: '', src: /^data:/.test(nome) ? nome : SITE_JOGO + (ICONES[nome] ?? nome), draggable: false });
  n.setAttribute('width', px); n.setAttribute('height', px);
  return n;
}
const icTipo = (t, px = 18) => { const n = ic(`/img/tipos/${TIPO_ICONE[t]}.svg`, px); n.classList.add('redondo'); return n; };
// Botoes de acao: desenhos comuns, que se entendem sem clicar. Os icones do jogo ficam onde tem significado (moedas, ligas, tipos).
const ACOES = {
  tela: 'M3 5h18v12H3zM8 21h8M12 17v4', trocar: 'M4 8h14l-4-4M20 16H6l4 4', recarregar: 'M20 5v5h-5M19.500 10A8 8 0 1 0 20 14', fechar: 'M5 5l14 14M19 5L5 19', lupa: 'M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13M15.500 15.500L21 21', entrar: 'M14 4h6v16h-6M3 12h12M10 7l5 5-5 5',
  alerta: 'M12 3L2 20h20zM12 10v5M12 17.500v.5', copiar: 'M9 9h11v11H9zM5 15H4V4h11v1', lixo: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5', mais: 'M12 4v16M4 12h16', menos: 'M4 12h16', lapis: 'M4 20l1-5L16 4l4 4L9 19z', baixar: 'M12 3v12M7 10l5 5 5-5M4 20h16', ligar: 'M12 3v9M6.500 7a8 8 0 1 0 11 0', janela: 'M3 5h18v14H3zM3 9h18', brilho: 'M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z', sino: 'M6 17V11a6 6 0 0 1 12 0v6l2 1H4zM10 21h4', desligar: 'M5 5l14 14M6 17V11l1-3M10 5a6 6 0 0 1 8 6v4',
  camera: 'M3 7h5l2-3h4l2 3h5v13H3zM12 9.500a3.800 3.800 0 1 0 0 7.600 3.800 3.800 0 0 0 0-7.600', chama: 'M12 2c.5 4 6.500 6.500 6.500 12.500a6.500 6.500 0 0 1-13 0c0-3.200 1.800-5.300 3.300-6.500.2 2 1 3.300 2.400 3.900C10.800 8 11.300 4.600 12 2z', certo: 'M4 13l5 5L20 6', falta: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16', comparar: 'M12 4v16M5 20h14M5 7h14M5 7l-3 7h6zM19 7l-3 7h6z', olho: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6', colar: 'M8 5H5v16h14V5h-3M9 3h6v4H9zM9 12h6M9 16h6', cadeado: 'M5 11h14v10H5zM8 11V8a4 4 0 0 1 8 0v3', grade: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z', alvo: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8', relogio: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7v5l4 2', memoria: 'M6 6h12v12H6zM9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4', voltar: 'M10 5l-7 7 7 7M3 12h18', tocar: 'M7 4l13 8-13 8z', subir: 'M12 20V5M6 11l6-6 6 6',
};
function ac(nome, px = 18) { return svg('svg', { class: 'ac', viewBox: '0 0 24 24', width: px, height: px, 'aria-hidden': 'true' }, svg('path', { d: ACOES[nome] })); }
for (const n of document.querySelectorAll('[data-ac]')) n.prepend(ac(n.dataset.ac, Number(n.dataset.px) || 18));
document.addEventListener('error', (ev) => { if (ev.target.matches?.('img.ic')) ev.target.style.visibility = 'hidden'; }, true);
for (const n of document.querySelectorAll('[data-ic]')) n.prepend(ic(n.dataset.ic, Number(n.dataset.px) || 20));
function logoLive(s, px) { const k = s === 'Kick'; return svg('svg', { class: 'logo', viewBox: '0 0 24 24', width: px, height: px, 'aria-hidden': 'true' }, svg('rect', { width: 24, height: 24, rx: 5, fill: k ? '#53fc18' : '#9146ff' }), svg('path', { d: k ? 'M6 5h4v4h2V7h2V5h4v5h-2v4h2v5h-4v-2h-2v-2h-2v4H6z' : 'M6 5h13v9l-4 4h-3l-3 3v-3H6zM11 8v5h2V8zM15 8v5h2V8z', fill: k ? '#000' : '#fff', 'fill-rule': 'evenodd' })); }
document.querySelector('[data-aba=lives]')?.prepend(el('span', { className: 'dupla-live' }, logoLive('Twitch', 22), logoLive('Kick', 22)));
