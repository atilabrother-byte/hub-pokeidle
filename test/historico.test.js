const test = require('node:test');
const assert = require('node:assert');
const { Historico, fimDaSemana, noite } = require('../historico');
const H = 3_600_000, M = 60_000;
const c = (o) => ({ nick: 'a', jogando: true, nivel: 10, coins: 100, pvp: null, ...o });
const pvp = (pr, urgente = false) => ({ liga: 'Ouro', pr, relogio: '', urgente });

test('a semana fecha domingo 00:00 de Brasilia', () => {
  const fim = Date.UTC(2027, 0, 3, 3);
  assert.equal(fimDaSemana(Date.UTC(2026, 11, 31, 21)), fim);
  assert.equal(fimDaSemana(fim - 1), fim);
  assert.equal(fimDaSemana(fim), fim + 7 * 24 * H);
});
test('a noite: de dia a ultima, depois das 22h a de agora', () => {
  const t = (d, h) => new Date(2027, 0, d, h).getTime();
  assert.deepEqual(noite(t(2, 10)), { de: t(1, 22), ate: t(2, 8), correndo: false });
  assert.deepEqual(noite(t(2, 23)), { de: t(2, 22), ate: t(2, 23), correndo: true });
  assert.deepEqual(noite(t(2, 3)), { de: t(1, 22), ate: t(2, 3), correndo: true });
});
test('resumo soma ganhos e conta parada e hub fechada', () => {
  let h = new Historico();
  for (let i = 0; i <= 10; i++) h.somar([c({ nivel: 10 + i, coins: 100 + i * 5, jogando: i !== 5 })], 1e12 + i * 2 * M);
  h = new Historico(JSON.parse(JSON.stringify(h.dados()))); // reabriu
  h.somar([c({ nivel: 30, coins: 50 })], 1e12 + 50 * M);
  assert.deepEqual(h.resumo(1e12, 1e12 + H), [{ nick: 'a', de: 1e12, ate: 1e12 + 50 * M, parada: 32 * M, nivelDe: 10, nivelAte: 30, coins: -50 }]);
});
test('lembra da ranqueada so se nao jogou, e uma vez por prazo', () => {
  const fim = Date.UTC(2027, 0, 3, 3), h = new Historico();
  const ver = (t, pr) => { h.somar([c({ pvp: pvp(pr) })], t); return h.pvp([c({ pvp: pvp(pr) })], t); };
  assert.equal(ver(fim - 30 * H, 100).avisar.length, 0);
  assert.equal(ver(fim - 11 * H, 100).avisar.length, 1);
  assert.equal(ver(fim - 10 * H, 100).avisar.length, 0);
  assert.equal(ver(fim - 2 * H, 100).avisar.length, 1);
  const r = ver(fim - 1 * H, 120);
  assert.equal(r.avisar.length, 0); assert.equal(r.lista[0].jogou, true);
});
test('avisa quando o relogio do PR fica urgente', () => {
  const h = new Historico(), t = Date.UTC(2026, 11, 29, 12);
  assert.equal(h.pvp([c({ pvp: pvp(1600, true) })], t).avisar.length, 1);
  assert.equal(h.pvp([c({ pvp: pvp(1600, true) })], t + M).avisar.length, 0);
});
test('desconto por inatividade nao conta como partida', () => {
  const h = new Historico(), t = Date.UTC(2026, 11, 29, 12), ver = (pr, relogio, i) => h.somar([c({ pvp: { ...pvp(pr), relogio } })], t + i * 5000);
  ver(1600, '0:03', 0); ver(1590, '0:00', 1); assert.equal(h.ranqueada.a, undefined);
  ver(1610, '23:59:59', 2); ver(1595, '23:59:50', 3); assert.equal(h.ranqueada.a, t + 15000);
});
