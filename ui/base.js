const $ = (id) => document.getElementById(id);
const SVG = 'http://www.w3.org/2000/svg';

function el(tag, props = {}, ...filhos) {
  const { dados, ...resto } = props, n = Object.assign(document.createElement(tag), resto);
  if (dados) Object.assign(n.dataset, dados);
  n.append(...filhos);
  return n;
}
function svg(tag, attrs, ...filhos) { const n = document.createElementNS(SVG, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); n.append(...filhos); return n; }

// Atualiza so o que mudou. Refazer os cartoes a cada leitura reiniciaria as animacoes e o foco.
function igualar(velho, novo) {
  if (velho.nodeType === 3) { if (velho.data !== novo.data) velho.data = novo.data; return; }
  for (const { name } of [...velho.attributes]) if (name !== 'style' && !novo.hasAttribute(name)) velho.removeAttribute(name);
  for (const { name, value } of novo.attributes) if (name !== 'style' && velho.getAttribute(name) !== value) velho.setAttribute(name, value);
  if (velho.style.cssText !== novo.style.cssText) velho.style.cssText = novo.style.cssText;
  if ('checked' in novo && velho.checked !== novo.checked) velho.checked = novo.checked;
  trocar(velho, [...novo.childNodes]);
}
function trocar(pai, novos) {
  novos.forEach((n, i) => {
    const no = typeof n === 'string' ? document.createTextNode(n) : n, v = pai.childNodes[i];
    if (!v) pai.append(no);
    else if (v.nodeName !== no.nodeName || v.dataset?.chave !== no.dataset?.chave) v.replaceWith(no);
    else igualar(v, no);
  });
  while (pai.childNodes.length > novos.length) pai.lastChild.remove();
}

const inteiro = (n) => n.toLocaleString('pt-BR');
const curto = (n) => Math.abs(n) < 10_000 ? inteiro(n) : new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
const medida = (n) => n == null ? 'medindo' : curto(n);
const sinal = (n) => (n > 0 ? `+${curto(n)}` : curto(n));
function tempo(ms) {
  const min = Math.max(1, Math.round(ms / 60_000)), h = Math.floor(min / 60);
  if (h >= 48) return `${inteiro(Math.round(h / 24))} dias`;
  return h ? `${h}h${String(min % 60).padStart(2, '0')}` : `${min} min`;
}
const juntar = (lista) => new Intl.ListFormat('pt-BR').format(lista);
const bem = (c) => c.jogando && !c.atencao;
const nomeDe = (c) => c.nick || `Conta ${c.vaga}`;
const luz = (ok) => el('i', { className: `luz ${ok ? 'ok' : 'para'}` });
