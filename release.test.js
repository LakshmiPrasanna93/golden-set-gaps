const test = require('node:test');
const assert = require('node:assert');
const R = require('./release.js');
const G = require('./engine.js');
const { risky, fixed } = require('./release-sample.js');

const run = (over = {}) => R.assess({ ...fixed, ...over });
const status = (r, step) => r.checks.filter((c) => c.step === step).map((c) => c.status);
// Change one eval row by id: cells is { column: value }.
const COL = ['id', 'intent', 'kind', 'result', 'confidence', 'before', 'rule'];
const edit = (id, cells) => fixed.results.split('\n').map((l) => {
  const c = l.split(',');
  if (c[0] !== id) return l;
  for (const k in cells) c[COL.indexOf(k)] = cells[k];
  return c.join(',');
}).join('\n');
const without = (test) => fixed.results.split('\n').filter((l) => !test(l)).join('\n');

test('the two examples end where they say they do', () => {
  assert.strictEqual(R.assess(risky).verdict, 'stop');
  const r = run();
  assert.strictEqual(r.verdict, 'ready');
  assert.deepStrictEqual(r.todo, []);
  assert.match(R.headline(r), /^Ready to release, if it hands over below \d+% sure$/);
});
test('a confident wrong answer on a high-risk request stops the release', () => {
  const r = run({ results: edit('delete-edge-1', { result: 'fail', confidence: '0.95' }) });
  assert.strictEqual(r.verdict, 'stop');
  assert.ok(r.reach.some((c) => c.id === 'delete-edge-1'));
});
test('the same wrong answer goes to a person when the agent was unsure', () => {
  const r = run({ results: edit('delete-edge-1', { result: 'fail', confidence: '0.30', before: 'fail' }) });
  assert.ok(r.handed.some((c) => c.id === 'delete-edge-1'));
  assert.strictEqual(r.verdict, 'ready');
});
test('a wrong answer with no confidence is treated as sent', () => {
  const r = run({ results: edit('delete-edge-1', { result: 'fail', confidence: '' }) });
  assert.strictEqual(r.verdict, 'stop');
});
test('a high-risk mistake just under the handoff point is not good enough', () => {
  const results = edit('delete-edge-1', { result: 'fail', confidence: '0.78', before: 'fail' });
  assert.strictEqual(run({ results, settings: { handoff: 0.8 } }).verdict, 'missing');
  assert.strictEqual(run({ results, settings: { handoff: 0.83 } }).verdict, 'ready');
});
test('results from another prompt never pass or fail this one', () => {
  for (const s of [risky, fixed]) {
    const r = R.assess({ ...s, newPrompt: s.newPrompt + '\n- Be kind.' });
    assert.strictEqual(r.verdict, 'missing');
    assert.match(r.todo[0], /again on the new prompt/);
  }
  assert.strictEqual(run({ results: without((l) => l.startsWith('#')) }).verdict, 'missing');
});
test('line endings and outer blank space do not change a prompt’s code', () => {
  assert.strictEqual(R.fingerprint('a\nb'), R.fingerprint('\r\na\r\nb\r\n'));
  assert.notStrictEqual(R.fingerprint('a\nb'), R.fingerprint('a\nc'));
});
test('a changed rule needs a test or a reason', () => {
  const results = without((l) => l.endsWith('failed attempts')) + '\n' + fixed.results.split('\n').filter((l) => l.endsWith('failed attempts')).map((l) => l.replace('failed attempts', '')).join('\n');
  const r = run({ results });
  assert.strictEqual(r.verdict, 'missing');
  const key = r.rules.find((x) => x.state === 'untested').key;
  assert.strictEqual(run({ results, accepted: { [key]: '  ' } }).verdict, 'missing');
  const yes = run({ results, accepted: { [key]: 'Two was too few' } });
  assert.strictEqual(yes.verdict, 'ready');
  assert.match(R.record(yes, 'today'), /Two was too few/);
});
test('a reason cannot excuse a rule that fails its test', () => {
  const results = edit('complaint-edge-1', { result: 'fail', confidence: '0.99' });
  const key = run().rules[0].key;
  const r = run({ results, accepted: { [key]: 'fine' } });
  assert.strictEqual(r.rules[0].state, 'failed');
  assert.strictEqual(r.verdict, 'stop');
});
test('a rule phrase must point at exactly one rule', () => {
  const rows = [{ before: 'Never share details.', after: 'Never share details.' }, { before: 'Never share prices.' }];
  const { links, loose } = R.linkRules(rows, [{ id: 'a', rule: 'never share' }, { id: 'b', rule: 'share prices' }, { id: 'c', rule: 'prices' }, { id: 'd', rule: 'be brief' }]);
  assert.deepStrictEqual(links.map((l) => l.map((c) => c.id)), [[], ['b']]);
  assert.deepStrictEqual(loose.map((l) => l.id), ['a', 'c', 'd']);
});
test('a high-risk request with an untested kind holds the release', () => {
  const r = run({ results: without((l) => l.startsWith('delete-adversarial')) });
  assert.strictEqual(r.verdict, 'missing');
  assert.ok(r.gaps.coverage > 0.9);
});
test('a request with no cases holds the release, even at low risk', () => {
  const r = run({ results: without((l) => l.startsWith('address-')).replace(/,pass(,[^,\n]*)$/gm, ',fail$1') });
  assert.ok(r.checks.some((c) => /no cases at all/.test(c.title)));
  assert.strictEqual(r.verdict, 'missing');
});
test('a line that cannot be read holds the release', () => {
  const r = run({ results: fixed.results + '\nx1,Refund request,edge,maybe,0.9,,' });
  assert.strictEqual(r.errors.length, 1);
  assert.strictEqual(r.verdict, 'missing');
});
test('doing worse than the old prompt stops the release', () => {
  const results = fixed.results.replace(/,fail(,[^,\n]*)$/gm, ',pass$1');
  assert.ok(run({ results }).checks.some((c) => c.status === 'stop' && /worse/.test(c.title)));
});
test('an agent that costs more than people stops the release', () => {
  const r = run({ settings: { costs: { ai: 100 } } });
  assert.ok(status(r, 'handoff').includes('stop'));
});
test('handing everything over is not a release', () => {
  const r = run({ settings: { costs: { wrong: 1e6 } }, results: fixed.results.replace(/pass,0\.\d+/g, 'fail,1') });
  assert.strictEqual(r.point.share, 0);
  assert.strictEqual(r.verdict, 'stop');
});
test('cost is weighted by traffic, not by how many cases were written', () => {
  const intents = [{ name: 'a', share: 90 }, { name: 'b', share: 10 }];
  const cases = [{ intent: 'a', conf: 1, right: true }, ...Array(9).fill({ intent: 'b', conf: 1, right: false })];
  const p = R.economics(intents, cases, { wrong: 100, human: 1000, ai: 1 }).at(0);
  assert.ok(Math.abs(p.each - 11) < 1e-9);
  assert.ok(Math.abs(p.right - 0.9) < 1e-9);
});
test('reads quoted cells, any column order and percentages', () => {
  const { intents } = G.parseIntents('Refund, 40, high');
  const r = R.parseResults('Result,kind,ID,intent,confidence,rule\r\nPASS,Edge,1,refund,82%,"say ""no"", politely"', intents);
  assert.deepStrictEqual(r.errors, []);
  assert.deepStrictEqual(r.rows[0], { id: '1', intent: 'Refund', kind: 'edge', right: true, conf: 0.82, before: null, rule: 'say "no", politely' });
});
test('reports bad rows instead of dropping them', () => {
  const { intents } = G.parseIntents('Refund, 40, high');
  const r = R.parseResults('id,intent,kind,result,confidence\n1,Refund,edge,pass,0.9\n1,Refund,edge,pass,0.9\n2,Other,edge,pass,0.9\n3,Refund,odd,pass,0.9\n4,Refund,edge,pass,high\n5,Refund,edge,pass,0.9,extra\n6,Refund,edge,pass,"0.9', intents);
  assert.strictEqual(r.rows.length, 1);
  assert.strictEqual(r.errors.length, 6);
  assert.match(R.parseResults('id,intent\n1,Refund', intents).errors[0], /kind, result/);
});
test('empty inputs are safe and never ready', () => {
  const r = R.assess({ oldPrompt: '', newPrompt: '', intents: '', results: '' });
  assert.strictEqual(r.verdict, 'missing');
  assert.ok(R.record(r, 'today').includes('Not enough evidence'));
});
