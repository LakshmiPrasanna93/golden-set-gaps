const test = require('node:test');
const assert = require('node:assert');
const G = require('./engine.js');

const { intents } = G.parseIntents('Refund, 40, high\nOpening hours, 50, low\nClose account, 10, high');

test('reads intents and reports bad lines', () => {
  const r = G.parseIntents('Refund, 40, high\nnonsense\nRefund, 10, low');
  assert.strictEqual(r.intents.length, 1);
  assert.strictEqual(r.errors.length, 2);
});
test('reads cases, and rejects intents it does not know', () => {
  const r = G.parseCases('refund, edge, 4\nRefund, typical\nHolidays, edge, 1', intents);
  assert.deepStrictEqual(r.cases, [{ intent: 'Refund', kind: 'edge', count: 4 }, { intent: 'Refund', kind: 'typical', count: 1 }]);
  assert.strictEqual(r.errors.length, 1);
});
test('risk raises the number of cases needed', () => {
  const p = G.plan(intents, 100);
  const need = (n) => Object.values(p.find((i) => i.name === n).by).reduce((a, b) => a + b);
  assert.ok(need('Refund') > need('Opening hours'));
});
test('a rare intent still gets every kind of case', () => {
  const p = G.plan([{ name: 'a', share: 99, risk: 'high' }, { name: 'b', share: 0, risk: 'low' }], 50);
  for (const k of G.KINDS) assert.ok(p[1].by[k] >= 1);
});
test('no cases means zero coverage', () => {
  assert.strictEqual(G.analyse(intents, [], 60).coverage, 0);
});
test('extra cases in one cell do not hide a gap in another', () => {
  const a = G.analyse(intents, [{ intent: 'Refund', kind: 'typical', count: 1000 }], 60);
  assert.ok(a.coverage < 0.5);
  assert.ok(a.rows[0].gap > 0);
});
test('meeting every target gives full coverage and nothing to write', () => {
  const cases = G.plan(intents, 60).flatMap((i) => G.KINDS.map((k) => ({ intent: i.name, kind: k, count: i.by[k] })));
  const a = G.analyse(intents, cases, 60);
  assert.strictEqual(a.coverage, 1);
  assert.deepStrictEqual(a.next, []);
});
test('suggests ten cases, high risk first', () => {
  const next = G.analyse(intents, [], 60).next;
  assert.strictEqual(next.reduce((n, c) => n + c.add, 0), 10);
  assert.strictEqual(next[0].risk, 'high');
});
test('hidden failure rate matches the rule of three', () => {
  assert.strictEqual(G.hiddenFailure(0), 1);
  assert.ok(Math.abs(G.hiddenFailure(100) - 0.03) < 0.001);
  assert.ok(G.hiddenFailure(10) > G.hiddenFailure(50));
});
