import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { propose, resolve } from '../public/core.js';
import { catalogs, classify, local, plain } from '../public/shop.js';
import { reader } from '../public/reader.js';

const file = readFileSync(new URL('../public/reader.bin', import.meta.url)), model = reader(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
const targets = ['overview', 'revenue', 'orderscount', 'aov', 'conversion', 'visits', 'refunds', 'products', 'orders', 'ship', 'stock'];
const run = (version, ...asks) => asks.reduce((tree, q) => { const r = local(model, q, tree, version); assert.ok(r.ops, `${q}: ${JSON.stringify(r)}`); return r.ops.length ? propose(catalogs[version], [], r.ops, tree) : tree; }, resolve(catalogs[version], []).tree);
const ids = tree => tree.nodes.map(n => n.id);

test('every request offered as a guess is understood', () => {
  const pairs = [...['add', 'remove', 'bigger', 'smaller', 'first', 'last'].flatMap(a => targets.map(t => [a, t])), ...['revenue', 'visits', 'refunds', 'orderscount'].flatMap(t => [['bars', t], ['line', t]]),
    ...['remove', 'bigger', 'smaller', 'first', 'last', 'bars', 'line', 'compact', 'roomy', 'undo', 'clear'].map(a => [a, 'none'])];
  const missed = pairs.filter(([a, t]) => { const r = classify(model, plain(a, t)); return r.a !== a || r.t !== t || r.p < model.cut; }).map(([a, t]) => [plain(a, t), classify(model, plain(a, t))]);
  assert.deepEqual(missed, []);
});

test('the suggestions under the search box work', () => {
  const tree = run(1, 'How are sales doing?', 'Show top products and low stock', 'Put products first', 'Make it compact');
  assert.deepEqual(ids(tree), ['top-products', 'revenue', 'order-count', 'trend-revenue', 'low-stock']);
  assert.equal(tree.density, 'compact');
});

test('works on version 2, which renamed one widget and dropped another', () => {
  assert.deepEqual(run(2, 'top products').nodes.map(n => n.type), ['ProductRanking']);
  assert.match(local(model, 'low stock', { density: 'comfortable', nodes: [] }, 2).reply, /dropped the stock list/);
});

test('"too" and "as well" add, and never remove', () => {
  const tree = run(1, 'show revenue', 'add the visits graph as well', 'add refunds too', 'also low stock');
  assert.deepEqual(ids(tree), ['revenue', 'trend-visits', 'refunds', 'low-stock']);
});

test('a vague word never clears the page', () => {
  for (const q of ['tidy', 'clean this up', 'fix it']) { const r = classify(model, q); assert.ok(r.a !== 'clear' || r.p < model.cut, `${q}: ${JSON.stringify(r)}`); }
});

test('asks for something it can\'t do change nothing', () => {
  for (const q of ['write me a poem', 'email my customers', 'change the mug price to 20']) assert.deepEqual(local(model, q, { density: 'comfortable', nodes: [] }, 1).ops, [], q);
});
