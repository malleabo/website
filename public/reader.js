/* The catalog-reading model: a small transformer that matches a request against a catalog's text.
   Trained in the model repo; `understand` there is the reference for everything here. */

const erf = x => { const t = 1 / (1 + .3275911 * Math.abs(x)), y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-x * x); return x < 0 ? -y : y; };
const softmax = z => { const top = Math.max(...z), e = z.map(v => Math.exp(v - top)), sum = e.reduce((a, b) => a + b); return e.map(v => v / sum); };
const best = a => a.reduce((k, v, i) => v > a[k] ? i : k, 0);

/** Reads the file made by export.py. */
export function reader(buffer) {
  const size = new DataView(buffer).getUint32(0, true), at = 4 + size, H = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, size)));
  const T = {};
  for (const [name, [shape, offset]] of Object.entries(H.tensors)) {
    if (shape.length < 2) { T[name] = new Float32Array(buffer, at + offset, shape[0]); continue; }
    const [rows, cols] = shape, scale = new Float32Array(buffer, at + offset, rows), q = new Int8Array(buffer, at + offset + rows * 4, rows * cols), w = new Float32Array(rows * cols);
    for (let r = 0, i = 0; r < rows; r++) for (let c = 0; c < cols; c++, i++) w[i] = q[i] * scale[r];
    T[name] = w;
  }
  const vocab = new Map(H.vocab.map((t, i) => [t, i])), D = T['bert.embeddings.LayerNorm.weight'].length;

  /* ---------- words to pieces, the way BERT does it ---------- */
  function tokens(text) {
    const words = text.normalize('NFD').replace(/\p{Mn}/gu, '').toLowerCase().replace(/[\p{Cc}\p{Cf}]/gu, c => /\s/.test(c) ? ' ' : '').replace(/[\p{P}$+<=>^`|~]/gu, ' $& ').split(/\s+/).filter(Boolean), out = [];
    for (const w of words) {
      const pieces = [];
      for (let i = 0; i < w.length;) {
        let j = w.length; while (j > i && !vocab.has((i ? '##' : '') + w.slice(i, j))) j--;
        if (j === i) { pieces.splice(0, Infinity, '[UNK]'); break; }
        pieces.push((i ? '##' : '') + w.slice(i, j)); i = j;
      }
      out.push(...pieces);
    }
    return ['[CLS]', ...out.slice(0, H.max - 2), '[SEP]'].map(t => vocab.get(t));
  }

  /* ---------- the network ---------- */
  function linear(x, name) {
    const w = T[name + '.weight'], b = T[name + '.bias'], out = b.length, n = w.length / out, rows = x.length / n, y = new Float32Array(rows * out);
    for (let r = 0; r < rows; r++) for (let o = 0; o < out; o++) {
      let s = b[o], i = r * n, k = o * n; const end = k + n;
      for (; k < end; k += 4, i += 4) s += x[i] * w[k] + x[i + 1] * w[k + 1] + x[i + 2] * w[k + 2] + x[i + 3] * w[k + 3];
      y[r * out + o] = s;
    }
    return y;
  }
  function norm(x, name) {
    const g = T[name + '.weight'], b = T[name + '.bias'];
    for (let r = 0; r < x.length; r += D) {
      let m = 0, v = 0; for (let i = 0; i < D; i++) m += x[r + i]; m /= D;
      for (let i = 0; i < D; i++) v += (x[r + i] - m) ** 2; v = Math.sqrt(v / D + 1e-12);
      for (let i = 0; i < D; i++) x[r + i] = (x[r + i] - m) / v * g[i] + b[i];
    }
    return x;
  }
  const add = (x, y) => { for (let i = 0; i < x.length; i++) x[i] += y[i]; return x; };
  function attend(x, name) {
    const q = linear(x, name + '.self.query'), k = linear(x, name + '.self.key'), v = linear(x, name + '.self.value'), n = x.length / D, d = D / H.heads, y = new Float32Array(x.length);
    for (let h = 0; h < D; h += d) for (let i = 0; i < n; i++) {
      const p = softmax(Array.from({ length: n }, (_, j) => { let s = 0; for (let c = h; c < h + d; c++) s += q[i * D + c] * k[j * D + c]; return s / Math.sqrt(d); }));
      for (let j = 0; j < n; j++) for (let c = h; c < h + d; c++) y[i * D + c] += p[j] * v[j * D + c];
    }
    return linear(y, name + '.output.dense');
  }
  /** One vector for a piece of text. */
  function encode(text) {
    const ids = tokens(text), n = ids.length, words = T['bert.embeddings.word_embeddings.words'], up = T['bert.embeddings.word_embeddings.up'], R = up.length / D, place = T['bert.embeddings.position_embeddings.weight'];
    let x = new Float32Array(n * D);
    ids.forEach((id, t) => { for (let r = 0; r < R; r++) { const a = words[id * R + r]; for (let i = 0; i < D; i++) x[t * D + i] += a * up[r * D + i]; } for (let i = 0; i < D; i++) x[t * D + i] += place[t * D + i]; });
    norm(x, 'bert.embeddings.LayerNorm');
    for (let l = 0; l < H.layers; l++) {
      const L = `bert.encoder.layer.${l}`;
      x = norm(add(attend(x, L + '.attention'), x), L + '.attention.output.LayerNorm');
      const h = linear(x, L + '.intermediate.dense'); for (let i = 0; i < h.length; i++) h[i] *= .5 * (1 + erf(h[i] / Math.SQRT2));
      x = norm(add(linear(h, L + '.output.dense'), x), L + '.output.LayerNorm');
    }
    const mean = new Float32Array(D); for (let i = 0; i < x.length; i++) mean[i % D] += x[i] / n;
    return mean;
  }
  const unit = v => { const s = Math.hypot(...v) || 1; return v.map(a => a / s); };
  /** Encodes a catalog's lines. Do it once per catalog and keep the result. */
  const lines = texts => { const all = texts.map(t => unit(linear(encode(t), 'entry'))), out = new Float32Array(all.length * all[0].length); all.forEach((v, i) => out.set(v, i * v.length)); return out; };

  /** What a request means for a catalog: { action, widget, props, p }. `widget` is "it" when the user points without naming. */
  function understand(text, catalog = H.catalog, entries = T.lines) {
    const h = encode(text), match = (name, scale) => { const q = unit(linear(h, name)), n = q.length, m = Array.from({ length: entries.length / n }, (_, l) => { let s = 0; for (let i = 0; i < n; i++) s += q[i] * entries[l * n + i]; return s * Math.exp(scale); });
      for (const [line, phrase] of catalog.alias) m[line] = Math.max(m[line], m[phrase]); // a line scores as well as its best manifest phrase
      return m; };
    const W = match('ask_widget', H.scale[0]), V = match('ask_value', H.scale[1]), pa = softmax([...linear(h, 'action')]), found = (text.match(/\d+/g) ?? []).map(Number);
    const logits = [], picks = catalog.names.map((_, w) => {
      const chosen = {}; let top = -Infinity;
      for (const [prop, [kind, at, spec]] of Object.entries(catalog.props[w])) {
        if (kind === 'range') { const n = found.find(x => x >= spec[0] && x <= spec[1]); if (n !== undefined && V[at] > H.none) chosen[prop] = { value: String(n), p: 1 }; continue; }
        const z = V.slice(at, at + spec.length), p = softmax([...z, H.none]), k = best(p);
        if (kind === 'text') top = Math.max(top, ...z);
        chosen[prop] = { value: spec[k], p: p[k], text: kind === 'text' };
      }
      logits.push(W[catalog.widget[w]] + H.mix * (top === -Infinity ? H.none : top)); return chosen;
    });
    const pw = softmax([...logits, ...linear(h, 'special')]), unknown = pw.pop(), it = pw.length - 1, chance = a => pa[H.actions.indexOf(a)];
    const layout = H.layouts.reduce((s, a) => s + chance(a), 0), refuse = chance('other') + (1 - chance('other') - layout) * unknown;
    const action = H.actions.filter(a => a !== 'other').reduce((a, b) => chance(b) > chance(a) ? b : a), pAct = chance(action);
    if (H.layouts.includes(action)) return { action: pAct > refuse ? action : 'other', widget: '-', props: {}, p: pAct };
    const k = best(pw), props = {}; let p = pw[k];
    if (k < it) {
      // Two widgets that show the same thing ("revenue") are one answer, not a tie.
      const key = c => { const e = Object.entries(c).find(([, v]) => v.text && v.value); return e && e[0] + '=' + e[1].value; }, mine = key(picks[k]);
      p = picks.reduce((s, c, j) => s + (j === k || mine && key(c) === mine ? pw[j] : 0), 0);
      for (const [prop, v] of Object.entries(picks[k])) { if (v.value !== undefined) props[prop] = v.value; if (v.text) p *= v.p; }
    } else if (action === 'change') for (const c of picks) for (const [prop, v] of Object.entries(c)) if (v.value !== undefined && !(prop in props)) props[prop] = v.value;
    return { action: refuse >= pAct * (1 - unknown) || k === it && action === 'add' ? 'other' : action, widget: k === it ? 'it' : catalog.names[k], props, p: pAct * p };
  }
  return { understand, lines, cut: H.cut, catalog: H.catalog, encoded: T.lines };
}
