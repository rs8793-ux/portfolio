/* 唇：一个嘴型 → 两种画面。
   print：印在玻璃上的口红，有唇纹、有没沾到的地方。
   gloss：还在空中飞的那一个，饱满、带高光。
   嘴型是归一化的点：嘴宽 = 1，中心 = 0。 */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  const p = hash(i, j), q = hash(i + 1, j), r = hash(i, j + 1), s = hash(i + 1, j + 1);
  return p + (q - p) * a + (r - p) * b + (p - q - r + s) * a * b;
}

export const W = 760, H = 580, SPAN = 620;   // 画布大小；嘴宽占 SPAN 像素

// 面部网格里嘴唇的点，都是从左嘴角到右嘴角
const TOP_OUT = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291], TOP_IN = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308];
const LOW_OUT = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291], LOW_IN = [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308];

export const STOCK = {
  topOut: [[-.5, .012], [-.43, -.062], [-.33, -.142], [-.215, -.212], [-.1, -.246], [0, -.2], [.1, -.246], [.215, -.212], [.33, -.142], [.43, -.062], [.5, .012]],
  topIn: [[-.45, .01], [-.37, -.006], [-.27, -.02], [-.17, -.022], [-.08, -.006], [0, .012], [.08, -.006], [.17, -.022], [.27, -.02], [.37, -.006], [.45, .01]],
  lowOut: [[-.5, .012], [-.435, .1], [-.335, .186], [-.215, .248], [-.1, .276], [0, .28], [.1, .276], [.215, .248], [.335, .186], [.435, .1], [.5, .012]],
  lowIn: [[-.45, .014], [-.37, .012], [-.27, .004], [-.17, .006], [-.08, .018], [0, .03], [.08, .018], [.17, .006], [.27, .004], [.37, .012], [.45, .014]],
};

// 从脸上取嘴型：转正、按嘴宽缩放。印出来的唇比看上去厚，所以太薄的按比例垫一点。
export function lipsFrom(pts, aspect) {
  const p = (i) => [pts[i].x * aspect, pts[i].y], a = p(61), b = p(291);
  const w = Math.hypot(b[0] - a[0], b[1] - a[1]), c = (b[0] - a[0]) / w, s = (b[1] - a[1]) / w, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  // 画面是镜像的，左右翻过来
  const get = (list) => list.map((i) => { const [x, y] = p(i), dx = (x - mx) / w, dy = (y - my) / w; return [-(dx * c + dy * s), dy * c - dx * s]; }).reverse();
  return { topOut: get(TOP_OUT), topIn: get(TOP_IN), lowOut: get(LOW_OUT), lowIn: get(LOW_IN) };
}
export function average(list) {
  const out = {};
  Object.keys(STOCK).forEach((k) => { out[k] = STOCK[k].map((_, i) => [0, 1].map((d) => list.reduce((t, l) => t + l[k][i][d], 0) / list.length)); });
  const tall = Math.max(...out.lowOut.map((q) => q[1])) - Math.min(...out.topOut.map((q) => q[1]));
  const k = clamp(.5 / tall, .9, 1.9);
  const mid = out.topIn[5][1] / 2 + out.lowIn[5][1] / 2;
  Object.keys(out).forEach((n) => { out[n] = out[n].map(([x, y]) => [x, (y - mid) * k]); });
  return out;
}

function curve(g, pts, first) {
  const q = pts.map(([x, y]) => [W / 2 + x * SPAN, H / 2 + y * SPAN]);
  if (first) g.moveTo(...q[0]); else g.lineTo(...q[0]);
  for (let i = 1; i < q.length - 1; i++) g.quadraticCurveTo(...q[i], (q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2);
  g.lineTo(...q[q.length - 1]);
}
function fill(shape, gap) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true }), move = (l, d) => l.map(([x, y]) => [x, y + d]);
  g.fillStyle = '#fff'; g.lineJoin = 'round';
  g.beginPath(); curve(g, move(shape.topOut, -gap), true); curve(g, move(shape.topIn, -gap).reverse()); g.fill();
  g.beginPath(); curve(g, move(shape.lowOut, gap), true); curve(g, move(shape.lowIn, gap).reverse()); g.fill();
  const d = g.getImageData(0, 0, W, H).data, m = new Float32Array(W * H);
  for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] / 255;
  return m;
}
function blur(src, r) {
  let a = src;
  for (let pass = 0; pass < 2; pass++) {
    const b = new Float32Array(W * H), c = new Float32Array(W * H), n = 2 * r + 1;
    for (let y = 0; y < H; y++) { let t = 0; for (let x = -r; x < W; x++) { t += (x + r < W ? a[y * W + x + r] : 0) - (x - r - 1 >= 0 ? a[y * W + x - r - 1] : 0); if (x >= 0) b[y * W + x] = t / n; } }
    for (let x = 0; x < W; x++) { let t = 0; for (let y = -r; y < H; y++) { t += (y + r < H ? b[(y + r) * W + x] : 0) - (y - r - 1 >= 0 ? b[(y - r - 1) * W + x] : 0); if (y >= 0) c[y * W + x] = t / n; } }
    a = c;
  }
  return a;
}
function paint(each) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), img = g.createImageData(W, H);
  each(img.data); g.putImageData(img, 0, 0); return c;
}
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

const ridge = (v) => 1 - Math.abs(v * 2 - 1);   // 噪声的山脊：细细的线
export function print(shape, hex, seed) {
  const base = rgb(hex), m = blur(fill(shape, .004 + hash(seed, 9) * .009), 1), deep = blur(m, 13), o = seed * 37.7;
  const heavy = (hash(seed, 1) - .5) * .8, light = hash(seed, 2) * .22;   // 哪边压得重，整体蹭掉多少
  return paint((d) => {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; if (m[i] < .02) continue;
      const nx = (x - W / 2) / SPAN, ny = (y - H / 2) / SPAN;
      // 唇纹：很多条细的，中间是竖的，往嘴角散开，长短不一
      const fan = nx * (1 - Math.abs(ny) * 1.1) + (noise(nx * 8 + o, ny * 10) - .5) * .03, up = ny < 0 ? 40 : 0;
      const thin = step(.8, .97, ridge(noise(fan * 46 + o, ny * 4 + up))) * step(.3, .62, noise(nx * 15 - o, ny * 9 + up));
      const long = step(.84, .98, ridge(noise(fan * 24 - o, ny * 2.6 + up))) * step(.22, .5, noise(nx * 9 + o, ny * 5 + up));
      const press = 1.02 + heavy * nx + (noise(nx * 5 + o, ny * 7 - o) - .5) * .8 + (noise(nx * 13 - o, ny * 16) - .5) * .42 - light;
      const rim = step(.45, .62, deep[i]) * (1 - step(.66, .95, deep[i]));     // 边缘会积一圈
      const grain = (hash(x + seed * 991, y) - .5) * .16 + (noise(x / 2.4 + o, y / 2.4) - .5) * .34 + (noise(x / 7 - o, y / 7) - .5) * .26;
      const ink = clamp(press + rim * .28 - Math.max(thin * .62, long * .8) + grain * (1.2 - press * .45));
      const a = step(.12, .66, ink) * m[i], pale = 1 - ink;
      for (let c = 0; c < 3; c++) d[i * 4 + c] = Math.min(255, base[c] * (1.12 - ink * .16) + pale * 26);
      d[i * 4 + 3] = 250 * a;
    }
  });
}

export function gloss(shape, hex) {
  const base = rgb(hex), m = blur(fill(shape, -.007), 1), a = blur(m, 12), b = blur(m, 30), z = a.map((v, i) => v * .5 + b[i] * .9);
  return paint((d) => {
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x; if (m[i] < .02) continue;
      const nx = (x - W / 2) / SPAN, ny = (y - H / 2) / SPAN;
      const line = (noise(nx * (1 - Math.abs(ny) * 1.5) * 44, ny * 4) - .5) * .02;
      let gx = (z[i - 1] - z[i + 1]) * 27 + line * 3, gy = (z[i - W] - z[i + W]) * 27, n = 1 / Math.hypot(gx, gy, 1);
      const lit = (gx * -.35 + gy * -.62 + .7) * n, wet = Math.exp(-(((nx + .06) / .17) ** 2) - (((ny - .125) / .03) ** 2)) * (.55 + line * 38);   // 下唇那一道亮
      const shine = Math.pow(clamp(lit), 26) * .62 + clamp(wet) * .6;
      const t = .5 + clamp(lit) * .72;
      for (let c = 0; c < 3; c++) d[i * 4 + c] = Math.min(255, base[c] * t + 255 * shine);
      d[i * 4 + 3] = 255 * m[i];
    }
  });
}
