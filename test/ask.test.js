import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { beforeEach, test } from 'node:test';
import { onRequestPost } from '../functions/api/ask.js';
import { openPage, propose, resolve } from '../public/core.js';
import { catalogs, draw, reply } from '../public/shop.js';

/* D1's prepare/bind/first/run over Node's SQLite, so the real SQL runs. */
function d1() {
  const db = new DatabaseSync(':memory:'); db.exec(readFileSync(new URL('../migrations/0001_usage.sql', import.meta.url), 'utf8'));
  return { prepare: sql => ({ bind: (...args) => ({ first: async () => db.prepare(sql).get(...args) ?? null, run: async () => db.prepare(sql).run(...args) }) }) };
}
let env, picks, calls, small;
beforeEach(() => {
  calls = small = 0; picks = {};
  /* A stand-in for Clef: picks what the test says, and "not mentioned" for the rest. */
  const run = async (_, { questions }) => { if (questions.intent) calls++; else small++; return { answers: Object.fromEntries(Object.entries(questions).map(([k, q]) => {
    if (q.type === 'noul') return [k, { type: 'noul', noul: k === 'helps' ? .95 : .05 }];
    const choice = picks[k] ?? ['(unsaid)', '(absent)', 'missing', 'other'].find(o => o in q.criteria) ?? Object.keys(q.criteria)[0]; return [k, { type: 'choice', choice, probabilities: { [choice]: .95 } }];
  })) }; };
  env = { AI: { run }, DB: d1(), DAILY_CALLS: '100', DAILY_PER_VISITOR: '60' };
});
const post = (app, body = {}, ip = '203.0.113.5') => onRequestPost({ env, waitUntil: p => p, request: new Request('https://malleabo.test/api/ask?app=' + app, { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip }, body: JSON.stringify({ text: 'show visits', deltas: [], last: [], version: app === '2' ? 2 : 1, ...body }) }) });

test('every demo answers, and its edits fit its own catalog', async () => {
  picks = { intent: 'show', widget: 'Kpi: aov' };
  for (const app of ['1', '2', 'before']) {
    const r = await post(app); assert.equal(r.status, 200, app);
    const out = await r.json(), { tree } = resolve(catalogs[app], []);
    assert.ok(propose(catalogs[app], [], out.ops, tree).nodes.some(n => n.props.metric === 'aov'));
    assert.match(reply(out, tree.settings), /^Average order: \$[\d.]+ over 30 days, (up|down) [\d.]+%\.$/);
    assert.deepEqual(out.how[1], { title: 'Which widget shows that?', of: out.how[1].of, picks: [['Kpi: aov', 95]] });
  }
});

test('knows the screen the visitor has now', async () => {
  picks = { intent: 'remove', target: 'low' };
  const out = await (await post('1', { deltas: [{ id: 'a', base: 1, why: 'x', ops: [{ op: 'insert', id: 'low', type: 'LowStock' }] }] })).json();
  assert.deepEqual(out.ops, [{ op: 'remove', id: 'low' }]); assert.equal(reply(out), 'Removed: Low stock.');
});

test('knows the page: opens others, and leaves the locked one alone', async () => {
  picks = { intent: 'go', page: 'stock' };
  const go = await (await post('1', { page: 'overview' })).json(); assert.equal(go.go, 'stock'); assert.equal(reply(go), 'Opened Stock.'); assert.equal(go.how[1].title, 'Which page?');
  picks = { intent: 'remove', target: 'goal' };
  const no = await (await post('1', { page: 'month-end' })).json(); assert.equal(no.reason, 'locked'); assert.match(reply(no), /locked/);
  assert.equal((await post('1', { page: 'nope' })).status, 422);
});

test('refuses unknown demos and bad input without spending anything', async () => {
  for (const app of ['3', '', 'constructor', '__proto__']) assert.equal((await post(app)).status, 404, app);
  assert.equal((await post('1', { text: '' })).status, 400);
  assert.equal((await post('1', { version: 9 })).status, 422);
  assert.equal(calls, 0);
});

test('stops at the daily limits', async () => {
  env.DAILY_PER_VISITOR = '2'; env.DAILY_CALLS = '3'; picks = { intent: 'other' };
  const from = async ip => (await post('1', {}, ip)).status;
  assert.deepEqual([await from('2001:db8:1:2:a::1'), await from('2001:db8:1:2:b::9'), await from('2001:db8:1:2::3')], [200, 200, 429]);
  assert.deepEqual([await from('198.51.100.1'), await from('198.51.100.2')], [200, 503]);
  assert.equal(calls, 3); assert.equal(small, 3); // nothing goes out once the limit is reached
});

test('the same question on the same screen is only asked once', async () => {
  const kept = new Map(); globalThis.caches = { default: { match: async k => kept.get(k.url)?.clone(), put: async (k, r) => { kept.set(k.url, r); } } };
  try {
    picks = { intent: 'show', widget: 'Reviews' };
    const [a, b] = [await (await post('1')).json(), await (await post('1', {}, '198.51.100.7')).json()];
    assert.deepEqual(b, { ...a, cached: true }); assert.equal(calls, 1);
    await post('1', { text: 'something else' }); assert.equal(calls, 2);
  } finally { delete globalThis.caches; }
});

test('the tour is made of edits that fit, one after the other', async () => {
  const deltas = [], { default: tour } = await import('../public/tour.js');
  assert.ok(tour.length >= 5);
  let page = 'home';
  for (const { text, out } of tour) { if (out.ops.length) propose(openPage(catalogs[1], page), deltas, out.ops); deltas.push({ id: text, base: 1, why: text, page, ops: out.ops }); page = out.go ?? page; }
  assert.ok(tour.some(t => t.out.go) && tour.some(t => t.out.ops.some(op => op.op === 'pin')));
});

test('the limits are strings, because Pages drops numbers when it deploys', () => {
  const config = readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8');
  for (const name of ['DAILY_CALLS', 'DAILY_PER_VISITOR']) assert.match(config, new RegExp(`"${name}": "\\d+"`));
});

test('says so when the free AI allowance is used up', async () => {
  env.AI.run = async () => { throw Error('4006: you have used up your daily free allocation of 10,000 neurons'); };
  const r = await post('1'); assert.equal(r.status, 503); assert.match((await r.json()).error, /after midnight UTC/);
  env.AI.run = async () => { throw Error('something else'); };
  assert.equal((await post('1')).status, 502);
});

test('every outcome has something to say, and every widget draws', () => {
  for (const o of [{ kind: 'ask', options: [] }, { kind: 'same', label: 'x' }, { kind: 'cant', reason: 'missing' }, { kind: 'cant', reason: 'absent' }, { kind: 'cant', reason: 'off-topic' }, { kind: 'do', label: 'Show Low stock. Remove Orders list', ops: [{ op: 'insert', type: 'LowStock' }, { op: 'remove', id: 'o' }], unsure: ['x'] }]) assert.ok(reply(o).length > 10);
  assert.equal(reply({ kind: 'do', label: 'Show Goal. Show Reviews. Set theme to dark', ops: [{}, {}] }), 'Here you go: Goal; Reviews. Switched to dark.');
  assert.equal(reply({ kind: 'do', label: 'Show Low stock. Remove Orders list', ops: [{}, {}], unsure: ['juggle'] }), 'Here you go: Low stock. Removed: Orders list. I wasn\'t sure about "juggle".');
  for (const c of Object.values(catalogs)) for (const [type, d] of Object.entries(c.widgets)) for (const period of c.settings.period.values) { const [title, html] = draw[type](d.defaults, { period }, { page: 'overview', home: 'overview', pills: [], more: [] }); assert.ok((title || type === 'Sidebar') && !/undefined|NaN/.test(title + html), type); }
});
