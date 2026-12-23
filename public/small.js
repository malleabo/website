/* Runs the small model away from the page, as a worker. Reading the options takes seconds of work, and the page is moving meanwhile.

   In:  { app, page }                               once: load, and read the options of this page
        { id, app, page, text, deltas, last }       a request
   Out: { ready }                                   whether it loaded
        { id, out }                                 what it means, or null if it isn't sure */
import { loadSmall, readAhead, trySmall } from './ai.js';
import { openPage, resolve } from './core.js';
import { catalogs } from './shop.js';

const screen = (app, page, deltas = []) => { const catalog = openPage(catalogs[app], page); return { catalog, tree: resolve(catalog, deltas).tree }; };
let model;
onmessage = async ({ data: { id, app, page, text, deltas, last } }) => {
  if (id === undefined) {
    try { const m = await loadSmall('/small.bin'); await readAhead(screen(app, page), m); model = m; } catch (e) { console.error(e); }
    postMessage({ ready: !!model });
  } else {
    const out = await trySmall({ text, ...screen(app, page, deltas), last, place: 'start' }, model).catch(e => { console.error(e); return null; });
    postMessage({ id, out });
  }
};
