/* One shop dashboard, before and after Malleabo. The "before" screen is the catalog's base UI. */
import { listPages, openPage, propose, resolve } from './core.js';
import { catalogs, reply as say } from './shop.js';
import { ask as send, esc, surface, touched, wake } from './ui.js';
const $ = i => document.getElementById(i);

const catalog = openPage(catalogs.before);
const rm = (...ids) => ids.map(id => ({ op: 'remove', id })), set = (id, prop, value) => ({ op: 'set', id, prop, value }), add = (id, type, size, props, after) => ({ op: 'insert', id, type, size, props, ...(after && { after }) }), page = (name, value) => ({ op: 'setting', name, value });
const people = {
  pack: ['Packs orders', [
    ['Hide the money and marketing stuff', rm('revenue', 'conversion', 'visits', 'trend', 'map', 'channels', 'products')],
    ['Orders to send, big and at the top', [set('orders-list', 'status', 'unfulfilled'), { op: 'resize', id: 'orders-list', size: 'l' }, { op: 'move', id: 'orders-list', after: 'start' }]],
    ['Forest colors, just this week', [page('theme', 'forest'), page('period', '7 days')]],
    ['How many come back, and what is running low?', [add('refunds', 'Kpi', 's', { metric: 'refunds' }, 'orders'), add('low-stock', 'LowStock', 'm', {}, 'refunds')]]]],
  buy: ['Buys stock', [
    ['I only care about products and stock', [...rm('revenue', 'orders', 'conversion', 'visits', 'trend', 'map', 'orders-list', 'channels'), add('low-stock', 'LowStock', 'm', {}, 'start')]],
    ['Rank by units sold, and make it bigger', [set('products', 'by', 'units'), { op: 'resize', id: 'products', size: 'm' }]],
    ['Orders per day for the last 90 days', [add('trend-orders', 'TrendChart', 'l', { metric: 'orders' }), page('period', '90 days')]]]],
  ads: ['Runs marketing', [
    ['Drop orders and products', rm('orders-list', 'products', 'orders')],
    ['Where do people give up?', [add('funnel', 'Funnel', 'm', {}, 'start')]],
    ['Traffic by day, as bars, and make it dark', [set('trend', 'metric', 'visits'), set('trend', 'style', 'bar'), page('theme', 'dark')]],
    ['When do people buy?', [add('hours', 'BusyHours', 'm', {}, 'funnel')]]]],
  day: ['Day one', []],
  blank: ['Blank page', [['Start from nothing', rm(...catalog.base.nodes.map(x => x.id))]]],
};
const fresh = () => Object.fromEntries(Object.entries(people).map(([id, [, asks]]) => [id, asks.map(([why, ops], i) => ({ id: id + i, base: 1, page: 'overview', why, ops }))]));
const intro = { pack: 'Four requests turned the same app into a packing screen.', buy: 'Same app, set up by the person who orders stock.', ads: 'Same app, set up for watching traffic and sales.', day: 'Identical to today\'s screen, plus a place to ask. Nobody has to relearn anything.', blank: 'An empty page. Ask for the first thing you need.' };

/** The finished screen for one person, for the home page previews. */
export const screenOf = id => resolve(catalog, fresh()[id]).tree;
let redraw = () => {};
/** Opens the page on one person's screen. */
export function show(id) { if (busy) return; after = true; who = id; at = 'overview'; reply = ''; guesses = []; last = []; redraw(); }

let after = false, who = 'pack', edits = fresh(), reply = '', guesses = [], last = [], busy = false, count = 0;
export function start() {
  let at = 'overview'; const paint = surface($('b-grid'), $('b-app'), ({ open, pin, unpin, move, after: behind }) => { if (busy) return; if (move) { edits[who].push({ id: 'x' + ++count, base: 1, why: 'Move ' + move, page: at, ops: [{ op: 'pin', page: move, after: behind }] }); reply = ''; return render(); } const pinned = open && resolve(view(), after ? edits[who] : []).tree.pills.includes(open); if (after && !pinned) edits[who].push({ id: 'x' + ++count, base: 1, why: (open ? 'Open ' : pin ? 'Add ' : 'Remove ') + (open ?? pin ?? unpin), page: at, ops: [{ op: unpin ? 'unpin' : 'pin', page: open ?? pin ?? unpin }] }); if (open) at = open; reply = ''; render(); }), view = () => openPage(catalogs.before, at);
  const render = () => {
    const { tree } = resolve(view(), after ? edits[who] : []);
    $('b-app').classList.toggle('after', after);
    document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', (b.dataset.tab === 'after') === after));
    document.querySelectorAll('[data-who]').forEach(b => b.setAttribute('aria-pressed', b.dataset.who === who));
    for (const id of ['b-who', 'b-ask', 'b-asks']) $(id).hidden = !after;
    $('b-say').textContent = after ? reply || intro[who] : 'Everyone gets the same nine widgets, whatever their job is.';
    $('b-guess').innerHTML = after ? guesses.map((g, i) => `<button type="button" class="guess" data-g="${i}">${esc(g.label)}</button>`).join('') : ''; $('b-go').disabled = busy;
    $('b-asks').innerHTML = edits[who].length ? '<b>Requests behind this screen</b>' + edits[who].map(d => `<label><input type="checkbox" id="b-${esc(d.id)}" data-d="${esc(d.id)}"${d.off ? '' : ' checked'}>${esc(d.why)}</label>`).join('') + '<button type="button" id="b-reset">Reset</button>' : '';
    paint(tree, after ? last : [], { page: at, pages: listPages(catalogs.before, tree).map(p => after ? p : { ...p, movable: false }) });
  };
  const commit = (ops, why) => { const tree = propose(view(), edits[who], ops); edits[who].push({ id: 'x' + ++count, base: 1, page: at, why: String(why || 'Change').slice(0, 90), ops }); render(); return tree; };
  const pick = id => { if (busy) return; who = id; at = 'overview'; reply = ''; guesses = []; last = []; $('b-q').value = ''; render(); };

  $('b-who').innerHTML = Object.entries(people).map(([id, [label]]) => `<button type="button" data-who="${id}">${label}</button>`).join('');
  $('b-who').onclick = e => e.target.dataset.who && pick(e.target.dataset.who);
  document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { if (busy) return; after = b.dataset.tab === 'after'; render(); });
  $('b-asks').onchange = e => { const d = edits[who].find(d => d.id === e.target.dataset.d); if (d) { d.off = !e.target.checked; render(); $('b-' + d.id)?.focus(); } };
  $('b-asks').onclick = e => { if (e.target.id === 'b-reset' && !busy) { edits[who] = fresh()[who]; reply = ''; guesses = []; last = []; render(); } };
  const apply = ({ ops, undo, go }, why) => { if (undo) { reply = edits[who].pop() ? 'Undone.' : 'There\'s nothing to undo.'; last = []; } else { if (ops.length) { commit(ops, why); last = touched(ops); } if (go) at = go; } };
  let asked = '';
  const ask = async q => {
    if (!(q = q.trim()) || busy) return; guesses = []; asked = q;
    busy = true; reply = 'Thinking...'; render();
    try {
      const out = await send('before', { text: q, deltas: edits[who], last, version: 1, page: at });
      guesses = out.options ?? []; reply = say(out, resolve(view(), edits[who]).tree.settings);
      if (out.kind === 'do') apply(out, q);
    } catch (e) { reply = e.message; }
    busy = false; $('b-q').value = ''; render();
  };
  $('b-q').addEventListener('focus', () => wake('before', at));
  $('b-ask').onsubmit = e => { e.preventDefault(); ask($('b-q').value); };
  $('b-guess').onclick = e => { const g = guesses[e.target.dataset.g]; if (!g || busy) return; guesses = []; reply = say({ kind: 'do', ...g }); apply(g, asked); render(); };
  redraw = render; render();
}
