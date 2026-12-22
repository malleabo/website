/* The example store: sample data, the widget catalogs, and how each widget is drawn. The server imports the catalogs too. */
import { defineCatalog } from './core.js';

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
const ranking = by => ({ name: 'Top products', about: 'Best sellers: products ranked by money or by units sold', sizes: ['m', 'l'], props: { [by]: ['revenue', 'units'], limit: { min: 3, max: 8 } }, defaults: { [by]: 'revenue', limit: 5 } });
const shared = {
  Kpi: { name: 'Key number', about: 'One big number against the previous period: money coming in, how many orders, visitors, returns, average basket, or the share of visitors who buy', sizes: ['s', 'm'], props: { metric: METRICS, days: R }, defaults: { metric: 'revenue', days: 30 } },
  TrendChart: { name: 'Daily chart', about: 'A chart per day of money coming in, orders, visitors or returns', sizes: ['m', 'l'], props: { metric: DAILY, days: R, style: ['line', 'bar'] }, defaults: { metric: 'revenue', days: 30, style: 'line' } },
  OrdersTable: { name: 'Orders list', about: 'The list of single orders with customer and total: all, still to be sent out, sent, or refunded', sizes: ['m', 'l'], props: { status: ['all', 'unfulfilled', 'fulfilled', 'refunded'], limit: { min: 3, max: 12 } }, defaults: { status: 'all', limit: 5 } },
};
export const catalogs = {
  1: defineCatalog({ version: 1, widgets: { ...shared, TopProducts: ranking('by'), LowStock: { name: 'Low stock', about: 'Products that are running out and need reordering', sizes: ['m', 'l'], props: { threshold: { min: 1, max: 70 } }, defaults: { threshold: 12 } } } }),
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

/* The dashboard on the before-and-after page: version 1, starting from a full screen. */
const w = catalogs[1].widgets, n = (id, type, size, props) => ({ id, type, size, props: { ...w[type].defaults, ...props } }), k = (id, metric) => n(id, 'Kpi', 's', { metric });
catalogs.before = defineCatalog({ version: 1, widgets: w, base: { density: 'comfortable', nodes: [
  k('revenue', 'revenue'), k('order-count', 'orders'), k('aov', 'aov'), k('conversion', 'conversion'),
  n('trend-revenue', 'TrendChart', 'm', { metric: 'revenue' }), n('trend-visits', 'TrendChart', 'm', { metric: 'visits' }),
  n('top-products', 'TopProducts', 'm'), n('orders-table', 'OrdersTable', 'm'),
  n('low-stock', 'LowStock', 'm'), n('trend-refunds', 'TrendChart', 'm', { metric: 'refunds' })] } });

/* ---------- what the demo says back ---------- */
const DONE = [[/^Show /, 'Here you go: '], [/^Change /, 'Changed: '], [/^Remove everything$/, 'Cleared the page'], [/^Remove /, 'Removed '], [/^Make bigger: /, 'Made bigger: '], [/^Make smaller: /, 'Made smaller: '], [/^Move to the top: /, 'Moved to the top: '], [/^Move to the bottom: /, 'Moved to the bottom: '], [/^Make everything more compact$/, 'Tightened the layout'], [/^Give everything more room$/, 'Gave everything more room'], [/^Undo the last change$/, 'Undone']];
const past = label => label.split('. ').map(l => { const [from, to] = DONE.find(([r]) => r.test(l)) ?? [/^/, '']; return l.replace(from, to) + '.'; }).join(' ');
/** Turns an outcome into a sentence, with the figure if one was asked for. */
export function reply(outcome) {
  if (outcome.kind === 'ask') return 'I\'m not sure I got that. Did you mean one of these?';
  if (outcome.kind === 'cant') return outcome.reason === 'missing' ? 'This shop\'s dashboard doesn\'t have that. It has sales, orders, visits, refunds, top products and low stock.' : 'That isn\'t something a dashboard can do. Try asking for something you\'d like to see.';
  if (outcome.kind === 'same') return 'It\'s already like that.';
  const add = outcome.ops.length === 1 && outcome.ops[0].op === 'insert' && outcome.ops[0], c = add && add.type === 'Kpi' && change({ metric: 'revenue', days: 30, ...add.props });
  return (c ? `${M[add.props?.metric ?? 'revenue'][0]}: ${c.value} over ${add.props?.days ?? 30} days, ${c.text}.` : past(outcome.label)) + (outcome.unsure ? ` I wasn't sure about "${outcome.unsure.join('" and "')}".` : '');
}
