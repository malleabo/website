/* The demo on the home page: one shop dashboard that changes when you ask. Only deltas are kept. */
import { changesPage, listPages, openPage, propose, resolve } from './core.js';
import { catalogs, reply } from './shop.js';
import { ask as send, calm, esc, surface, touched, voice, wake } from './ui.js';
import recorded from './tour.js';
const $ = i => document.getElementById(i);

const KEY = 'malleabo-demo-5', blank = () => ({ ver: 1, deltas: [], n: 0, last: [], page: 'home' });
let S = blank(), busy = false, said = '', options = [], asked = '', how = null, tour = null;
try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}
/* A shared screen: the edits are in the link. They are checked against the catalog like any others. */
let shared = location.hash.match(/^#s=([\w-]+)$/);
if (shared) try {
  const [ver, edits] = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(shared[1].replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0)))); if (!Object.hasOwn(catalogs, ver)) throw 0;
  S = { ...blank(), ver, deltas: edits.slice(0, 60).map(([why, ops, page], i) => ({ id: 'd' + (i + 1), base: ver, why: String(why).slice(0, 90), page: String(page ?? 'home'), ops: [ops].flat() })), n: edits.length }; said = 'Someone shared this screen with you. Change it as you like.';
} catch { said = 'That link didn\'t work, so here is the usual screen.'; }
const save = () => { if (shared) { shared = null; history.replaceState(null, '', location.pathname); } try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const catalog = () => openPage(catalogs[S.ver], S.page), now = () => resolve(catalog(), S.deltas);
const after = out => { try { return propose(catalog(), S.deltas, out.ops); } catch { return now().tree; } };

/** Requests worth trying. Those that wouldn't change the current screen aren't offered, and a locked page only gets those that work anywhere. */
export const TIPS = [
  ['Show sales, reviews and low stock', (t, p) => !t.nodes.some(n => !n.side) && !locked(p)], ['Add orders and stock to my sidebar', t => !t.pills.includes('orders') && !t.pills.includes('stock') && has(t, 'Sidebar')], ['Put stock first in my sidebar', t => t.pills.length > 1 && t.pills.includes('stock') && t.pills[0] !== 'stock' && has(t, 'Sidebar')], ['When are we busiest?', (t, p) => !has(t, 'BusyHours') && !locked(p)], ['Put products first', (t, p) => t.nodes.find(n => !n.side)?.type !== 'TopProducts' && !locked(p)],
  ['Make it dark', t => t.settings.theme === 'light'], ['Open the orders page', (t, p) => p !== 'orders' && t.pills.includes('orders')], ['Show the sidebar', t => !has(t, 'Sidebar')], ['Put the sidebar on the right', t => side(t) === 'left'], ['Show reviews and hide the map', (t, p) => !has(t, 'Reviews') && has(t, 'WorldMap') && !locked(p)],
  ['Sunset colors, last 90 days', t => t.settings.theme !== 'sunset' || t.settings.period !== '90 days'], ['Put reviews next to sales', t => t.nodes.some(n => n.type === 'Reviews') && t.nodes.some(n => n.type === 'Kpi' && n.props.metric === 'revenue') && Math.abs(t.nodes.findIndex(n => n.type === 'Reviews') - t.nodes.findIndex(n => n.type === 'Kpi' && n.props.metric === 'revenue')) > 1], ['Where do we lose people at checkout?', (t, p) => !has(t, 'Funnel') && !locked(p)], ['Show me marketing', t => !t.pills.includes('marketing')], ['Go back home', (t, p) => p !== 'home'], ['Move the sidebar to the top', t => side(t) === 'right'],
  ['Who is on the site right now?', (t, p) => !has(t, 'LiveNow') && !locked(p)], ['Hide the sidebar', t => has(t, 'Sidebar')], ['Make it candy', t => t.settings.theme !== 'candy'], ['Light colors please', t => t.settings.theme !== 'light'],
];
const locked = p => catalogs[1].pages[p]?.malleable === false, side = t => t.nodes.find(n => n.type === 'Sidebar')?.side;
const has = (t, type) => t.nodes.some(n => n.type === type);

let paint, glow = [];
function render() {
  const { tree, conflicts } = now();
  const page = tour?.page ?? S.page, shown = tour?.tree ?? tree;
  paint(shown, tour?.glow ?? glow, { page, pages: listPages(catalogs[tour ? 1 : S.ver], shown) });
  $('reply').textContent = tour ? tour.say : said || (locked(S.page) ? 'The shop has locked this page. You can still change the colors and the sidebar.' : 'Type what you need above, or say it.');
  $('guess').innerHTML = tour ? '' : options.map((o, i) => `<button type="button" class="guess" data-g="${i}">${esc(o.label)}</button>`).join('');
  $('blank').hidden = shown.nodes.some(n => !n.side); $('undo').disabled = busy || !S.deltas.length || !!tour; $('reset').disabled = $('share').disabled = !S.deltas.length || !!tour;
  $('tips').innerHTML = tour ? '<button type="button" data-stop>Try it yourself</button>' : TIPS.filter(([, fits]) => fits(tree, S.page)).slice(0, 4).map(([t]) => `<button type="button">${t}</button>`).join('');
  const h = tour?.how ?? how;
  $('how').innerHTML = h ? `<b>${h.here ? `Understood in your browser in ${h.ms} ms` : h.ms ? `Decided in ${h.ms} ms` : 'How it decided'}</b>${h.here ? '<p>Nothing was sent anywhere.</p>' : ''}` + h.map(q => `<div><p>${q.title} <span>${q.of} options</span></p>${q.picks.map(([o, p]) => `<div class="pick"><i style="width:${p}%"></i><span>${esc(o.replace(/[()]/g, ''))}</span><em>${p}%</em></div>`).join('')}</div>`).join('') : '';
  document.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === S.ver));
  $('log').innerHTML = S.deltas.length ? S.deltas.map(d => {
    const bad = conflicts.filter(c => c.delta === d.id);
    return `<div class="d${d.off ? ' off' : ''}"><label><input type="checkbox" id="t-${esc(d.id)}" data-d="${esc(d.id)}"${d.off ? '' : ' checked'}>${esc(d.why)}</label><code>${d.page !== 'home' ? `<i>${esc(d.page)}</i><br>` : ''}${d.ops.map(o => esc(JSON.stringify(o))).join('<br>')}</code>${bad.length ? `<p class="bad">Set aside: ${esc(bad.map(c => c.message).join('; '))}</p>` : ''}</div>`;
  }).reverse().join('') : '<div class="d"><label>Nothing saved yet</label><code>Ask the demo for something and its delta appears here.</code></div>';
}
const timed = out => out.here ? Object.assign([], { here: true, ms: out.ms }) : out.how && Object.assign([...out.how], { ms: out.cached ? 0 : out.ms }); // an answer from the cache says nothing about speed

/** Applies what the model worked out, or a guess the visitor picked. */
function apply(out, why) {
  if (out.undo) return undo();
  const tree = out.ops.length ? after(out) : now().tree;
  if (out.ops.length) { S.deltas.push({ id: 'd' + ++S.n, base: S.ver, why: why.slice(0, 90), page: S.page, ops: out.ops }); S.last = glow = touched(out.ops); }
  if (out.go) S.page = out.go;
  said = reply(out, tree.settings);
}
/** Takes back the newest change, and opens the page it was on, so the visitor sees it. */
function undo() {
  const d = S.deltas.pop(); if (!d) { said = 'There\'s nothing to undo.'; return; }
  if (d.ops.some(op => changesPage(catalog(), now().tree, op) || op.op === 'pin' && op.page === S.page)) S.page = d.page; // back to where it was made
  said = 'Undone.'; S.last = glow = [];
}
/** A click in the sidebar, or a pill that was dragged. */
function click({ open, pin, unpin, move, after }) {
  const touring = !!tour; stop(); if (busy || move && touring) return; options = []; glow = []; how = null;
  const page = open ?? pin ?? unpin ?? move, all = listPages(catalog(), now().tree), { name, pinned, movable } = all.find(p => p.id === page);
  if (open && (pinned || !movable)) { S.page = open; said = ''; } // opening a page also gives it its pill
  else if (move) apply({ kind: 'do', label: after === 'start' ? `Move ${name} to the top of the sidebar` : `Move ${name} below ${all.find(p => p.id === after).name}`, ops: [{ op: 'pin', page, after }] }, `Move ${name}`);
  else apply({ kind: 'do', label: open ? `Open ${name}` : pin ? `Add ${name} to the sidebar` : `Take ${name} out of the sidebar`, ops: [{ op: unpin ? 'unpin' : 'pin', page }], go: open }, `${open ? 'Open' : pin ? 'Add' : 'Remove'} ${name}`);
  save(); render();
}
async function ask(text) {
  stop(); if (busy || !(text = text.trim())) return;
  $('q').value = text; busy = true; $('go').disabled = true; options = []; glow = []; said = 'Thinking...'; render();
  try {
    const out = await send(S.ver, { text, deltas: S.deltas, last: S.last, version: S.ver, page: S.page }); asked = text; options = out.options ?? []; how = timed(out); said = reply(out, now().tree.settings);
    if (out.kind === 'do') apply(out, text);
    if (!out.cached) $('last').textContent = `Your last request took ${out.ms} ms, ${out.here ? 'in your browser' : 'there and back'}.`;
  } catch (e) { said = e.message; how = null; }
  busy = false; $('go').disabled = false; $('q').value = ''; save(); render();
}

/* ---------- the tour: real requests and the model's real answers, replayed until the visitor takes over ---------- */
const wait = ms => new Promise(r => setTimeout(r, ms));
async function play() {
  const mine = tour = { say: 'Watch what a few requests do.', tree: now().tree, glow: [], page: 'home' }, live = () => tour === mine; let deltas = [];
  render(); await wait(1500);
  for (const { text, out } of recorded) {
    for (let i = 1; i <= text.length; i++) { if (!live()) return; $('q').value = text.slice(0, i); await wait(text[i - 1] === ' ' ? 75 : 38); }
    await wait(250 + out.ms); if (!live()) return;
    const tree = out.ops.length ? propose(openPage(catalogs[1], mine.page), deltas, out.ops) : resolve(openPage(catalogs[1], out.go ?? mine.page), deltas).tree, was = mine.page; Object.assign(mine, { tree, page: out.go ?? was, glow: touched(out.ops), say: reply(out, tree.settings), how: timed(out) }); $('q').value = ''; render();
    await wait(1900); if (!live()) return;
    deltas = [...deltas, { id: 't' + deltas.length, base: 1, why: text, page: was, ops: out.ops }]; mine.glow = []; render(); await wait(400);
  }
  await wait(1600); if (live()) stop();
}
function stop() { if (!tour) return; tour = null; $('q').value = ''; said = 'Your turn. Type what you need, or say it.'; render(); }

export function start() {
  paint = surface($('grid'), $('app'), click);
  for (const e of ['pointerdown', 'focus']) $('q').addEventListener(e, () => { stop(); wake(S.ver, S.page); });
  addEventListener('keydown', e => { if (tour && !e.metaKey && !e.ctrlKey && e.key.length === 1) { stop(); $('q').focus(); } });
  $('tips').onclick = e => { const b = e.target; if (b.tagName !== 'BUTTON') return; if ('stop' in b.dataset) { stop(); $('q').focus(); } else ask(b.textContent); };
  $('ask').onsubmit = e => { e.preventDefault(); ask($('q').value); };
  $('guess').onclick = e => { const g = options[e.target.dataset.g]; if (!g || busy) return; options = []; apply(g, asked); save(); render(); };
  $('undo').onclick = () => { undo(); options = []; how = null; save(); render(); };
  $('reset').onclick = () => { if (busy) return; S = { ...blank(), ver: S.ver }; said = 'Back to the screen everyone starts with.'; options = []; how = null; glow = []; save(); render(); };
  $('share').onclick = async () => {
    const code = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify([S.ver, S.deltas.filter(d => !d.off).map(d => [d.why, d.ops, d.page])])))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
    const url = location.origin + location.pathname + '#s=' + code;
    try { await navigator.clipboard.writeText(url); said = 'Link copied. Whoever opens it gets your screen.'; } catch { said = url; } render();
  };
  $('log').onchange = e => { const d = S.deltas.find(d => d.id === e.target.dataset.d); if (d) { d.off = !e.target.checked; save(); render(); $('t-' + d.id)?.focus(); } };
  document.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { if (!busy) { S.ver = +b.dataset.v; options = []; save(); render(); } });
  voice($('mic'), $('q'), stop, ask);
  if (!S.deltas.length && !calm.matches && S.ver === 1 && !said && !/^#./.test(location.hash.replace('#home', ''))) play(); else render();
}
