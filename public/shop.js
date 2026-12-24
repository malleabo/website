/* The example store: sample data, the widget catalog, and how each widget is drawn. The server imports the catalog too. */
import { defineCatalog } from './core.js';

/* ---------- made-up store data ---------- */
const random = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const usd = n => '$' + Math.round(n).toLocaleString('en-US'), int = n => Math.round(n).toLocaleString('en-US'), pct = n => Math.round(n * 100) + '%';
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
const PEOPLE = ['Mara Lind', 'Theo Park', 'Ines Costa', 'Jon Abara', 'Priya Nair', 'Sam Whitlow', 'Lena Fox', 'Omar Haddad', 'Ruth Kim', 'Dev Shah', 'Nora Quinn', 'Eli Brandt'];
const rnd = random(11), ORDERS = PEOPLE.map((customer, i) => ({ order: '#' + (4821 - i), customer, total: 28 + Math.round(rnd() * 210), status: ['unfulfilled', 'fulfilled', 'unfulfilled', 'refunded', 'fulfilled'][i % 5] }));
const M = { revenue: ['Revenue', usd], orders: ['Orders', int], visits: ['Visits', int], refunds: ['Refunds', int], aov: ['Average order', n => '$' + n.toFixed(2)], conversion: ['Conversion', n => (n * 100).toFixed(2) + '%'] };
const total = (m, a) => { const s = k => a.reduce((t, d) => t + d[k], 0); return m === 'aov' ? s('revenue') / s('orders') : m === 'conversion' ? s('orders') / s('visits') : s(m); };
const PERIODS = ['30 days', '7 days', '90 days'], length = s => parseInt(s?.period ?? PERIODS[0]);
/** One figure for the period on the page, and for the one before it. */
export const figure = (metric, settings) => {
  const n = length(settings), now = total(metric, days().slice(-n)), was = total(metric, days().slice(-2 * n, -n)), x = (now / was - 1) * 100;
  return { name: M[metric][0], value: M[metric][1](now), change: `${x < 0 ? 'down' : 'up'} ${Math.abs(x).toFixed(1)}%`, days: n };
};

/* ---------- catalog ---------- */
const MONEY = { revenue: 'Money coming in, sales', orders: 'How many orders', visits: 'How many people visit the shop, traffic', refunds: 'How many orders are sent back, returns' };
const ranking = by => ({ name: 'Top products', about: 'Best sellers: which products sell most', sizes: ['s', 'm', 'l'], props: { [by]: ['revenue', 'units'] }, defaults: { [by]: 'revenue' }, meanings: { [by]: { revenue: 'Best sellers by money made', units: 'Best sellers by how many were sold' } } });
const widgets = {
  Kpi: { name: 'Key number', about: 'One big number, compared with the time before', sizes: ['s', 'm', 'l'], props: { metric: Object.keys(M) }, defaults: { metric: 'revenue' }, meanings: { metric: { ...MONEY, aov: 'Average order: how much people spend per order', conversion: 'Conversion: the share of visitors who end up buying' } } },
  TrendChart: { name: 'Daily chart', about: 'A chart over time, day by day', sizes: ['m', 'l'], props: { metric: Object.keys(MONEY), style: ['line', 'bar'] }, defaults: { metric: 'revenue', style: 'line' }, meanings: { metric: MONEY } },
  OrdersTable: { name: 'Orders list', about: 'A list of single orders, with customer and total', sizes: ['m', 'l'], props: { status: ['all', 'unfulfilled', 'fulfilled', 'refunded'] }, defaults: { status: 'all' }, meanings: { status: { all: 'The latest orders, whatever their status', unfulfilled: 'Orders still to pack, ship or send out', fulfilled: 'Orders that were sent', refunded: 'Orders that were refunded' } } },
  WorldMap: { name: 'World map', about: 'Where in the world the orders come from, by country and city', sizes: ['m', 'l'], props: {}, defaults: {} },
  LowStock: { name: 'Low stock', about: 'Products that are running out and need reordering', sizes: ['s', 'm', 'l'], props: {}, defaults: {} },
  BusyHours: { name: 'Busy hours', about: 'Which hours and weekdays people buy most', sizes: ['m', 'l'], props: {}, defaults: {} },
  Channels: { name: 'Channels', about: 'How visitors find the shop: search, email, social media or direct', sizes: ['s', 'm', 'l'], props: {}, defaults: {} },
  Funnel: { name: 'Checkout steps', about: 'Steps from visiting to paying, and where people give up or leave their cart', sizes: ['m', 'l'], props: {}, defaults: {} },
  Goal: { name: 'Monthly goal', about: 'How close sales are to this month\'s goal', sizes: ['s', 'm', 'l'], props: {}, defaults: {} },
  Reviews: { name: 'Reviews', about: 'What customers say: the latest reviews and star ratings', sizes: ['m', 'l'], props: {}, defaults: {} },
  TopCustomers: { name: 'Best customers', about: 'The customers who spend the most', sizes: ['s', 'm', 'l'], props: {}, defaults: {} },
  Sidebar: { name: 'Sidebar', about: 'The menu with the app\'s pages', sizes: ['s'], sides: ['left', 'right', 'top'], props: {}, defaults: {} },
  LiveNow: { name: 'Live visitors', about: 'How many people are in the shop right now, and what they look at', sizes: ['s', 'm', 'l'], props: {}, defaults: {} },
};
const settings = { theme: { about: 'colors and mood', values: ['light', 'dark', 'sunset', 'forest', 'candy'] }, period: { about: 'time period', values: PERIODS } };
const n = (id, type, size, props) => ({ id, type, size, props: { ...widgets[type]?.defaults, ...props } }), k = metric => n(metric, 'Kpi', 's', { metric });
/* The pages the shop prepared, one of them locked. On the landing page, visitors start on an empty one of their own. `pill` says whether their pills start in the sidebar. */
const screen = (...nodes) => ({ density: 'comfortable', nodes: nodes.filter(Boolean) });
const pages = (type, by, stock, pill) => Object.fromEntries(Object.entries({
  ...(pill === 'optional' && { home: { about: 'The visitor\'s own page, which starts empty', pill: false } }),
  overview: { about: 'The main screen: sales, orders and visitors at a glance', base: screen(k('revenue'), k('orders'), k('conversion'), k('visits'), n('trend', 'TrendChart', 'm', { metric: 'revenue' }), n('map', 'WorldMap', 'm'), n('orders-list', 'OrdersTable', 'm'), n('products', type, 's', { [by]: 'revenue' }), n('channels', 'Channels', 's')) },
  orders: { about: 'Packing and sending orders, and refunds', base: screen(n('to-send', 'OrdersTable', 'l', { status: 'unfulfilled' }), k('orders'), k('refunds'), n('trend', 'TrendChart', 'm', { metric: 'orders', style: 'bar' }), n('returned', 'OrdersTable', 'm', { status: 'refunded' }), n('map', 'WorldMap', 'm')) },
  stock: { about: 'Products: best sellers, and what is running low', base: screen(stock && n('low-stock', 'LowStock', 'm'), n('products', type, 'm', { [by]: 'units' }), n('trend', 'TrendChart', 'l', { metric: 'orders' })) },
  marketing: { about: 'For marketing: visitors, and where they come from', pill: 'optional', base: screen(k('visits'), k('conversion'), n('channels', 'Channels', 'm'), n('steps', 'Funnel', 'l'), n('reviews', 'Reviews', 'm'), n('hours', 'BusyHours', 'm')) },
  'month-end': { name: 'Month end', about: 'The monthly figures for the accountant', malleable: false, base: screen(k('revenue'), k('orders'), k('aov'), k('refunds'), n('trend', 'TrendChart', 'm', { metric: 'revenue', style: 'bar' }), n('goal', 'Goal', 's'), n('best', 'TopCustomers', 's')) },
}).map(([id, page]) => [id, { pill, ...page }]));
const frame = [{ id: 'sidebar', type: 'Sidebar', size: 's', side: 'left', props: {} }];
const { TopProducts, LowStock, ...kept } = { ...widgets, TopProducts: ranking('by') };
export const catalogs = {
  1: defineCatalog({ version: 1, settings, frame, widgets: { ...widgets, TopProducts }, pages: pages('TopProducts', 'by', true, 'optional') }),
  /* The before-and-after page shows an app whose menu is already full. */
  before: defineCatalog({ version: 1, settings, frame, widgets: { ...widgets, TopProducts }, pages: pages('TopProducts', 'by', true, true) }),
  /* An update to the shop's own app, for the docs: one widget renamed, one dropped. */
  2: defineCatalog({ version: 2, settings, frame, widgets: { ...kept, ProductRanking: ranking('rankBy') }, pages: pages('ProductRanking', 'rankBy', false, 'optional'), migrations: [{ to: 2, renameWidget: { TopProducts: 'ProductRanking' }, renameProp: { TopProducts: { by: 'rankBy' } } }] }),
};

/* ---------- widgets ---------- */
const row = (a, b, share) => `<div class="row"><span>${a}</span><span>${b}</span>${share === undefined ? '' : `<div class="bar"><i style="width:${share * 100}%"></i></div>`}</div>`;
const spark = m => { const a = days().slice(-24).map((_, i, all) => total(m, days().slice(days().length - all.length + i - 6, days().length - all.length + i + 1))), lo = Math.min(...a), hi = Math.max(...a) || 1; return `<svg class="spark" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true"><polyline points="${a.map((v, i) => `${(i / 23 * 100).toFixed(1)},${(22 - (v - lo) / (hi - lo || 1) * 20).toFixed(1)}`).join(' ')}"/></svg>`; };
const ranked = p => { const by = p.by ?? p.rankBy, a = [...PRODUCTS].sort((x, y) => y[by] - x[by]).slice(0, 5); return s => ['Top products by ' + (by === 'units' ? 'units sold' : 'revenue'), a.map(x => row(x.name, (by === 'units' ? int : usd)(x[by] * length(s) / 30), x[by] / a[0][by])).join('')]; };
/* Land on a 108 by 46 grid of dots, one bit each. Made from Natural Earth, which is in the public domain. */
const LAND = 'AABg/H//AAAAYA8AAAAABg4gf/AAACA/+AgAAwAeX4P8AAYCP////Ah//y/OPwAD/X9/////T///+cPBwHc///////D///wQGAAO///////+Bw//waAAAOf/////kgAgP/8fAACI/////+BgAAH/+/gAFP//////BAAAD///AAC///////AAAAB//+QAB///////AAAAB//+AAA95////+gAAAB//4AAHiy////4AAAAB//gAAHAv///+AAAAAA//gAAA4B////JAAAAAf/AAAH8D////EAAAAAf7AAAH//3///gAAAAAHhAAAP/97///AAAAAADgAAAf//+P/+gAAAAADkgAAf/+/HzwAAAAAAB8IAAf/++DjwgAAAAAAOAAAf//YDB4AAAAAAACAAAf//gBAYQAAAAAAAXAAP//4BARAAAAAAAAfgAH//4AAgQAAAAAAAf4AAH/wABiAAAAAAAA/4AAH/gAAmoAAAAAAA/+AAH/AAAmBAAAAAAA//gAD/AAAQB0AAAAAA//wAD/AAAEBgAAAAAAf/gAD/AAAAAAAAAAAAf/AAD/IAAAGgAAAAAAP/AAH/YAAAewAAAAAAH/AAD+YAAA/wAAAAAAH+AAD+QAAD/4AAAAAAH8AAD8QAAD/8AAAAAAH4AAB8AAAD/8AAAAAAH4AAB4AAAB/8AAAAAAPQAAAgAAABB4AAAAAAPgAAAAAAAAA4CAAAAAOAAAAAAAAAAACAAAAAOAAAAAAAAAAAEAAAAAMAAAAAAAAAAAIAAAAAcAAAAAAAAAAAAAAAAAYgAAAAAAAAAAAAAAAAMAAAAAAAAAAAA';
let land = '';
const dots = () => land ||= [...atob(LAND)].flatMap((c, i) => [...Array(8)].map((_, b) => c.charCodeAt(0) >> (7 - b) & 1 ? `M${(i * 8 + b) % 108} ${Math.floor((i * 8 + b) / 108)}h0` : '')).join('');
const PLACES = [['United States', 41, -84, .34], ['United Kingdom', 52, -1, .19], ['Germany', 51, 10, .14], ['Japan', 36, 139, .11], ['Australia', -33, 150, .09], ['Brazil', -22, -46, .07], ['South Africa', -30, 25, .06]];
const HOURS = [...Array(7)].map((_, d) => [...Array(15)].map((_, h) => Math.min(1, .12 + .5 * Math.exp(-((h - 5) ** 2) / 7) + (d > 4 ? .55 : .3) * Math.exp(-((h - 12) ** 2) / 5) + random(d * 31 + h + 3)() * .16)));
const CHANNELS = [['Search', .41], ['Email', .24], ['Social', .21], ['Direct', .14]];
const STEPS = [['Visited', 1], ['Looked at a product', .46], ['Added to cart', .11], ['Started checkout', .052], ['Paid', .03]];
const REVIEWS = [['Mara L.', 5, 'The throw is even softer than it looks. Buying a second one.'], ['Dev S.', 4, 'Lovely mug. The box arrived a little dented.'], ['Ruth K.', 5, 'The oak board is a beauty, and it came in two days.']];
const LOOKING = ['Wool throw', 'Enamel camp mug', 'Cast iron pan', 'Linen apron'];
const LOCK = '<svg viewBox="0 0 16 16" role="img" aria-label="Locked"><path d="M5 7V5a3 3 0 0 1 6 0v2M4 7h8v6H4z"/></svg>';
/** Each returns a title and its HTML, given its props, the page's settings, and the pages for the sidebar. */
export const draw = {
  Sidebar: (_, s, nav) => ['', `<h3><button type="button" data-open="${nav.home}">Fernhill Goods</button></h3>${nav.pills.length || !nav.more.length ? '' : '<p class="empty">Pages you can add:</p>'}<nav aria-label="Pages">${nav.pills.map(p => `<span class="pill"${p.movable ? ` data-drag="${p.id}"` : ''}><button type="button" data-open="${p.id}"${p.movable ? ' aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"' : ''}${p.id === nav.page ? ' aria-current="page"' : ''}>${p.name}${p.malleable ? '' : LOCK}</button>${p.movable ? `<button type="button" data-unpin="${p.id}" aria-label="Take ${p.name} out of the sidebar">×</button>` : ''}</span>`).join('')}</nav>${nav.more.map(p => `<button type="button" class="more" data-pin="${p.id}">+ ${p.name}</button>`).join('')}`],
  Kpi: ({ metric }, s) => { const f = figure(metric, s); return [`${f.name}, ${f.days} days`, `<p class="big" data-count>${f.value}</p><p class="sub">${f.change[0].toUpperCase() + f.change.slice(1)}</p>${spark(metric)}`]; },
  TrendChart: ({ metric }, s) => [`${M[metric][0]} per day, ${length(s)} days`, `<svg class="trend" role="img" aria-label="${M[metric][0]} per day"></svg>`],
  OrdersTable: ({ status }) => [{ all: 'Latest orders', unfulfilled: 'Orders to send', fulfilled: 'Orders sent', refunded: 'Orders refunded' }[status], `<table><tr><th>Order</th><th>Customer</th><th>Total</th></tr>${ORDERS.filter(o => status === 'all' || o.status === status).slice(0, 5).map(o => `<tr><td>${o.order}</td><td>${o.customer}</td><td>${usd(o.total)}</td></tr>`).join('')}</table>`],
  TopProducts: (p, s) => ranked(p)(s), ProductRanking: (p, s) => ranked(p)(s),
  LowStock: () => ['Running low', PRODUCTS.filter(x => x.stock <= 12).sort((a, b) => a.stock - b.stock).map(x => row(x.name, x.stock + ' left', x.stock / 12)).join('')],
  WorldMap: (_, s) => { const all = total('orders', days().slice(-length(s))); return ['Where orders come from', `<svg class="map" viewBox="-1 -1 109 44" role="img" aria-label="${PLACES.map(([c, , , x]) => `${c} ${pct(x)}`).join(', ')}"><path d="${dots()}"/>${PLACES.map(([, lat, lon, x], i) => { const at = `cx="${((lon + 180) / 360 * 108 - .5).toFixed(1)}" cy="${((78 - lat) / 134 * 46 - .5).toFixed(1)}"`; return `<circle class="ping" ${at} r="${(2 + x * 14).toFixed(1)}" style="animation-delay:${i * -.4}s"/><circle ${at} r="${(.7 + x * 4).toFixed(1)}"/>`; }).join('')}</svg><p class="legend">${PLACES.slice(0, 3).map(([c, , , x]) => `<span><b>${int(all * x)}</b> ${c}</span>`).join('')}</p>`]; },
  BusyHours: () => ['Busiest hours', `<div class="hours" role="img" aria-label="Busiest on weekend evenings, around 8 pm">${HOURS.map((r, d) => `<span>${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][d]}</span>` + r.map(v => `<i style="opacity:${v.toFixed(2)}"></i>`).join('')).join('')}</div><p class="ends"><span>8 am</span><span>3 pm</span><span>10 pm</span></p>`],
  Channels: () => { let at = 0; return ['How people find us', `<div class="ring"><svg viewBox="0 0 42 42" aria-hidden="true">${CHANNELS.map(([, x], i) => { const a = `<circle cx="21" cy="21" r="16" pathLength="100" stroke-dasharray="${x * 100 - 1.5} 100" stroke-dashoffset="${-at * 100}" opacity="${1 - i * .24}"/>`; at += x; return a; }).join('')}</svg><div>${CHANNELS.map(([name, x], i) => `<p><i style="opacity:${1 - i * .24}"></i>${name}<b>${pct(x)}</b></p>`).join('')}</div></div>`]; },
  Funnel: (_, s) => { const all = total('visits', days().slice(-length(s))); return ['From visit to order', STEPS.map(([name, x], i) => `<div class="step"><span>${name}</span><div><i style="width:${Math.max(2, x ** .6 * 100)}%"></i></div><b>${int(all * x)}</b><em>${i ? pct(1 - x / STEPS[i - 1][1]) + ' leave' : ''}</em></div>`).join('')]; },
  Goal: () => { const now = total('revenue', days().slice(-24)), goal = Math.round(now / .83 / 1000) * 1000; return ['This month\'s goal', `<div class="goal"><svg viewBox="0 0 42 42" aria-hidden="true"><circle cx="21" cy="21" r="17" class="track"/><circle cx="21" cy="21" r="17" pathLength="100" stroke-dasharray="${now / goal * 100} 100"/><text x="21" y="24" text-anchor="middle">${pct(now / goal)}</text></svg><p><b>${usd(now)}</b><span>of ${usd(goal)}</span></p></div>`]; },
  Reviews: () => ['Latest reviews', REVIEWS.map(([who, stars, text]) => `<div class="review"><b role="img" aria-label="${stars} of 5 stars">${'★'.repeat(stars)}<i>${'★'.repeat(5 - stars)}</i></b><p>${text}</p><span>${who}</span></div>`).join('')],
  TopCustomers: (_, s) => ['Best customers', [812, 640, 588, 431, 390].map((v, i) => row(PEOPLE[(i * 5 + 2) % 12], usd(v * length(s) / 30), v / 812)).join('')],
  LiveNow: () => ['In the shop right now', `<p class="big live"><i></i><span data-live>23</span></p>${LOOKING.slice(0, 3).map((x, i) => row(x, [9, 6, 4][i])).join('')}`],
};
export function chart(svg, p, settings) {
  const a = days().slice(-length(settings)), W = svg.clientWidth || 300, H = svg.clientHeight || 170, mx = Math.max(...a.map(d => d[p.metric])) || 1;
  const x = i => i / (a.length - 1) * (W - 2) + 1, y = v => H - 22 - v / mx * (H - 46), t = (X, Y, s, an) => `<text x="${X}" y="${Y}" text-anchor="${an}">${s}</text>`;
  const pts = a.map((d, i) => x(i).toFixed(1) + ',' + y(d[p.metric]).toFixed(1)).join(' '), bw = W / a.length;
  svg.innerHTML = (p.style === 'bar' ? a.map((d, i) => `<rect x="${i * bw + bw * .12}" width="${bw * .76}" y="${y(d[p.metric])}" height="${H - 22 - y(d[p.metric])}"/>`).join('') : `<polygon points="1,${H - 22} ${pts} ${W - 1},${H - 22}"/><polyline pathLength="1" points="${pts}"/>`)
    + t(0, 14, 'Peak ' + M[p.metric][1](mx), 'start') + t(0, H - 4, a[0].label, 'start') + t(W, H - 4, a.at(-1).label, 'end');
}

/* ---------- what the demo says back ---------- */
const DONE = [[/^Show (.+) (above|below|next to|to the left of) (.+)$/, 'Added $1 $2 $3'], [/^Show (.+) at the top$/, 'Added at the top: $1'], [/^Show (.+) at the bottom$/, 'Added at the bottom: $1'], [/^Show /, 'Here you go: '], [/^Change /, 'Changed: '], [/^Open (.+)$/, 'Opened $1'], [/^Add (.+) to the sidebar$/, 'Added $1 to the sidebar'], [/^Take (.+) out of the sidebar$/, 'Took $1 out of the sidebar'], [/^Move (.+) (above|below|next to|to the left of) (.+)$/, 'Moved $1 $2 $3'], [/^Move (.+) to the (top|end) of the sidebar$/, 'Moved $1 to the $2 of the sidebar'], [/^Swap (.+)$/, 'Swapped $1'], [/^Sort the sidebar by name$/, 'Sorted the sidebar by name'], [/^Move (.+) to the (left|right|top)$/, 'Moved $1 to the $2'], [/^Set theme to (.+)$/, 'Switched to $1'], [/^Set period to (.+)$/, 'Everything now covers $1'], [/^Remove everything$/, 'Cleared the page'], [/^Remove /, 'Removed: '], [/^Make bigger: /, 'Made bigger: '], [/^Make smaller: /, 'Made smaller: '], [/^Move to the top: /, 'Moved to the top: '], [/^Move to the bottom: /, 'Moved to the bottom: '], [/^Make everything more compact$/, 'Tightened the layout'], [/^Give everything more room$/, 'Gave everything more room'], [/^Undo the last change$/, 'Undone']];
const past = label => label.split('. ').map(l => { const [from, to] = DONE.find(([r]) => r.test(l)) ?? [/^/, '']; return l.replace(from, to) + '.'; })
  .reduce((all, l) => { const was = all.at(-1), same = was && ['Here you go: ', 'Removed: '].find(s => was.startsWith(s) && l.startsWith(s)); if (same) all[all.length - 1] = was.slice(0, -1) + '; ' + l.slice(same.length); else all.push(l); return all; }, []).join(' ');
/** Turns an outcome into a sentence, with the figure if one was asked for. `settings` are those of the page afterwards. */
export function reply(outcome, settings) {
  if (outcome.kind === 'ask') return outcome.options.length > 1 ? 'Did you mean one of these?' : 'Would this help?';
  if (outcome.kind === 'cant') return { missing: 'This shop\'s dashboard doesn\'t have that. It knows about sales, orders, visitors, products, customers and reviews.', absent: 'That isn\'t on the screen.', 'no-room': 'With these widths, they can\'t be placed like that. Make one wider or narrower first.', locked: 'The shop has locked this, so it stays as it is. You can still change the colors and the sidebar.', 'off-topic': 'That isn\'t something a dashboard can do. Try asking for something you\'d like to see.' }[outcome.reason];
  if (outcome.kind === 'same') return 'It\'s already like that.';
  const add = outcome.ops.length === 1 && outcome.ops[0].op === 'insert' && outcome.ops[0].type === 'Kpi' && figure(outcome.ops[0].props?.metric ?? 'revenue', settings);
  return (add ? `${add.name}: ${add.value} over ${add.days} days, ${add.change}.` : past(outcome.label)) + (outcome.unsure ? ` I wasn't sure about "${outcome.unsure.join('" and "')}".` : '');
}
