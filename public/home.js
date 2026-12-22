/* The demo on the home page: one shop dashboard that changes as you type. Only deltas are kept. */
import { propose, resolve } from './core.js';
import { catalogs, reply } from './shop.js';
import { calm, esc, listen, surface, touched, voice } from './ui.js';
import recorded from './tour.js';
const $ = i => document.getElementById(i);

const KEY = 'malleabo-demo-2', blank = () => ({ ver: 1, deltas: [], n: 0, last: [] });
let S = blank(), busy = false, draft = null, said = '', options = [], asked = '', how = null, tour = null;
try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}
/* A shared screen: the edits are in the link. They are checked against the catalog like any others. */
let shared = location.hash.match(/^#s=([\w-]+)$/);
if (shared) try {
  const [ver, edits] = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(shared[1].replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0)))); if (!Object.hasOwn(catalogs, ver)) throw 0;
  S = { ...blank(), ver, deltas: edits.slice(0, 60).map(([why, ops], i) => ({ id: 'd' + (i + 1), base: ver, why: String(why).slice(0, 90), ops: [ops].flat() })), n: edits.length }; said = 'Someone shared this screen with you. Change it as you like.';
} catch { said = 'That link didn\'t work, so here is the usual screen.'; }
const save = () => { if (shared) { shared = null; history.replaceState(null, '', location.pathname); } try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const catalog = () => catalogs[S.ver], now = () => resolve(catalog(), S.deltas);
const after = out => { try { return propose(catalog(), S.deltas, out.ops); } catch { return now().tree; } };

/** Requests worth trying. Those that wouldn't change the current screen aren't offered. */
export const TIPS = [
  ['Make it dark', t => t.settings.theme === 'light'], ['When are we busiest?', t => !has(t, 'BusyHours')], ['Show reviews and hide the map', t => !has(t, 'Reviews') && has(t, 'WorldMap')],
  ['Put products first', t => t.nodes[0]?.type !== 'TopProducts' && t.nodes[0]?.type !== 'ProductRanking'], ['What do I need to ship?', t => !t.nodes.some(n => n.props.status === 'unfulfilled')], ['Where do shoppers drop off?', t => !has(t, 'Funnel')],
  ['Sunset colors, last 90 days', t => t.settings.theme !== 'sunset' || t.settings.period !== '90 days'], ['Who is on the site right now?', t => !has(t, 'LiveNow')], ['Are we going to hit our goal?', t => !has(t, 'Goal')], ['Make it candy', t => t.settings.theme !== 'candy'], ['Make it compact', t => t.nodes.length > 3 && t.density !== 'compact'], ['Light colors please', t => t.settings.theme !== 'light'],
];
const has = (t, type) => t.nodes.some(n => n.type === type);

let paint;
function render() {
  const { tree, conflicts } = now(), ready = draft?.kind === 'do' && draft.ops.length, seen = tour?.tree ?? (ready ? after(draft) : tree);
  paint(seen, tour?.glow ?? (ready ? touched(draft.ops) : [])); $('app').classList.toggle('draft', !!ready);
  $('reply').textContent = tour ? tour.say : draft ? ready ? reply(draft, seen.settings) : draft.kind === 'ask' ? 'Keep typing, or press Enter for suggestions.' : draft.kind === 'same' ? 'It\'s already like that.' : 'Keep typing...' : said || 'Type anything above. It changes before you press Enter.';
  $('keys').hidden = !ready; $('guess').innerHTML = tour || draft ? '' : options.map((o, i) => `<button type="button" class="guess" data-g="${i}">${esc(o.label)}</button>`).join('');
  $('undo').disabled = busy || !S.deltas.length || !!tour; $('reset').disabled = $('share').disabled = !S.deltas.length || !!tour;
  $('tips').innerHTML = tour ? '<button type="button" data-stop>Try it yourself</button>' : TIPS.filter(([, fits]) => fits(tree)).slice(0, 4).map(([t]) => `<button type="button">${t}</button>`).join('');
  const h = tour?.how ?? draft?.how ?? how;
  $('how').innerHTML = h ? `<b>${h.ms ? `Decided in ${h.ms} ms` : 'How it decided'}</b>` + h.map(q => `<div><p>${q.title} <span>${q.of} options</span></p>${q.picks.map(([o, p]) => `<div class="pick"><i style="width:${p}%"></i><span>${esc(o.replace(/[()]/g, ''))}</span><em>${p}%</em></div>`).join('')}</div>`).join('') : '';
  document.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === S.ver));
  $('log').innerHTML = S.deltas.length ? S.deltas.map(d => {
    const bad = conflicts.filter(c => c.delta === d.id);
    return `<div class="d${d.off ? ' off' : ''}"><label><input type="checkbox" id="t-${esc(d.id)}" data-d="${esc(d.id)}"${d.off ? '' : ' checked'}>${esc(d.why)}</label><code>${d.ops.map(o => esc(JSON.stringify(o))).join('<br>')}</code>${bad.length ? `<p class="bad">Set aside: ${esc(bad.map(c => c.message).join('; '))}</p>` : ''}</div>`;
  }).reverse().join('') : '<div class="d"><label>Nothing saved yet</label><code>Ask the demo for something and its delta appears here.</code></div>';
}
const timed = out => out.how && Object.assign([...out.how], { ms: out.cached ? 0 : out.ms }); // an answer from the cache says nothing about speed

/** Applies what the model worked out, or a guess the visitor picked. */
function apply(out, why) {
  if (out.undo) { said = S.deltas.pop() ? 'Undone.' : 'There\'s nothing to undo.'; S.last = []; return; }
  const tree = after(out); S.deltas.push({ id: 'd' + ++S.n, base: S.ver, why: why.slice(0, 90), ops: out.ops }); S.last = touched(out.ops); said = reply(out, tree.settings);
}
let ear;
async function ask(text) {
  stop(); if (busy || !(text = text.trim())) return;
  $('q').value = text; busy = true; $('go').disabled = true; options = []; if (!draft) { said = 'Thinking...'; render(); }
  try {
    const out = await ear.answer(text); asked = text; options = out.options ?? []; how = timed(out); said = reply(out, now().tree.settings);
    draft = null; if (out.kind === 'do') apply(out, text);
    if (!out.cached) $('last').textContent = `Your last request took ${out.ms} ms, there and back.`;
  } catch (e) { said = e.message; }
  draft = null; busy = false; $('go').disabled = false; $('q').value = ''; save(); render();
}

/* ---------- the tour: real requests and the model's real answers, replayed until the visitor takes over ---------- */
const wait = ms => new Promise(r => setTimeout(r, ms));
async function play() {
  const mine = tour = { say: 'Watch it change as the words arrive.', tree: now().tree, glow: [] }, live = () => tour === mine; let deltas = [];
  render(); await wait(1500);
  for (const { text, steps } of recorded) {
    let out = null;
    for (let i = 1; i <= text.length; i++) {
      if (!live()) return; $('q').value = text.slice(0, i); await wait(text[i - 1] === ' ' ? 75 : 38);
      const step = steps.find(s => s.at === i); if (!step || !live()) continue;
      await wait(step.out.ms); if (!live()) return; out = step.out;
      const tree = propose(catalogs[1], deltas, out.ops); Object.assign(mine, { tree, glow: touched(out.ops), say: reply(out, tree.settings), how: timed(out) }); render();
    }
    await wait(1900); if (!live()) return;
    deltas = [...deltas, { id: 't' + deltas.length, base: 1, why: text, ops: out.ops }]; mine.glow = []; $('q').value = ''; render(); await wait(500);
  }
  await wait(1200); if (live()) stop();
}
function stop() { if (!tour) return; tour = null; $('q').value = ''; said = 'Your turn. Type anything, and it changes before you press Enter.'; render(); }

export function start() {
  paint = surface($('grid'), $('app'));
  ear = listen($('q'), () => S.ver, () => ({ deltas: S.deltas, last: S.last, version: S.ver }), out => { draft = out && { ...out, how: timed(out) }; render(); });
  for (const e of ['pointerdown', 'focus']) $('q').addEventListener(e, stop);
  addEventListener('keydown', e => { if (tour && !e.metaKey && !e.ctrlKey && e.key.length === 1) { stop(); $('q').focus(); } });
  $('q').addEventListener('keydown', e => { if (e.key === 'Escape') { ear.drop(); $('q').value = ''; draft = null; render(); } });
  $('tips').onclick = e => { const b = e.target; if (b.tagName !== 'BUTTON') return; if ('stop' in b.dataset) { stop(); $('q').focus(); } else ask(b.textContent); };
  $('ask').onsubmit = e => { e.preventDefault(); ask($('q').value); };
  $('guess').onclick = e => { const g = options[e.target.dataset.g]; if (!g || busy) return; options = []; apply(g, asked); save(); render(); };
  $('undo').onclick = () => { S.deltas.pop(); S.last = []; said = 'Undone.'; options = []; how = null; save(); render(); };
  $('reset').onclick = () => { if (busy) return; S = { ...blank(), ver: S.ver }; said = 'Back to the screen everyone starts with.'; options = []; how = null; save(); render(); };
  $('share').onclick = async () => {
    const code = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify([S.ver, S.deltas.filter(d => !d.off).map(d => [d.why, d.ops])])))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
    const url = location.origin + location.pathname + '#s=' + code;
    try { await navigator.clipboard.writeText(url); said = 'Link copied. Whoever opens it gets your screen.'; } catch { said = url; } render();
  };
  $('log').onchange = e => { const d = S.deltas.find(d => d.id === e.target.dataset.d); if (d) { d.off = !e.target.checked; save(); render(); $('t-' + d.id)?.focus(); } };
  document.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { if (!busy) { S.ver = +b.dataset.v; options = []; save(); render(); } });
  voice($('mic'), $('q'), stop, ear.typed, ask);
  if (!S.deltas.length && !calm.matches && S.ver === 1 && !said && !/^#./.test(location.hash.replace('#home', ''))) play(); else render();
}
