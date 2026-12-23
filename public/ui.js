/* Shared by the home page and the before-and-after page: drawing a tree, and asking the model. */
import { trySmall } from './ai.js';
import { openPage, resolve } from './core.js';
import { dragList } from './drag.js';
import { catalogs, chart, draw } from './shop.js';
export const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
export const calm = matchMedia('(prefers-reduced-motion:reduce)');
const EASE = 'cubic-bezier(.2,.8,.2,1)';

/** Runs a figure up to its value. */
function count(e) {
  const text = e.textContent, m = text.match(/[\d,.]+/); if (!m || calm.matches) return;
  const to = parseFloat(m[0].replaceAll(',', '')), dp = (m[0].split('.')[1] ?? '').length, t0 = performance.now();
  const step = t => { const k = Math.min(1, (t - t0) / 700), v = to * (1 - (1 - k) ** 4); e.textContent = k < 1 ? text.replace(m[0], v.toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp })) : text; if (k < 1 && e.isConnected) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

/** Returns paint(tree, glow): keeps unchanged widgets, slides moved ones, fades others in and out. `glow` lists ids to point out. */
export function surface(grid, frame = grid, act = () => {}) {
  let tree = { nodes: [] }, shown = '', first = true;
  // Side widgets, such as the sidebar, go around the grid.
  const box = document.createElement('div'), side = Object.fromEntries(['top', 'left', 'right'].map(s => { const e = document.createElement('div'); e.className = 'side ' + s; return [s, e]; }));
  box.className = 'frame'; grid.before(box); const mid = document.createElement('div'); mid.className = 'mid'; mid.append(grid, ...[...frame.querySelectorAll('#blank')]); box.append(side.top, side.left, mid, side.right);
  box.addEventListener('click', e => { const b = e.target.closest('[data-open],[data-pin],[data-unpin]'); if (b) act(b.dataset); });
  dragList(box, (move, after) => act({ move, after }));
  const edge = (nodes, nav, glow) => {
    const old = new Map([...box.querySelectorAll('.side > section')].map(e => [e.dataset.id, e])), was = new Map([...old].map(([k, e]) => [k, e.getBoundingClientRect()]));
    for (const e of Object.values(side)) e.replaceChildren(...nodes.filter(n => side[n.side] === e).map(n => {
      const k = JSON.stringify([n.type, n.props, nav]); let w = old.get(n.id);
      if (w?.dataset.k !== k) { w = document.createElement('section'); w.dataset.id = n.id; w.dataset.k = k; const [title, html] = draw[n.type](n.props, tree.settings, nav); w.innerHTML = (title && `<h3>${esc(title)}</h3>`) + html; }
      w.className = 'edge' + (glow.includes(n.id) ? ' glow' : ''); return w;
    }));
    if (!calm.matches && !first) for (const e of box.querySelectorAll('.side > section')) { const a = was.get(e.dataset.id), b = e.getBoundingClientRect(); if (!a || a.x !== b.x || a.y !== b.y) e.animate(a ? [{ transform: `translate(${a.x - b.x}px,${a.y - b.y}px)` }, { transform: 'none' }] : [{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: EASE }); }
  };
  const charts = () => { for (const e of grid.children) { const n = tree.nodes.find(n => n.id === e.dataset.id); if (n?.type === 'TrendChart') chart(e.querySelector('svg'), n.props, tree.settings); } };
  new ResizeObserver(charts).observe(grid);
  /* `nav` is { page, pages }: the open page, and what `listPages` says. */
  return (next, glow = [], nav = { page: '', pages: [] }) => {
    for (const e of grid.children) e.classList.toggle('glow', glow.includes(e.dataset.id));
    const sig = JSON.stringify([next, nav.page]); if (sig === shown) return;
    const period = tree.settings?.period; shown = sig; tree = next;
    grid.classList.toggle('dense', tree.density === 'compact'); frame.dataset.theme = tree.settings?.theme ?? 'light';
    const at0 = new Map([...grid.children].map(e => [e, e.getBoundingClientRect()])), onPage = tree.nodes.filter(n => !n.side);
    edge(tree.nodes.filter(n => n.side), { page: nav.page, home: nav.pages[0]?.id, pills: (tree.pills ?? []).map(id => nav.pages.find(p => p.id === id)).filter(Boolean), more: nav.pages.filter(p => p.movable && !p.pinned) }, glow);
    const old = new Map([...grid.children].filter(e => !e.inert).map(e => [e.dataset.id, e])), was = new Map([...old].map(([k, e]) => [k, at0.get(e)])), fresh = [];
    const now = onPage.map(n => {
      const k = JSON.stringify([n.type, n.props]); let e = old.get(n.id);
      if (!e || e.dataset.k !== k || period !== tree.settings?.period) { e = document.createElement('section'); e.dataset.id = n.id; e.dataset.k = k; const [title, html] = draw[n.type](n.props, tree.settings); e.innerHTML = `<h3>${esc(n.props.title || title)}</h3>${html}`; fresh.push(e); }
      e.className = 'w ' + n.size + (glow.includes(n.id) ? ' glow' : ''); return e;
    });
    const at = grid.getBoundingClientRect(), gone = [...old.values()].filter(e => !onPage.some(n => n.id === e.dataset.id));
    grid.replaceChildren(...now); charts();
    if (calm.matches) return;
    for (const e of fresh) e.querySelectorAll('[data-count]').forEach(count);
    now.forEach((e, i) => {
      const a = was.get(e.dataset.id), b = e.getBoundingClientRect(), delay = first ? i * 45 : 0;
      if (a && a.x === b.x && a.y === b.y && a.width === b.width) return;
      e.animate(a ? [{ transform: `translate(${a.x - b.x}px,${a.y - b.y}px) scale(${a.width / b.width},${a.height / b.height})`, transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }] : [{ transform: 'translateY(26px) scale(.94)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 600, delay, easing: EASE, fill: 'backwards' });
    });
    for (const e of gone) { // stays for a moment, out of the flow, to fade away where it was
      const r = was.get(e.dataset.id); e.inert = true; e.className += ' gone';
      Object.assign(e.style, { left: r.x - at.x + 'px', top: r.y - at.y + 'px', width: r.width + 'px', height: r.height + 'px' }); grid.append(e);
      e.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.88)' }], { duration: 260, easing: 'ease-out', fill: 'forwards' }).onfinish = () => e.remove();
    }
    first = false;
  };
}
/* The number of people in the shop drifts, as it would. */
setInterval(() => { if (!document.hidden) document.querySelectorAll('[data-live]').forEach(e => { e.textContent = Math.max(12, Math.min(38, +e.textContent + Math.round(Math.random() * 4 - 2))); }); }, 2200);

let worker, ready = false, asked = 0;
const waiting = new Map();
/** Starts the small model in small.js, once, and lets it read the options of the page they are on. It is 13 MB, so not for those who asked to save data. */
export function wake(app, page) {
  if (worker || navigator.connection?.saveData) return;
  const mine = worker = new Worker('/small.js', { type: 'module' });
  /* Without it, requests go to the server. The next wake tries again. */
  const drop = () => { mine.terminate(); worker = undefined; ready = false; for (const done of waiting.values()) done(null); waiting.clear(); };
  mine.onerror = drop;
  mine.onmessage = ({ data }) => { if (data.ready === false) drop(); else if (data.ready) ready = true; else { waiting.get(data.id)?.(data.out); waiting.delete(data.id); } };
  mine.postMessage({ app, page });
}
/** The same, once the page has loaded. On a slow connection it waits until they are about to type. Don't wait for an idle moment: the hero's animation leaves a slow phone none. */
export function wakeSoon(app, page) {
  if (/2g|3g/.test(navigator.connection?.effectiveType)) return;
  if (document.readyState === 'complete') wake(app, page); else addEventListener('load', () => wake(app, page), { once: true });
}
const askSmall = request => ready ? new Promise(done => { const id = asked++; waiting.set(id, done); worker.postMessage({ id, ...request }); }) : null;

/** Works out what a request means: here if possible, and otherwise by asking functions/api/ask.js. `app` names the catalog. Errors carry a sentence for the visitor. */
export async function ask(app, { text, deltas, last, version, page }) {
  const t0 = performance.now(), catalog = openPage(catalogs[app], page), took = () => Math.max(1, Math.round(performance.now() - t0));
  // Exact names need no model.
  const own = await trySmall({ text, catalog, tree: resolve(catalog, deltas).tree, last, place: 'start' }) ?? await askSmall({ app, page, text, deltas, last });
  if (own) return { ...own, here: true, ms: took() };
  const r = await fetch(`/api/ask?app=${app}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, deltas, last, version, page }) }).catch(() => null);
  const out = await r?.json().catch(() => null);
  if (!r?.ok || !out?.kind) throw Error(out?.error ?? 'That didn\'t go through. Try asking again.');
  return { ...out, ms: took() };
}
/** Ids of the widgets a change touched, so "make that bigger" has something to mean, and it can be pointed out. */
export const touched = ops => [...new Set(ops.flatMap(op => 'id' in op && op.op !== 'remove' ? [op.id] : op.op === 'pin' || op.op === 'unpin' ? ['sidebar'] : []))];

/** Adds a microphone where the browser can turn speech into text. The words land in the box as they are spoken. */
export function voice(button, input, begin, done) {
  const Speech = window.SpeechRecognition ?? window.webkitSpeechRecognition; if (!Speech) return;
  button.hidden = false; let on = null;
  button.onclick = () => {
    if (on) return on.stop();
    begin();
    on = new Speech(); on.interimResults = true; on.lang = 'en-US'; button.setAttribute('aria-pressed', 'true'); let final = false;
    on.onresult = e => { input.value = [...e.results].map(r => r[0].transcript).join(''); final = e.results[e.results.length - 1].isFinal; };
    on.onend = () => { on = null; button.setAttribute('aria-pressed', 'false'); if (final) done(input.value); };
    on.onerror = e => { if (e.error === 'not-allowed') button.hidden = true; };
    on.start();
  };
}
