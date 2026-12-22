/* Shared by the landing demo and the before-and-after page: drawing a tree, and asking the large model. */
import { draw, chart, query, METRICS } from './shop.js';
export const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
export const calm = matchMedia('(prefers-reduced-motion:reduce)');

/** Returns paint(tree): keeps unchanged widgets, slides moved ones, fades in new ones. */
export function surface(grid) {
  let tree = { nodes: [] }, shown = '';
  const charts = () => { for (const e of grid.children) { const n = tree.nodes.find(n => n.id === e.dataset.id); if (n?.type === 'TrendChart') chart(e.querySelector('svg'), n.props); } };
  new ResizeObserver(charts).observe(grid);
  return next => {
    const sig = JSON.stringify(next); if (sig === shown) return;
    shown = sig; tree = next; grid.classList.toggle('dense', tree.density === 'compact');
    const old = new Map([...grid.children].map(e => [e.dataset.id, e])), was = new Map([...old].map(([k, e]) => [k, e.getBoundingClientRect()]));
    grid.replaceChildren(...tree.nodes.map(n => {
      const k = JSON.stringify(n); let e = old.get(n.id);
      if (!e || e.dataset.k !== k) { e = document.createElement('section'); e.className = 'w ' + n.size; e.dataset.id = n.id; e.dataset.k = k; const [title, html] = draw[n.type](n.props); e.innerHTML = `<h3>${esc(n.props.title || title)}</h3>${html}`; }
      return e;
    }));
    charts();
    if (!calm.matches) [...grid.children].forEach((e, i) => {
      const a = was.get(e.dataset.id), b = e.getBoundingClientRect();
      e.animate(a ? [{ transform: `translate(${a.x - b.x}px,${a.y - b.y}px)` }, { transform: 'none' }] : [{ transform: 'translateX(-60px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 550, delay: a ? 0 : i * 40, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
    });
  };
}

const big = window.claude?.use ? Promise.resolve(window.claude.use('sample')).catch(() => null) : Promise.resolve(null);
export const problem = e => e?.code === 'not_granted' ? 'This one needs the large model, which isn\'t connected here. Try "show top products" or "make it compact".'
  : e?.code === 'rate_limited' ? 'The large model is busy. Wait a minute, then ask again.' : 'That didn\'t go through. Try asking again.';
export async function askBig({ q, catalog, tree, chat, commit, onText }) {
  const sample = await Promise.race([big, new Promise(r => setTimeout(r, 8000, null))]);
  if (!sample) throw { code: 'not_granted' };
  const tools = [
    { name: 'patch_ui', description: 'Change this user\'s dashboard. Ops apply in order, all or nothing.', inputSchema: { type: 'object', required: ['why', 'ops'], properties: { why: { type: 'string', description: 'Short label for this change' }, ops: { type: 'array', items: { type: 'object', required: ['op'], properties: { op: { enum: ['insert', 'set', 'move', 'remove', 'density'] }, id: { type: 'string' }, type: { type: 'string' }, props: { type: 'object' }, size: { enum: ['s', 'm', 'l'] }, after: { type: 'string', description: 'id of a widget, or "start"; omit for the end' }, prop: { type: 'string', description: 'For set: a prop name, "title" or "size"' }, value: {} } } } } }, execute: ({ why, ops }) => ({ widgets: commit(ops, why).nodes }) },
    { name: 'query_store', description: 'Read store data. "metric" needs metric and days (7, 30, 90) and also returns the previous period.', inputSchema: { type: 'object', required: ['name'], properties: { name: { enum: ['metric', 'products', 'orders'] }, metric: { enum: METRICS }, days: { enum: [7, 30, 90] } } }, execute: a => { if (!Object.hasOwn(query, a.name)) throw Error('unknown query'); return query[a.name](a); } }];
  const prompt = `You are the assistant inside an online shop's dashboard, shaping the page for the user with patch_ui as you talk.
Use only the catalog. Add a widget when they want to see or track something; for a one-off question just answer. Use query_store for every figure you state. Change only what they ask for; prefer set over remove plus insert. Sizes on a 12 column grid: s=3, m=6, l=12. If the catalog can't do it, say so and offer the nearest thing. Reply in one or two short plain sentences, no markdown, without describing JSON or tools.
CATALOG: ${JSON.stringify(catalog.widgets)}
CURRENT UI: ${JSON.stringify(tree)}
CONVERSATION: ${JSON.stringify(chat.slice(-8).map(({ role, text }) => ({ role, text })))}
USER: ${q}`;
  return (await sample(prompt, { tools, cache: false, modelTier: 'default', onText: ({ text }) => onText(text) })).text || 'Done.';
}
