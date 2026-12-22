import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { reader } from '../public/reader.js';

const file = readFileSync(new URL('../public/reader.bin', import.meta.url));
const model = reader(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));

test('the browser gives the same answers as the training code', () => {
  for (const [text, want, p] of JSON.parse(readFileSync(new URL('reader.json', import.meta.url)))) {
    const { p: got, ...answer } = model.understand(text);
    assert.deepEqual(answer, want, text);
    assert.ok(Math.abs(got - p) < .01, `${text}: ${got} and ${p}`);
  }
});

const everything = Object.fromEntries(model.catalog.names.map(n => [n, true]));

test('a manifest that allows everything changes nothing', () => {
  const same = model.restrict(everything);
  for (const [text] of JSON.parse(readFileSync(new URL('reader.json', import.meta.url)))) assert.deepEqual(same.understand(text), model.understand(text), text);
});

test('the model follows a manifest without retraining', () => {
  const acts = (m, q) => { const r = m.understand(q); return r.action !== 'other' && r.p >= m.cut ? r : null; };
  const { LowStock, ...rest } = everything, metric = ['orders', 'visits', 'refunds', 'conversion'];
  const packer = model.restrict({ ...rest, Kpi: { metric }, TrendChart: { metric: metric.slice(0, 3) } });
  for (const q of ['whats about to run out', 'show low stock', 'how much money did we make', 'revenue chart', 'average order value']) { assert.ok(acts(model, q), q); assert.equal(acts(packer, q), null, q); }
  for (const q of ['how many orders did we get', 'chart of visits', 'what do i need to ship', 'best sellers']) assert.deepEqual(acts(packer, q)?.widget, acts(model, q).widget, q);
  assert.doesNotMatch(JSON.stringify(packer.catalog), /revenue, |LowStock|low stock|takings|money coming in/);
});

test('an odd manifest allows less, never more', () => {
  const names = g => model.restrict(g).catalog.names;
  for (const g of [null, undefined, {}, [], { Kpi: false }, { Kpi: 'yes' }, { Kpi: { metric: null } }, { Kpi: { metric: [] } }, { Kpi: { metric: ['profit'] } }, { Kpi: { colour: ['red'] } }, { LowStock: { threshold: 5 } }, { LowStock: { threshold: { min: 9, max: 2 } } }, { constructor: true }]) assert.deepEqual(names(g), [], JSON.stringify(g));
  assert.equal(model.restrict({}).understand('show revenue').action, 'other');
  assert.deepEqual(model.restrict({ Kpi: { metric: ['orders'], days: [7, 30] } }).restrict(everything).catalog.props[0].metric[2], ['orders']);
  const few = model.restrict({ LowStock: { threshold: { min: 1, max: 10 } } });
  assert.equal(few.understand('stock under 50').action, 'other');
  assert.equal(few.understand('stock under 5').props.threshold, '5');
});

test('encoding the catalog in the browser matches the stored lines', () => {
  const made = model.lines(model.catalog.texts);
  assert.ok(made.every((v, i) => Math.abs(v - model.encoded[i]) < .001));
});
