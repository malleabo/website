/* Shared by the home page and the before-and-after page: drawing a tree, and asking the model. */
import { draw, chart } from './shop.js';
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
export function surface(grid, frame = grid) {
  let tree = { nodes: [] }, shown = '', first = true;
  const charts = () => { for (const e of grid.children) { const n = tree.nodes.find(n => n.id === e.dataset.id); if (n?.type === 'TrendChart') chart(e.querySelector('svg'), n.props, tree.settings); } };
  new ResizeObserver(charts).observe(grid);
  return (next, glow = []) => {
    for (const e of grid.children) e.classList.toggle('glow', glow.includes(e.dataset.id));
    const sig = JSON.stringify(next); if (sig === shown) return;
    const period = tree.settings?.period; shown = sig; tree = next;
    grid.classList.toggle('dense', tree.density === 'compact'); frame.dataset.theme = tree.settings?.theme ?? 'light';
    const old = new Map([...grid.children].filter(e => !e.inert).map(e => [e.dataset.id, e])), was = new Map([...old].map(([k, e]) => [k, e.getBoundingClientRect()])), fresh = [];
    const now = tree.nodes.map(n => {
      const k = JSON.stringify([n.type, n.props]); let e = old.get(n.id);
      if (!e || e.dataset.k !== k || period !== tree.settings?.period) { e = document.createElement('section'); e.dataset.id = n.id; e.dataset.k = k; const [title, html] = draw[n.type](n.props, tree.settings); e.innerHTML = `<h3>${esc(n.props.title || title)}</h3>${html}`; fresh.push(e); }
      e.className = 'w ' + n.size + (glow.includes(n.id) ? ' glow' : ''); return e;
    });
    const at = grid.getBoundingClientRect(), gone = [...old.values()].filter(e => !tree.nodes.some(n => n.id === e.dataset.id));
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

/** Asks functions/api/ask.js what a request means. `app` names the catalog. Errors carry a sentence for the visitor. */
export async function ask(app, { text, deltas, last, version }, live = false) {
  const r = await fetch(`/api/ask?app=${app}${live ? '&live' : ''}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, deltas, last, version }) }).catch(() => null);
  const out = await r?.json().catch(() => null);
  if (!r?.ok || !out?.kind) throw Error(out?.error ?? 'That didn\'t go through. Try asking again.');
  return out;
}
/** Ids of the widgets a change touched, so "make that bigger" has something to mean. */
export const touched = ops => [...new Set(ops.flatMap(op => op.op === 'density' || op.op === 'setting' || op.op === 'remove' ? [] : [op.id]))];

/**
 * Watches a text box and asks what each pause in typing would do. `context()` gives the deltas and so on, `show`
 * gets an outcome or null. Returns `answer(text)`, which reuses what the preview already found out.
 */
export function listen(input, app, context, show) {
  let turn = 0, timer = 0, heard = null, off = false;
  const answer = (text, live) => {
    const c = context(), key = JSON.stringify([app(), text, c.deltas]);
    if (heard?.key !== key) { const t0 = performance.now(), mine = heard = { key, out: ask(app(), { text, ...c }, live).then(o => ({ ...o, ms: Math.round(performance.now() - t0) })) }; mine.out.catch(() => { if (heard === mine) heard = null; }); }
    return heard.out;
  };
  const drop = () => { turn++; clearTimeout(timer); };
  const typed = () => {
    drop(); const mine = turn, text = input.value.trim();
    if (text.length < 4 || off) return show(null);
    timer = setTimeout(() => answer(text, true).then(o => { if (mine === turn) show(o); }, () => { off = true; setTimeout(() => off = false, 20000); if (mine === turn) show(null); }), 260); // after an error, leave previews for a while
  };
  input.addEventListener('input', typed);
  return { answer: text => { drop(); return answer(text, false); }, typed, drop };
}

/** Adds a microphone where the browser can turn speech into text. The words land in the box as they are spoken. */
export function voice(button, input, begin, typed, done) {
  const Speech = window.SpeechRecognition ?? window.webkitSpeechRecognition; if (!Speech) return;
  button.hidden = false; let on = null;
  button.onclick = () => {
    if (on) return on.stop();
    begin();
    on = new Speech(); on.interimResults = true; on.lang = 'en-US'; button.setAttribute('aria-pressed', 'true'); let final = false;
    on.onresult = e => { input.value = [...e.results].map(r => r[0].transcript).join(''); final = e.results[e.results.length - 1].isFinal; typed(); };
    on.onend = () => { on = null; button.setAttribute('aria-pressed', 'false'); if (final) done(input.value); };
    on.onerror = e => { if (e.error === 'not-allowed') button.hidden = true; };
    on.start();
  };
}
