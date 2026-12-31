/* 口红写字：把口红头想成一条斜切的扁口，沿着手指走过的路一片一片盖上去。
   每一片横着看有深有浅，所以顺着笔画会拉出一丝一丝的蜡痕。 */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const WIDE = 64, LONG = 8, KINDS = 24;
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
function smooth(n, seed) {
  const r = (i) => { const s = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453; return s - Math.floor(s); };
  const i = Math.floor(n), f = n - i, u = f * f * (3 - 2 * f); return r(i) * (1 - u) + r(i + 1) * u;
}
const tips = new Map();
function tip(hex) {
  if (tips.has(hex)) return tips.get(hex);
  const base = rgb(hex), list = [];
  for (let k = 0; k < KINDS; k++) {
    const c = document.createElement('canvas'); c.width = LONG; c.height = WIDE;
    const g = c.getContext('2d'), img = g.createImageData(LONG, WIDE), a = Math.sin(k / KINDS * Math.PI * 2) * 1.3, b = Math.cos(k / KINDS * Math.PI * 2) * 1.3;
    for (let y = 0; y < WIDE; y++) for (let x = 0; x < LONG; x++) {
      const u = y / (WIDE - 1), edge = clamp(Math.min(u, 1 - u) * 13 - .15 - Math.random() * .5);
      const streak = smooth(u * 17 + a, 3) * .55 + smooth(u * 7 + b, 8) * .45, dry = clamp((.43 - streak) * 4.6);
      const full = clamp(edge * (1 - dry * (.55 + Math.random() * .5)) * (.9 + Math.random() * .16)), i = (y * LONG + x) * 4;
      const wax = (streak - .5) * 40 + Math.exp(-(((u - .5) / .2) ** 2)) * 12 - Math.max(0, Math.abs(u - .5) - .38) * 40;   // 中间略亮，边上压得深
      for (let q = 0; q < 3; q++) img.data[i + q] = clamp(base[q] + wax, 0, 255);
      img.data[i + 3] = 255 * (1 - (1 - Math.min(.985, full)) ** .3);
    }
    g.putImageData(img, 0, 0); list.push(c);
  }
  tips.set(hex, list); return list;
}

/* 手一快，认到的点就稀，直接连起来全是折角。
   先穿过这些点拉一条曲线，再按点的疏密抹顺：写得快的地方抹得多，慢慢拐的尖角留着。
   sure：前面多少个点已经定了，后面再写也不会变。 */
export function flow(raw, soft, hold = 0) {
  const n = raw.length; if (n < 3) return { pts: raw.slice(), sure: 0 };
  const gap = (a, b) => Math.max(.01, Math.hypot(a[0] - b[0], a[1] - b[1])), seg = raw.slice(1).map((p, i) => gap(raw[i], p));
  const loose = raw.map((_, i) => Math.max(seg[i - 1] ?? 0, seg[i] ?? 0)), q = []; let arc = 0, firm = 0;
  for (let i = 0; i < n - 1; i++) {
    if (i <= n - 2 - hold) firm = arc;
    const b = raw[i], c = raw[i + 1], a = raw[i - 1] || [2 * b[0] - c[0], 2 * b[1] - c[1]], d = raw[i + 2] || [2 * c[0] - b[0], 2 * c[1] - b[1]];
    const t1 = Math.sqrt(gap(a, b)), t2 = t1 + Math.sqrt(seg[i]), t3 = t2 + Math.sqrt(gap(c, d)), m = Math.ceil(seg[i] / 5);
    for (let j = 0; j < m; j++) {
      const k = j / m, t = t1 + (t2 - t1) * k, on = (o) => {
        const A = (a[o] * (t1 - t) + b[o] * t) / t1, B = (b[o] * (t2 - t) + c[o] * (t - t1)) / (t2 - t1), C = (c[o] * (t3 - t) + d[o] * (t - t2)) / (t3 - t2);
        return ((A * (t2 - t) + B * t) / t2 * (t2 - t) + (B * (t3 - t) + C * (t - t1)) / (t3 - t1) * (t - t1)) / (t2 - t1);
      };
      const x = on(0), y = on(1), l = q[q.length - 1]; if (l) arc += Math.hypot(x - l[0], y - l[1]);
      q.push([x, y, b[2] + (c[2] - b[2]) * k, arc, clamp((loose[i] + (loose[i + 1] - loose[i]) * k) * .5, 2, soft)]);
    }
  }
  const e = raw[n - 1], l = q[q.length - 1]; arc += Math.hypot(e[0] - l[0], e[1] - l[1]); q.push([e[0], e[1], e[2], arc, 2]);
  let sure = 0;
  const pts = q.map((p, i) => {
    if (sure === i && p[3] + p[4] * 2.5 < firm) sure++;
    const s = Math.min(p[4], Math.min(p[3], arc - p[3]) / 2.5); if (s < 1) return [p[0], p[1], p[2]];
    let x = 0, y = 0, v = 0, w = 0; const put = (o) => { const k = Math.exp(-(((o[3] - p[3]) / s) ** 2) / 2); x += o[0] * k; y += o[1] * k; v += o[2] * k; w += k; };
    for (let j = i; j >= 0 && p[3] - q[j][3] < s * 2.5; j--) put(q[j]);
    for (let j = i + 1; j < q.length && q[j][3] - p[3] < s * 2.5; j++) put(q[j]);
    return [x / w, y / w, v / w];
  });
  return { pts, sure };
}

export class Stroke {
  constructor(hex, width, seed = Math.floor(Math.random() * KINDS)) { this.hex = hex; this.width = width; this.pts = []; this.raw = []; this.sure = 0; this.len = 0; this.drawn = 0; this.turn = null; this.seed = seed; }
  add(x, y, fast = 0) { const l = this.raw[this.raw.length - 1]; if (l && Math.hypot(l[0] - x, l[1] - y) < this.width * .06) return; this.raw.push([x, y, fast]); }
  // 边写边抹顺；sure 之前的点不会再变，可以落在玻璃上
  trace(hold) { Object.assign(this, flow(this.raw, this.width * 1.2, hold)); }
  // 收笔。只点了一下，就留一个点
  finish(g, hold) { const r = this.raw; this.pts = r.length <= hold + 1 ? r.slice(0, 1) : flow(r.slice(0, r.length - hold), this.width * 1.2).pts; return this.end(g, this.pts.length); }
  // 画到第几个点
  draw(g, upto = this.pts.length, keep = true) {
    const p = this.pts, from = this.drawn, len = this.len, turn = this.turn;
    for (let i = Math.max(1, from); i < upto; i++) {
      const a = p[i - 1], b = p[i], o = p[i - 2] || a, s = i === 1 ? a : [(o[0] + a[0]) / 2, (o[1] + a[1]) / 2], e = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (i === 1) this.dab(g, a, .97, Math.atan2(b[1] - a[1], b[0] - a[0]));
      this.bend(g, s, a, e, b[2]);
    }
    if (keep) this.drawn = Math.max(from, upto); else { this.len = len; this.turn = turn; }
  }
  bend(g, s, c, e, fast) {
    const list = tip(this.hex), n = Math.max(1, Math.ceil((Math.hypot(c[0] - s[0], c[1] - s[1]) + Math.hypot(e[0] - c[0], e[1] - c[1])) / 1.1));
    let px = s[0], py = s[1];
    for (let i = 1; i <= n; i++) {
      const t = i / n, m = 1 - t, x = m * m * s[0] + 2 * m * t * c[0] + t * t * e[0], y = m * m * s[1] + 2 * m * t * c[1] + t * t * e[1], d = Math.hypot(x - px, y - py); if (d < .05) continue;
      const turn = Math.atan2(y - py, x - px); this.len += d; px = x; py = y;
      const w = this.width * (.8 + .3 * Math.abs(Math.sin(turn - .7))) * (1 - .2 * clamp(fast)) * (.96 + .08 * Math.sin(this.len / 23));
      // 急转弯：原地把口红转过去，拐角才是圆的
      if (this.turn !== null) { const d0 = Math.atan2(Math.sin(turn - this.turn), Math.cos(turn - this.turn)), k = Math.floor(Math.abs(d0) / .16); for (let j = 1; j < k; j++) this.slice(g, list, x, y, this.turn + d0 * j / k, w); }
      this.turn = turn; this.slice(g, list, x, y, turn, w);
    }
  }
  slice(g, list, x, y, turn, w) {
    g.save(); g.translate(x, y); g.rotate(turn); g.drawImage(list[(this.seed + Math.floor(this.len / 5)) % KINDS], -2.2, -w / 2, 4.4, w); g.restore();
  }
  // 起笔、收笔、点一下：口红头在原地转半圈
  dab(g, [x, y], k, turn = 0) {
    const list = tip(this.hex), w = this.width * k, n = Math.ceil(w * 1.7);
    g.globalCompositeOperation = 'destination-over';   // 垫在笔画下面，不留圆印
    for (let i = 0; i < n; i++) this.slice(g, list, x, y, turn + i / n * Math.PI, w * (.93 + smooth(i / n * 9, this.seed) * .12));
    g.globalCompositeOperation = 'source-over';
  }
  end(g, upto) {
    const n = clamp(upto, Math.min(1, this.pts.length), this.pts.length);
    this.draw(g, n); this.pts.length = n; if (!n) return false;
    const l = this.pts[n - 1], o = this.pts[n - 2];
    this.dab(g, o ? [(l[0] + o[0]) / 2, (l[1] + o[1]) / 2] : l, o ? .97 : 1.3, this.turn || 0); return true;
  }
}

// 开场自己写的那几个字母：一笔连下来
export const MWAH = [[0, -.62], [.1, -.92], [.2, -.86], [.2, -.4], [.19, 0], [.24, -.45], [.4, -.93], [.56, -.88], [.6, -.45], [.59, 0], [.65, -.45], [.81, -.93], [.98, -.86], [1.01, -.35], [1.08, -.02], [1.24, -.12],
  [1.42, -.62], [1.5, -.95], [1.47, -.4], [1.58, -.02], [1.78, -.16], [1.9, -.62], [1.93, -.95], [1.9, -.4], [2.01, -.02], [2.22, -.14], [2.37, -.6], [2.36, -.96], [2.44, -.8], [2.66, -.76],
  [2.98, -.84], [3.02, -.97], [2.82, -1], [2.61, -.72], [2.6, -.26], [2.76, 0], [2.97, -.2], [3.1, -.62], [3.13, -.94], [3.09, -.36], [3.2, -.01], [3.4, -.18],
  [3.66, -.85], [3.8, -1.6], [3.7, -1.92], [3.57, -1.72], [3.53, -.95], [3.5, 0], [3.56, -.46], [3.73, -.93], [3.91, -.86], [3.94, -.38], [4.02, -.02], [4.24, -.16], [4.46, -.44]];
