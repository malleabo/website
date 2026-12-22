/* One shop dashboard, before and after Malleabo. The "before" screen is the catalog's base UI. */
import { defineCatalog, propose, resolve } from './core.js';
import { catalogs, load, local } from './shop.js';
import { esc, FAILED, surface } from './ui.js';
const $ = i => document.getElementById(i);

const w = catalogs[1].widgets, n = (id, type, size, props) => ({ id, type, size, props: { ...w[type].defaults, ...props } }), k = (id, metric) => n(id, 'Kpi', 's', { metric });
const catalog = defineCatalog({ version: 1, widgets: w, base: { density: 'comfortable', nodes: [
  k('revenue', 'revenue'), k('order-count', 'orders'), k('aov', 'aov'), k('conversion', 'conversion'),
  n('trend-revenue', 'TrendChart', 'm', { metric: 'revenue' }), n('trend-visits', 'TrendChart', 'm', { metric: 'visits' }),
  n('top-products', 'TopProducts', 'm'), n('orders-table', 'OrdersTable', 'm'),
  n('low-stock', 'LowStock', 'm'), n('trend-refunds', 'TrendChart', 'm', { metric: 'refunds' })] } });

const rm = (...ids) => ids.map(id => ({ op: 'remove', id })), set = (id, prop, value) => ({ op: 'set', id, prop, value }), add = (id, type, size, props) => ({ op: 'insert', id, type, size, props });
const people = {
  pack: ['Packs orders', [
    ['Hide the sales charts and money numbers', rm('revenue', 'aov', 'conversion', 'trend-revenue', 'trend-visits', 'trend-refunds', 'top-products')],
    ['Orders to ship, big and at the top', [set('orders-table', 'status', 'unfulfilled'), set('orders-table', 'title', 'Orders to ship'), set('orders-table', 'limit', 12), set('orders-table', 'size', 'l'), { op: 'move', id: 'orders-table', after: 'start' }]],
    ['Add this week\'s order and refund counts', [set('order-count', 'days', 7), { op: 'move', id: 'order-count' }, add('refunds', 'Kpi', 's', { metric: 'refunds', days: 7 })]]]],
  buy: ['Buys stock', [
    ['I only care about products and stock', rm('revenue', 'order-count', 'aov', 'conversion', 'trend-revenue', 'trend-visits', 'trend-refunds', 'orders-table')],
    ['Warn me earlier, at 35 left', [set('low-stock', 'threshold', 35), { op: 'move', id: 'low-stock', after: 'start' }]],
    ['Rank by units, and chart orders for the quarter', [set('top-products', 'by', 'units'), set('top-products', 'limit', 6), add('trend-orders', 'TrendChart', 'l', { metric: 'orders', days: 90 })]]]],
  ads: ['Runs marketing', [
    ['Drop orders, stock and refunds', rm('orders-table', 'low-stock', 'trend-refunds', 'order-count')],
    ['Traffic first, for the last 90 days', [set('trend-visits', 'days', 90), set('trend-visits', 'size', 'l'), { op: 'move', id: 'trend-visits', after: 'start' }]],
    ['Add a visits count', [{ ...add('visits', 'Kpi', 's', { metric: 'visits' }), after: 'trend-visits' }]]]],
  day: ['Day one', []],
  blank: ['Blank page', [['Start from nothing', rm(...catalog.base.nodes.map(x => x.id))]]],
};
const fresh = () => Object.fromEntries(Object.entries(people).map(([id, [, asks]]) => [id, asks.map(([why, ops], i) => ({ id: id + i, base: 1, why, ops }))]));
const intro = { pack: 'Three requests turned the same app into a packing screen.', buy: 'Same app, set up by the person who orders stock.', ads: 'Same app, set up for watching traffic and sales.', day: 'Identical to today\'s screen, plus a place to ask. Nobody has to relearn anything.', blank: 'An empty page. Ask for the first thing you need.' };

/** The finished screen for one person, for the home page previews. */
export const screenOf = id => resolve(catalog, fresh()[id]).tree;
let redraw = () => {};
/** Opens the page on one person's screen. */
export function show(id) { if (busy) return; after = true; who = id; reply = guess = ''; redraw(); }

let after = false, who = 'pack', edits = fresh(), reply = '', guess = '', busy = false, count = 0;
export function start() {
  const paint = surface($('b-grid'));
  const render = () => {
    const { tree } = resolve(catalog, after ? edits[who] : []); $('b-app').classList.toggle('after', after);
    document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', (b.dataset.tab === 'after') === after));
    document.querySelectorAll('[data-who]').forEach(b => b.setAttribute('aria-pressed', b.dataset.who === who));
    for (const id of ['b-who', 'b-ask', 'b-asks']) $(id).hidden = !after;
    $('b-say').textContent = after ? reply || intro[who] : 'Everyone gets the same ten widgets, whatever their job is.';
    $('b-guess').hidden = !after || !guess; $('b-guess').textContent = guess; $('b-go').disabled = busy;
    $('b-asks').innerHTML = edits[who].length ? '<b>Requests behind this screen</b>' + edits[who].map(d => `<label><input type="checkbox" id="b-${esc(d.id)}" data-d="${esc(d.id)}"${d.off ? '' : ' checked'}>${esc(d.why)}</label>`).join('') + '<button type="button" id="b-reset">Reset</button>' : '';
    paint(tree);
  };
  const commit = (ops, why) => { const tree = propose(catalog, edits[who], ops); edits[who].push({ id: 'x' + ++count, base: 1, why: String(why || 'Change').slice(0, 90), ops }); render(); return tree; };
  const pick = id => { if (busy) return; who = id; reply = guess = ''; render(); };

  $('b-who').innerHTML = Object.entries(people).map(([id, [label]]) => `<button type="button" data-who="${id}">${label}</button>`).join('');
  $('b-who').onclick = e => e.target.dataset.who && pick(e.target.dataset.who);
  document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { if (busy) return; after = b.dataset.tab === 'after'; render(); });
  $('b-asks').onchange = e => { const d = edits[who].find(d => d.id === e.target.dataset.d); if (d) { d.off = !e.target.checked; render(); $('b-' + d.id)?.focus(); } };
  $('b-asks').onclick = e => { if (e.target.id === 'b-reset' && !busy) { edits[who] = fresh()[who]; reply = guess = ''; render(); } };
  const ask = async q => {
    if (!(q = q.trim()) || busy) return; $('b-q').value = ''; guess = '';
    busy = true; reply = 'Thinking...'; render();
    const model = await load().catch(() => null); busy = false;
    if (!model) reply = FAILED;
    else {
      const r = local(model, q, resolve(catalog, edits[who]).tree, 1);
      if (r.undo) reply = edits[who].pop() ? 'Undone.' : 'There\'s nothing to undo.';
      else { reply = r.reply; guess = r.guess ?? ''; if (r.ops.length) commit(r.ops, q); }
    }
    render();
  };
  $('b-ask').onsubmit = e => { e.preventDefault(); ask($('b-q').value); };
  $('b-q').onfocus = () => load().catch(() => {});
  $('b-guess').onclick = () => ask(guess);
  redraw = render; render();
}
