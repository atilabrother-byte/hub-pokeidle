// Icones do proprio jogo, lidos do site dele. Sem internet, somem e o texto continua.
const SITE_JOGO = 'https://pokeidle.io';
const ICONES = {
  casa: '/img/itens/casa-rara.png', tier: '/img/menu-ranks.png', mercado: '/assets/site/assets/ui/menu-market.png', lives: '/img/itens/vs-recorder.png', historico: '/img/menu-pokepedia.png', chave: '/img/itens/fragmento-chave.png',
  fazer: '/img/pvp-quests.png', pvp: '/img/menu-pvp.png', agenda: '/img/campeonato-logo.png', dia: '/img/icone-voto.png', notas: '/img/itens/name-tag.png', config: '/img/icone-config.png', mapa: '/assets/site/assets/ui/menu-mapa.png', hunt: '/img/itens/melhor-hunt.png',
  xp: '/img/loja/mini-xp-pokemon.png', coins: '/assets/site/assets/ui/moeda-ouro.png', porhora: '/img/itens/boss-token.png', pocao: '/assets/site/assets/markitems/small_potion.png', revive: '/assets/site/assets/markitems/revive.png', vip: '/img/loja/mini-vip.png',
  boost: '/img/itens/boost-guild-32.png', boss: '/img/boss-cabeca-20.png', bola: '/assets/site/assets/ui/ball-poke.png', ultra: '/assets/site/assets/ui/ball-ultra.png', mochila: '/img/itens/mochila.png', depot: '/img/icone-depot.png', pokedex: '/assets/site/assets/ui/menu-pokedex.png', calculadora: '/img/icone-calculadora.png',
  passe: '/img/passe-vip.png', voto: '/img/icone-voto.png', prey: '/img/itens/prey-estrela.png', shiny: '/img/loja/mini-shiny.png', mega: '/img/itens/fragmento-mega-shiny.png', estrela: '/img/itens/prey-estrela.png', trofeu: '/assets/site/assets/ui/trofeu-1.png', lupa: '/img/itens/wide-lens.png',
  scanner: '/img/itens/scanner.png', alvo: '/img/pvp-treino.png', prova: '/img/bestiario/medalha-ouro.png', treinador: '/img/loja/mini-xp-treinador.png', amigos: '/img/menu-afiliados.png', torneio: '/img/showdown-logo.png', noite: '/img/menu-torre.png', evento: '/img/itens/ovo-shiny.png', professor: '/img/itens/style-card.png', status: '/img/itens/prey-dano.png', defesa: '/img/itens/prey-defesa.png', corda: '/img/itens/escape-rope.png',
};
const TIPO_ICONE = { Normal: 'normal', Fogo: 'fire', 'Água': 'water', Elétrico: 'electric', Planta: 'grass', Gelo: 'ice', Lutador: 'fighting', Veneno: 'poison', Terra: 'ground', Voador: 'flying', Psíquico: 'psychic', Inseto: 'bug', Pedra: 'rock', Fantasma: 'ghost', Dragão: 'dragon', Sombrio: 'dark', Aço: 'steel', Fada: 'fairy' };
function ic(nome, px = 20) {
  const n = el('img', { className: 'ic', alt: '', src: SITE_JOGO + (ICONES[nome] ?? nome), draggable: false });
  n.setAttribute('width', px); n.setAttribute('height', px);
  return n;
}
const icTipo = (t, px = 18) => { const n = ic(`/img/tipos/${TIPO_ICONE[t]}.svg`, px); n.classList.add('redondo'); return n; };
document.addEventListener('error', (ev) => { if (ev.target.matches?.('img.ic')) ev.target.style.visibility = 'hidden'; }, true);
for (const n of document.querySelectorAll('[data-ic]')) n.prepend(ic(n.dataset.ic, Number(n.dataset.px) || 20));
