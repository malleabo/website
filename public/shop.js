/* The example store: sample data, the widget catalog, and the small model that reads requests. */
import { defineCatalog } from './core.js';
import { MODEL } from './model.js';

/* ---------- made-up store data ---------- */
const random = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const usd = n => '$' + Math.round(n).toLocaleString('en-US'), int = n => Math.round(n).toLocaleString('en-US');
/* The last 180 days. In UTC, so the server and the browser agree on every figure, and built on
   first use, because a Cloudflare Worker has no clock while it loads. */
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

/* ---------- the small model: hashed words into two linear layers ---------- */
const heads = MODEL.heads.map(h => ({ ...h, w: Int8Array.from(atob(h.w), c => c.charCodeAt(0)) }));
function features(s) {
  const w = s.toLowerCase().replaceAll("'", '').replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(Boolean).map(x => /^\d+$/.test(x) ? '#' : x);
  const f = [...w.map(x => 'w:' + x), ...['^', ...w].map((a, i) => `b:${a} ${w[i] ?? '$'}`)], out = new Set();
  for (const x of w) { const t = `<${x}>`; for (const n of [3, 4]) for (let i = 0; i + n <= t.length; i++) f.push('c:' + t.slice(i, i + n)); }
  for (const g of f) { let h = 2166136261; for (let i = 0; i < g.length; i++) h = Math.imul(h ^ g.charCodeAt(i), 16777619) >>> 0; out.add(((h ^ (h >>> 15)) >>> 0) % MODEL.D); }
  return [...out];
}
export function classify(text) {
  const f = features(text);
  return heads.map(h => {
    const z = h.c.map((_, k) => f.reduce((t, i) => t + h.w[k * MODEL.D + i] * h.s, h.b[k])), top = Math.max(...z), e = z.map(v => Math.exp(v - top)), sum = e.reduce((a, b) => a + b);
    const k = z.indexOf(top); return { label: h.c[k], p: 1 / sum };
  });
}

/* ---------- from a label to ops ---------- */
const kpi = (metric, days) => ({ id: metric === 'orders' ? 'order-count' : metric, type: 'Kpi', size: 's', props: { metric, days } });
const metricOf = { revenue: 'revenue', orderscount: 'orders', aov: 'aov', conversion: 'conversion', visits: 'visits', refunds: 'refunds' };
const NAME = { overview: 'your sales overview', revenue: 'revenue', orderscount: 'order count', aov: 'average order value', conversion: 'conversion', visits: 'visits', refunds: 'refunds', products: 'top products', orders: 'recent orders', ship: 'orders to ship', stock: 'low stock' };
const matches = (n, t) => t === 'products' ? /^(TopProducts|ProductRanking)$/.test(n.type) : t === 'stock' ? n.type === 'LowStock'
  : t === 'orders' || t === 'ship' ? n.type === 'OrdersTable' && (n.props.status === 'unfulfilled') === (t === 'ship')
  : t === 'overview' ? /^(Kpi|TrendChart)$/.test(n.type) : n.props.metric === metricOf[t];

/** Returns { ops, reply } or { undo } when sure, or null to hand the request to a larger model. */
export function local(text, tree, version) {
  const cat = catalogs[version].widgets, parts = text.split(/\s*(?:,|;|\band\b|\bthen\b)\s*/i).filter(Boolean);
  if (parts.length > 4) return null;
  const ops = [], said = [], work = structuredClone(tree); let prev = 'add';
  for (const part of parts.length ? parts : [text]) {
    let [a, t] = classify(part);
    if (Math.min(a.p, t.p) < .8 || a.label === 'other' || t.label === 'other') return null;
    a = a.label; t = t.label;
    if (a === 'add' && prev !== 'add' && part.split(' ').length < 4) a = prev;
    prev = a;
    if (a === 'undo') return parts.length === 1 ? { undo: true } : null;
    if (a === 'clear') { ops.push(...work.nodes.map(n => ({ op: 'remove', id: n.id }))); work.nodes = []; said.push('Cleared the page.'); continue; }
    if (a === 'compact' || a === 'roomy') { ops.push({ op: 'density', value: a === 'compact' ? 'compact' : 'comfortable' }); said.push(a === 'compact' ? 'Tightened the layout.' : 'Gave everything more room.'); continue; }
    if (a === 'add') {
      if (t === 'none') return null;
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
    if (!hit.length) { if (t === 'none' || style) return null; said.push(`I don't see ${NAME[t]} on the page.`); continue; }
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
