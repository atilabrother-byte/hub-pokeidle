// Arte do proprio jogo, lida do site dele na hora: nada de imagem fica neste repositorio.
const SITE = 'https://pokeidle.io';
const CATALOGOS = ['creatures', 'creatures-novos', 'creatures-outland-novos', 'creatures-formas'];
const DIA_MS = 24 * 36e5;
const chave = (nome) => String(nome ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const pacote = (p) => `${SITE}${String(p).replace(/^\/assets-packs/, '/assets/asset-packs')}`;

// Junta os catalogos num mapa "nome -> numero da figura" e guarda onde cada uma esta na folha de icones.
function juntarCatalogos({ atlas, lab, catalogos, indice }) {
  const figura = {}, certa = new Map((lab?.patches ?? []).map((p) => [p.pokeId, p.looktype]));
  for (const c of catalogos) for (const x of c?.creatures ?? []) if (x.name && x.looktype) figura[chave(x.name)] = certa.get(x.pokeId) ?? (atlas?.slots?.[60000 + x.pokeId] ? 60000 + x.pokeId : x.looktype);
  const manifesto = {};
  for (const [id, o] of Object.entries(indice?.outfits ?? {})) {
    if (o.kind !== 'pokemon' && !/mega/i.test(o.name ?? '')) continue;
    const k = chave(o.name);
    if (/^mega /.test(k) && (!figura[k] || o.kind === 'mega')) figura[k] = Number(id);
  }
  const usados = new Set(Object.values(figura));
  for (const id of usados) { const m = indice?.outfits?.[id]?.manifest; if (m) manifesto[id] = m; }
  const casas = {};
  for (const id of usados) if (atlas?.slots?.[id]) casas[id] = atlas.slots[id];
  return { folha: { url: SITE + (/^\/assets\//.test(atlas?.image ?? '') ? atlas.image : '/assets/site/assets/maps/marker-atlas.png'), colunas: atlas?.cols ?? 16, linhas: atlas?.rows ?? 1 }, figura, casas, manifesto };
}

// Quadros do boneco andando, por direcao: 1 costas, 2 direita, 3 frente, 4 esquerda.
function lerManifesto(m) {
  const categoria = Object.values(m?.categories ?? {})[0], dir = {};
  let lado = 64, alto = 64, pagina = 0;
  for (const [nome, a] of Object.entries(m?.assets ?? {})) {
    const fim = nome.split('/').pop().replace(/\.png$/, '');
    if (fim.endsWith('_template')) continue;
    const n = fim.split('_').map(Number), f = a.frames?.[0];
    if (!f || !(n[3] >= 1 && n[3] <= 4)) continue;
    lado = a.width; alto = a.height; pagina = f.page ?? 0;
    (dir[n[3]] ??= [])[n[0] - 1] = [f.x, f.y];
  }
  const p = categoria?.pages?.[pagina];
  if (!p || !Object.keys(dir).length) return null;
  for (const d in dir) dir[d] = dir[d].filter(Boolean);
  return { url: pacote(p.image), largura: p.width, altura: p.height, lado, alto, dir };
}

class Arte {
  constructor(buscar, guardar, imagem) { this.imagem = imagem; this.buscar = buscar; this.guardar = guardar; this.figuras = new Map(); }

  // Ate 7 dias com a copia do disco, e procura nova a cada dia.
  async mapa() {
    this.dados ??= this.guardar.ler();
    if (this.dados?.figura && this.dados.v === 2 && Date.now() - this.dados.t < DIA_MS) return this.publico();
    try {
      const json = (p) => this.buscar(`${SITE}/assets/${p}.json`);
      const [atlas, lab, indice, ...catalogos] = await Promise.all([json('site/assets/maps/marker-atlas'), json('creatures-sprites-lab'), json('asset-packs/outfits-index'), ...CATALOGOS.map(json)]);
      this.dados = { ...juntarCatalogos({ atlas, lab, indice, catalogos }), v: 2, t: Date.now() };
      this.guardar.gravar(this.dados);
    } catch { /* sem internet: vale a copia antiga, ou nenhuma figura */ }
    return this.publico();
  }

  publico() { const d = this.dados; return d?.figura ? { folha: d.folha, figura: d.figura, casas: d.casas } : null; }

  // A imagem em texto, para a tela medir onde o pokemon esta dentro do quadro. So para medir; nao fica guardada.
  pixels(url) { return this.imagem(url).catch(() => null); }

  async boneco(id) {
    const m = this.dados?.manifesto?.[id];
    if (!m) return null;
    if (!this.figuras.has(id)) this.figuras.set(id, this.buscar(pacote(m)).then(lerManifesto).catch(() => { this.figuras.delete(id); return null; }));
    const f = await this.figuras.get(id);
    return f && { ...f, dados: await this.pixels(f.url) };
  }
}

module.exports = { Arte, chave, juntarCatalogos, lerManifesto };
