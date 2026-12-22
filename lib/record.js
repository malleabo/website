/* Records the home page's tour: asks the real model each request, in the order visitors see them, and saves its answers.

     npm run dev, then: npm run record [http://localhost:8788] */
import { writeFileSync } from 'node:fs';
import { openPage, propose } from '../public/core.js';
import { catalogs, reply } from '../public/shop.js';

const TOUR = ['show reviews and hide the map', 'make it dark', 'open the orders page', 'add marketing to my sidebar', 'put the sidebar on the right', 'sunset colors, last 90 days'];
const site = process.argv[2] ?? 'http://localhost:8788', deltas = [], tour = [];
let last = [], page = 'overview';
for (const text of TOUR) {
  const t = performance.now(), r = await fetch(site + '/api/ask?app=1', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, deltas, last, version: 1, page }) }), out = await r.json();
  if (out.cached) throw Error('This answer came from the cache, so its time is wrong. Stop the server, delete .wrangler/state/v3/cache, and try again.');
  if (out.kind !== 'do') throw Error(`"${text}": ${JSON.stringify(out)}`);
  console.log(`${text.padEnd(40)} ${reply(out, out.ops.length ? propose(openPage(catalogs[1], page), deltas, out.ops).settings : {})}`);
  deltas.push({ id: 't' + deltas.length, base: 1, why: text, page, ops: out.ops }); page = out.go ?? page; last = out.ops.flatMap(op => ['insert', 'set', 'move', 'resize'].includes(op.op) ? [op.id] : []);
  tour.push({ text, out: { ...out, ms: Math.round(performance.now() - t) } });
}
writeFileSync(new URL('../public/tour.js', import.meta.url), `/* The model's real answers to the tour's requests. Made by \`npm run record\`: don't edit by hand. */\nexport default ${JSON.stringify(tour, null, 1)};\n`);
