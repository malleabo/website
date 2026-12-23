import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readAhead, smallModel, trySmall } from '../public/ai.js';
import { openPage, resolve } from '../public/core.js';
import { catalogs } from '../public/shop.js';

/* The file visitors download, asked the way ui.js asks it. */
const file = readFileSync(new URL('../public/small.bin', import.meta.url)), model = smallModel(file.buffer.slice(file.byteOffset, file.byteOffset + file.length));
const catalog = openPage(catalogs[1], 'home'), deltas = [{ id: 'a', base: 1, why: 'x', page: 'home', ops: [{ op: 'insert', id: 'map', type: 'WorldMap' }, { op: 'insert', id: 'says', type: 'Reviews' }] }];
const hear = (text, last = []) => trySmall({ text, catalog, tree: resolve(catalog, deltas).tree, last, place: 'start' }, model);

test('the small model understands everyday requests without a server', async () => {
  for (const [text, type, props] of [['what is about to run out', 'LowStock'], ['when are we busiest', 'BusyHours'], ['who spends the most with us', 'TopCustomers'], ['how much money did we make', 'Kpi', { metric: 'revenue' }], ['what do i still have to ship', 'OrdersTable', { status: 'unfulfilled' }], ['where do people give up at checkout', 'Funnel']]) {
    const out = await hear(text); assert.equal(out?.kind, 'do', text); assert.equal(out.ops[0].type, type, text); if (props) assert.deepEqual(out.ops[0].props, props, text);
  }
  assert.deepEqual((await hear('get rid of the map'))?.ops, [{ op: 'remove', id: 'map' }]);
  assert.deepEqual((await hear('make it dark'))?.ops, [{ op: 'setting', name: 'theme', value: 'dark' }]);
});

test('opens a page by its name, even before the small model has loaded', async () => {
  const ask = text => trySmall({ text, catalog, tree: resolve(catalog, []).tree, place: 'start' });
  const out = await ask('Show me marketing'); assert.equal(out?.go, 'marketing'); assert.deepEqual(out.ops, [{ op: 'pin', page: 'marketing' }]);
  for (const text of ['show me stock', 'show orders']) assert.equal(await ask(text), null, text); // widgets show those too
});

test('once it has read the options, it answers faster than a server could', async () => {
  const fresh = smallModel(file.buffer.slice(file.byteOffset, file.byteOffset + file.length)), here = { catalog, tree: resolve(catalog, deltas).tree }; await readAhead(here, fresh);
  let read = 0; const t = performance.now(); for (const text of ['which products sell best', 'what do buyers say about us', 'where in the world do we sell']) if (await trySmall({ text, ...here }, fresh)) read++;
  assert.equal(read, 3); assert.ok(performance.now() - t < 1500);
});

test('it leaves the rest to the server', async () => {
  for (const text of ['put the reviews next to the map', 'add marketing to my sidebar', 'something cozy for the evening', 'how did last quarter go', 'write a poem about mugs', 'what is our tax bill']) assert.equal(await hear(text), null, text);
});
