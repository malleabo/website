/* Shared by the landing demo and the before-and-after page: drawing a tree, and asking the model. */
import { draw, chart } from './shop.js';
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
/** Asks functions/api/ask.js what a request means. `app` names the catalog. Errors carry a sentence for the visitor. */
export async function ask(app, { text, deltas, last, version }) {
  const r = await fetch(`/api/ask?app=${app}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, deltas, last, version }) }).catch(() => null);
  const out = await r?.json().catch(() => null);
  if (!r?.ok || !out?.kind) throw Error(out?.error ?? 'That didn\'t go through. Try asking again.');
  return out;
}
/** Ids of the widgets a change touched, so "make that bigger" has something to mean. */
export const touched = ops => ops.flatMap(op => op.op === 'density' || op.op === 'remove' ? [] : [op.id]);
