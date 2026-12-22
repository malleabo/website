/* Records the home page's tour: asks the real model each request, in the order visitors see them, and saves its answers.

     npm run dev, then: npm run record [http://localhost:8788]

   A "|" marks where someone might pause, so that part gets an answer of its own. */
import { writeFileSync } from 'node:fs';
import { propose } from '../public/core.js';
import { catalogs, reply } from '../public/shop.js';

const TOUR = ['show reviews| and hide the map', 'make it dark', 'when are we busiest?', 'put products first', 'i pack orders, what needs to go out?', 'sunset colors,| last 90 days'];
const site = process.argv[2] ?? 'http://localhost:8788', deltas = [], tour = [];
let last = [];
for (const marked of TOUR) {
  const text = marked.replaceAll('|', ''), steps = [];
  let sofar = '';
  for (const part of marked.split('|')) {
    sofar += part;
    const t = performance.now(), r = await fetch(site + '/api/ask?app=1', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: sofar.trim(), deltas, last, version: 1 }) }), out = await r.json();
    if (out.cached) throw Error('This answer came from the cache, so its time is wrong. Stop the server, delete .wrangler/state/v3/cache, and try again.');
    if (out.kind !== 'do') throw Error(`"${sofar}": ${JSON.stringify(out)}`);
    console.log(`${sofar.padEnd(40)} ${reply(out, propose(catalogs[1], deltas, out.ops).settings)}`); steps.push({ at: sofar.length, out: { ...out, ms: Math.round(performance.now() - t) } });
  }
  const { ops } = steps.at(-1).out; deltas.push({ id: 't' + deltas.length, base: 1, why: text, ops }); last = ops.flatMap(op => ['insert', 'set', 'move', 'resize'].includes(op.op) ? [op.id] : []);
  tour.push({ text, steps });
}
writeFileSync(new URL('../public/tour.js', import.meta.url), `/* The model's real answers to the tour's requests. Made by \`npm run record\`: don't edit by hand. */\nexport default ${JSON.stringify(tour, null, 1)};\n`);
