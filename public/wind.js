/* Wind: streamlines that part around the text and the box. */
import { calm } from './ui.js';
export function wind(cv, hero, first, wide, last) {
  const g = cv.getContext('2d'); let W = 0, H = 0, cx = 0, cy = 0, a = 0, b = 0, seen = true, raf = 0, lines = [];
  const size = () => {
    const r = hero.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height;
    cv.width = W * k; cv.height = H * k; g.setTransform(k, 0, 0, k, 0, 0);
    const n = Math.min(64, Math.round(H / 17)); let s = 11; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647;
    lines = [...Array(n)].map((_, i) => ({ y: (i + .5) / n * H, w: .8 + rn() * 1.2, gusts: [...Array(rn() < .5 ? 1 : 2)].map(() => ({ x: rn(), v: .05 + rn() * .07, len: .16 + rn() * .3, w: 1.6 + rn() * 3.6 })) }));
    if (calm.matches) { aim(1); paint(3000); }
  };
  const aim = f => { const h = hero.getBoundingClientRect(), t = first.getBoundingClientRect(), x = wide.getBoundingClientRect(), z = last.getBoundingClientRect(); a += (Math.max(t.width, x.width) / 2 + 40 - a) * f; b += ((z.bottom - t.top) / 2 + 16 - b) * f; cx = W / 2; cy = (t.top + z.bottom) / 2 - h.top; };
  const at = (l, x, t) => { const y = l.y + Math.sin(x / W * 5 + l.y / H * 4 + t / 4200) * 16 + Math.sin(x / W * 2 - t / 7000) * 22, side = l.y < cy ? -1 : 1, d = Math.max(0, side * (y - cy)), u = (x - cx) / a, B = b / (1 + (u * u) ** 3); return cy + side * Math.sqrt(d * d + B * B); };
  const paint = t => {
    g.clearRect(0, 0, W, H); g.strokeStyle = g.fillStyle = '#fff'; const step = Math.max(10, W / 90);
    for (const l of lines) {
      g.globalAlpha = .3; g.lineWidth = l.w; g.beginPath(); for (let x = -step; x <= W + step; x += step) g.lineTo(x, at(l, x, t)); g.stroke();
      g.globalAlpha = .95;
      for (const q of l.gusts) { // a gust is a tapered white blade that rides the line
        const L = q.len * W, x0 = ((q.x + t / 1000 * q.v) % 1) * (W + L) - L, N = 18, top = [], bot = [];
        for (let i = 0; i <= N; i++) { const x = x0 + L * i / N, y = at(l, x, t), h = q.w / 2 * Math.sin(Math.PI * (i / N) ** 1.6); top.push([x, y - h]); bot.unshift([x, y + h]); }
        g.beginPath(); for (const p of top.concat(bot)) g.lineTo(p[0], p[1]); g.fill();
      }
    }
  };
  const loop = t => { raf = 0; aim(.09); paint(t); if (seen && !calm.matches) raf = requestAnimationFrame(loop); };
  new ResizeObserver(size).observe(hero); size(); aim(1);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf && !calm.matches) raf = requestAnimationFrame(loop); }).observe(hero);
}
