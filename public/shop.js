/* The example store: sample data, the widget catalog, and turning a request into ops with the embedded model. */
import { defineCatalog } from './core.js';
import { reader } from './reader.js';

/* ---------- made-up store data ---------- */
const random = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const usd = n => '$' + Math.round(n).toLocaleString('en-US'), int = n => Math.round(n).toLocaleString('en-US');
/* The last 180 days, rebuilt when the date changes. */
let made = '', series = [];
const days = () => {
  const today = new Date().toISOString().slice(0, 10);
  if (made === today) return series;
  made = today;
  const rnd = random(7);
  return series = [...Array(180)].map((_, i) => {
    const d = new Date(today); d.setUTCDate(d.getUTCDate() - 179 + i);
    const visits = Math.round(900 + i * 4 + (d.getUTCDay() % 6 ? 0 : 320) + rnd() * 260), orders = Math.round(visits * (.024 + rnd() * .012));
    return { label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }), visits, orders, revenue: orders * (52 + rnd() * 22), refunds: Math.round(orders * rnd() * .09) };
  });
};
const PRODUCTS = [['Canvas field tote', 412, 48, 64], ['Enamel camp mug', 655, 18, 9], ['Wool throw', 138, 120, 22], ['Beeswax candle', 540, 24, 4], ['Oak serving board', 171, 65, 31], ['Linen apron', 204, 56, 12], ['Cast iron pan', 96, 89, 3], ['Stoneware bowl', 318, 28, 58]].map(([name, units, price, stock]) => ({ name, units, price, stock, revenue: units * price }));
const rnd = random(11);
const ORDERS = ['Mara Lind', 'Theo Park', 'Ines Costa', 'Jon Abara', 'Priya Nair', 'Sam Whitlow', 'Lena Fox', 'Omar Haddad', 'Ruth Kim', 'Dev Shah', 'Nora Quinn', 'Eli Brandt'].map((customer, i) => ({ order: '#' + (4821 - i), customer, total: 28 + Math.round(rnd() * 210), status: ['unfulfilled', 'fulfilled', 'unfulfilled', 'refunded', 'fulfilled'][i % 5] }));
const M = { revenue: ['Revenue', usd], orders: ['Orders', int], visits: ['Visits', int], refunds: ['Refunds', int], aov: ['Average order', n => '$' + n.toFixed(2)], conversion: ['Conversion', n => (n * 100).toFixed(2) + '%'] };
const total = (m, a) => { const s = k => a.reduce((t, d) => t + d[k], 0); return m === 'aov' ? s('revenue') / s('orders') : m === 'conversion' ? s('orders') / s('visits') : s(m); };
export const query = {
  metric: ({ metric, days: n }) => {
    if (!Object.hasOwn(M, metric) || ![7, 30, 90].includes(n)) throw Error('metric: ' + Object.keys(M) + '; days: 7, 30 or 90');
    return { current: total(metric, days().slice(-n)), previous: total(metric, days().slice(-2 * n, -n)) };
  },
  products: () => PRODUCTS, orders: () => ORDERS,
};
export const METRICS = Object.keys(M);

/* ---------- catalogs ---------- */
const R = [7, 30, 90], DAILY = ['revenue', 'orders', 'visits', 'refunds'];
const ranking = by => ({ about: 'Products ranked by revenue or units', sizes: ['m', 'l'], props: { [by]: ['revenue', 'units'], limit: { min: 3, max: 8 } }, defaults: { [by]: 'revenue', limit: 5 } });
const shared = {
  Kpi: { about: 'One big number against the previous period', sizes: ['s', 'm'], props: { metric: METRICS, days: R }, defaults: { metric: 'revenue', days: 30 } },
  TrendChart: { about: 'A metric per day', sizes: ['m', 'l'], props: { metric: DAILY, days: R, style: ['line', 'bar'] }, defaults: { metric: 'revenue', days: 30, style: 'line' } },
  OrdersTable: { about: 'Recent orders, filterable by status', sizes: ['m', 'l'], props: { status: ['all', 'unfulfilled', 'fulfilled', 'refunded'], limit: { min: 3, max: 12 } }, defaults: { status: 'all', limit: 5 } },
};
export const catalogs = {
  1: defineCatalog({ version: 1, widgets: { ...shared, TopProducts: ranking('by'), LowStock: { about: 'Products at or under a stock threshold', sizes: ['m', 'l'], props: { threshold: { min: 1, max: 70 } }, defaults: { threshold: 12 } } } }),
  2: defineCatalog({ version: 2, widgets: { ...shared, ProductRanking: ranking('rankBy') }, migrations: [{ to: 2, renameWidget: { TopProducts: 'ProductRanking' }, renameProp: { TopProducts: { by: 'rankBy' } } }] }),
};

/* ---------- widgets ---------- */
const rank = p => {
  const k = p.by ?? p.rankBy, a = [...PRODUCTS].sort((x, y) => y[k] - x[k]).slice(0, p.limit);
  return ['Top products by ' + k, a.map(x => `<div class="row"><span>${x.name}</span><span>${k === 'units' ? x.units : usd(x.revenue)}</span><div class="bar"><i style="width:${x[k] / a[0][k] * 100}%"></i></div></div>`).join('')];
};
export const change = p => { const { current: c, previous: b } = query.metric(p), x = (c / b - 1) * 100; return { value: M[p.metric][1](c), text: `${x < 0 ? 'down' : 'up'} ${Math.abs(x).toFixed(1)}%` }; };
export const draw = {
  Kpi: p => { const c = change(p); return [`${M[p.metric][0]}, ${p.days} days`, `<p class="big">${c.value}</p><p class="sub">${c.text[0].toUpperCase() + c.text.slice(1)} on the ${p.days} before</p>`]; },
  TrendChart: p => [`${M[p.metric][0]} per day, ${p.days} days`, '<svg role="img" aria-label="Daily trend"></svg>'],
  TopProducts: rank, ProductRanking: rank,
  OrdersTable: p => [p.status === 'all' ? 'Recent orders' : 'Orders: ' + p.status, `<table><tr><th>Order</th><th>Customer</th><th>Total</th></tr>${ORDERS.filter(o => p.status === 'all' || o.status === p.status).slice(0, p.limit).map(o => `<tr><td>${o.order}</td><td>${o.customer}</td><td>${usd(o.total)}</td></tr>`).join('')}</table>`],
  LowStock: p => [`Stock at ${p.threshold} or under`, PRODUCTS.filter(x => x.stock <= p.threshold).sort((a, b) => a.stock - b.stock).map(x => `<div class="row"><span>${x.name}</span><span>${x.stock} left</span></div>`).join('') || '<p>Nothing is running low.</p>'],
};
export function chart(svg, p) {
  const a = days().slice(-p.days), W = svg.clientWidth || 300, H = svg.clientHeight || 170, mx = Math.max(...a.map(d => d[p.metric])) || 1;
  const x = i => i / (a.length - 1) * (W - 2) + 1, y = v => H - 22 - v / mx * (H - 46), t = (X, Y, s, an) => `<text x="${X}" y="${Y}" text-anchor="${an}">${s}</text>`;
  const pts = a.map((d, i) => x(i).toFixed(1) + ',' + y(d[p.metric]).toFixed(1)).join(' '), bw = W / a.length;
  svg.innerHTML = (p.style === 'bar' ? a.map((d, i) => `<rect x="${i * bw + bw * .12}" width="${bw * .76}" y="${y(d[p.metric])}" height="${H - 22 - y(d[p.metric])}"/>`).join('') : `<polygon points="1,${H - 22} ${pts} ${W - 1},${H - 22}"/><polyline points="${pts}"/>`)
    + t(0, 14, 'Peak ' + M[p.metric][1](mx), 'start') + t(0, H - 4, a[0].label, 'start') + t(W, H - 4, a.at(-1).label, 'end');
}

/* ---------- the embedded model, trained for this shop ---------- */
let loading;
/** Downloads the model once. A failed download is tried again on the next call. */
export const load = () => loading ??= fetch('./reader.bin').then(r => { if (!r.ok) throw Error('model: ' + r.status); return r.arrayBuffer(); }).then(reader).catch(e => { loading = undefined; throw e; });

const LIST = { Overview: 'overview', TopProducts: 'products', LowStock: 'stock' };
/** The model answers in widgets and props. The demo works with an action and a target, such as "remove" and "refunds". */
export function classify(model, text) {
  const { action, widget, props, p } = model.understand(text), act = action === 'change' ? { bar: 'bars', line: 'line' }[props.style] ?? 'add' : action; // adding a widget that's there updates it
  if (act === 'other') return { a: 'other', t: 'other', p };
  if (widget === '-' || widget === 'it') return act === 'add' ? { a: 'other', t: 'other', p } : { a: act, t: 'none', p };
  const t = LIST[widget] ?? (widget === 'OrdersTable' ? props.status === 'unfulfilled' ? 'ship' : 'orders' : Object.keys(metricOf).find(k => metricOf[k] === props.metric) ?? 'other');
  return { a: t === 'other' ? 'other' : act, t, p };
}

/* ---------- from a label to ops ---------- */
const kpi = (metric, days) => ({ id: metric === 'orders' ? 'order-count' : metric, type: 'Kpi', size: 's', props: { metric, days } });
const metricOf = { revenue: 'revenue', orderscount: 'orders', aov: 'aov', conversion: 'conversion', visits: 'visits', refunds: 'refunds' };
const NAME = { overview: 'your sales overview', revenue: 'revenue', orderscount: 'order count', aov: 'average order value', conversion: 'conversion', visits: 'visits', refunds: 'refunds', products: 'top products', orders: 'recent orders', ship: 'orders to ship', stock: 'low stock' };
const matches = (n, t) => t === 'products' ? /^(TopProducts|ProductRanking)$/.test(n.type) : t === 'stock' ? n.type === 'LowStock'
  : t === 'orders' || t === 'ship' ? n.type === 'OrdersTable' && (n.props.status === 'unfulfilled') === (t === 'ship')
  : t === 'overview' ? /^(Kpi|TrendChart)$/.test(n.type) : n.props.metric === metricOf[t];

const SAY = { add: t => `Show ${t}`, remove: t => `Remove ${t}`, bigger: t => `Make ${t} bigger`, smaller: t => `Make ${t} smaller`, first: t => `Move ${t} to the top`, last: t => `Move ${t} to the bottom`, bars: t => `Switch ${t} to bars`, line: t => `Switch ${t} to a line`, compact: () => 'Make it compact', roomy: () => 'Give everything more room', undo: () => 'Undo', clear: () => 'Clear the page' };
/** A plain request the model is sure to understand, to offer when it wasn't sure about the user's own words. */
export const plain = (a, t) => a === 'other' || a === 'add' && t === 'none' ? null : SAY[a](t === 'none' ? 'it' : t === 'overview' ? 'the sales overview' : NAME[t]);
const CANT = 'I can\'t do that here. I can show, move, resize or remove sales, orders, visits, refunds, top products and low stock.';

/** Returns { ops, reply } or { undo }. When the model isn't sure, there are no ops and `guess` may hold a plain request to offer. */
export function local(model, text, tree, version) {
  const cat = catalogs[version].widgets, parts = text.split(/\s*(?:,|;|\band\b|\bthen\b)\s*/i).filter(Boolean);
  if (parts.length > 4) return { ops: [], reply: 'That\'s a lot at once. Try one or two changes at a time.' };
  const ops = [], said = [], work = structuredClone(tree); let prev = 'add';
  for (const part of parts.length ? parts : [text]) {
    let { a, t, p } = classify(model, part);
    const guess = plain(a, t);
    if (!guess) return { ops: [], reply: CANT };
    if (p < model.cut) return { ops: [], reply: 'I\'m not sure I got that. Did you mean this?', guess };
    if (a === 'add' && prev !== 'add' && part.split(' ').length < 4) a = prev;
    prev = a;
    if (a === 'undo') return parts.length === 1 ? { undo: true } : { ops: [], reply: 'Ask for the undo on its own.' };
    if (a === 'clear') { ops.push(...work.nodes.map(n => ({ op: 'remove', id: n.id }))); work.nodes = []; said.push('Cleared the page.'); continue; }
    if (a === 'compact' || a === 'roomy') { ops.push({ op: 'density', value: a === 'compact' ? 'compact' : 'comfortable' }); said.push(a === 'compact' ? 'Tightened the layout.' : 'Gave everything more room.'); continue; }
    if (a === 'add') {
      const days = /\b(week|7)\b/i.test(part) ? 7 : /\b(quarter|90)\b/i.test(part) ? 90 : 30, num = +(part.match(/\b\d+\b/)?.[0] ?? 0), daily = /chart|graph|plot|trend|per day|by day|daily|every day|over time/i.test(part), m = metricOf[t];
      const make = t === 'overview' ? [kpi('revenue', days), kpi('orders', days), { id: 'trend-revenue', type: 'TrendChart', size: 'm', props: { metric: 'revenue', days } }]
        : t === 'products' ? [{ id: 'top-products', type: version === 1 ? 'TopProducts' : 'ProductRanking', size: 'm', props: { [version === 1 ? 'by' : 'rankBy']: /unit|popular|most/i.test(part) ? 'units' : 'revenue', limit: num >= 3 && num <= 8 ? num : 5 } }]
        : t === 'orders' ? [{ id: 'orders-table', type: 'OrdersTable', size: 'm', props: { status: 'all' } }] : t === 'ship' ? [{ id: 'to-ship', type: 'OrdersTable', size: 'm', props: { status: 'unfulfilled' } }]
        : t === 'stock' ? [{ id: 'low-stock', type: 'LowStock', size: 'm', props: { threshold: num >= 1 && num <= 70 ? num : 12 } }]
        : daily && m !== 'aov' && m !== 'conversion' ? [{ id: 'trend-' + m, type: 'TrendChart', size: 'm', props: { metric: m, days, style: /\bbars?\b/i.test(part) ? 'bar' : 'line' } }] : [kpi(m, days)];
      if (make.some(n => !cat[n.type])) { said.push('Version 2.0 of this app dropped the stock list, so I can\'t add it.'); continue; }
      let fresh = 0;
      for (const n of make) {
        const old = work.nodes.find(x => x.id === n.id);
        if (!old) { ops.push({ op: 'insert', ...n }); work.nodes.push(structuredClone(n)); fresh++; }
        else for (const [prop, value] of Object.entries(n.props)) if (old.props[prop] !== value) { ops.push({ op: 'set', id: n.id, prop, value }); old.props[prop] = value; fresh++; }
      }
      const c = m ? change({ metric: m, days }) : t === 'overview' ? change({ metric: 'revenue', days }) : null;
      said.push(!fresh ? `You already have ${NAME[t]} on the page.` : c ? `${M[m ?? 'revenue'][0]}: ${c.value} over ${days} days, ${c.text}.` : `Added ${NAME[t]}.`);
      continue;
    }
    const style = a === 'bars' || a === 'line', hit = work.nodes.filter(n => t === 'none' ? (style ? n.type === 'TrendChart' : n === work.nodes.at(-1)) : matches(n, t)).filter(n => !style || n.type === 'TrendChart');
    if (!hit.length) { said.push(style ? 'There\'s no chart for that on the page.' : t === 'none' ? 'The page is empty.' : `I don't see ${NAME[t]} on the page.`); continue; }
    if (a === 'remove') { for (const n of hit) { ops.push({ op: 'remove', id: n.id }); work.nodes.splice(work.nodes.indexOf(n), 1); } said.push(`Removed ${t === 'none' ? 'it' : NAME[t]}.`); }
    else if (a === 'first' || a === 'last') { const list = a === 'first' ? [...hit].reverse() : hit; for (const n of list) ops.push({ op: 'move', id: n.id, ...(a === 'first' && { after: 'start' }) }); said.push(`Moved ${t === 'none' ? 'it' : NAME[t]} to the ${a === 'first' ? 'top' : 'bottom'}.`); }
    else if (style) { for (const n of hit) ops.push({ op: 'set', id: n.id, prop: 'style', value: a === 'bars' ? 'bar' : 'line' }); said.push(`Switched to ${a === 'bars' ? 'bars' : 'a line'}.`); }
    else {
      let did = 0;
      for (const n of hit) { const s = cat[n.type].sizes, to = s[s.indexOf(n.size) + (a === 'bigger' ? 1 : -1)]; if (to) { ops.push({ op: 'set', id: n.id, prop: 'size', value: to }); n.size = to; did++; } }
      said.push(did ? `Made ${t === 'none' ? 'it' : NAME[t]} ${a}.` : `That's as ${a === 'bigger' ? 'big' : 'small'} as it goes.`);
    }
  }
  return { ops, reply: said.join(' ') };
}
