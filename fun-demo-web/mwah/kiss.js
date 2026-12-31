/* mwah：一面能写口红、能接住飞吻的镜子。
   写：伸出食指 → 出墨；握拳 → 停墨。写上去的字，只有挥手或按空格才擦掉。
   换色：食指点一下底下的口红。
   擦掉：张开手掌，左右一挥。
   飞吻：亲一下手，送出来。怎么送，吻就怎么飞：
     单手送 → 一个大的；托着手心吹 → 一串小的；两只手一起送 → 一大把。 */
import { print, gloss, lipsFrom, average, STOCK, W as SW, H as SH, SPAN } from './lips.js';
import { Stroke, MWAH } from './lipstick.js?v=6';

const SHADES = [['正红', '#bf1230'], ['番茄', '#d9371f'], ['玫粉', '#dc3f74'], ['豆沙', '#b05a55'], ['梅子', '#74153a']];
const MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const MODEL = 'https://storage.googleapis.com/mediapipe-models';
const $ = (s) => document.querySelector(s);
const cv = $('#view'), g = cv.getContext('2d'), cam = $('#cam'), tell = $('#say'), glow = $('#glow'), tray = $('#tray'), clean = $('#clean');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const say = (t) => { if (tell.textContent !== t) tell.textContent = t; };
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------------------------------------------------------------- 口红和印子 */
let shade = 0, lips = STOCK, stamps = [], shiny = null, turn = 0;
const flying = [], marks = [], lines = [];
const glass = document.createElement('canvas');   // 已经印上去的，合成一层
let W = 0, H = 0, D = 1, now = performance.now() / 1000;

function mix_lipstick() {
  stamps = [0, 1, 2, 3, 4, 5].map((i) => print(lips, SHADES[shade][1], i + 1 + shade * 10));
  shiny = gloss(lips, SHADES[shade][1]);
}
function stamp(c, m) {
  const k = m.w * Math.min(W, H * 1.4) / SPAN;
  c.save(); c.translate(m.x * W, m.y * H); c.rotate(m.r);
  c.drawImage(m.img, -SW * k / 2, -SH * k / 2, SW * k, SH * k); c.restore();
}
function fit() {
  W = innerWidth; H = innerHeight; D = Math.min(2, devicePixelRatio || 1);
  [cv, glass].forEach((c) => { c.width = W * D; c.height = H * D; });
  repaint();
}
function repaint() {
  const c = onGlass(); c.clearRect(0, 0, W, H); marks.forEach((m) => stamp(c, m));
  lines.forEach((l) => { const s = new Stroke(l.hex, l.w * unit(), l.seed); l.pts.forEach(([x, y, f]) => s.pts.push([x * W, y * H, f])); s.end(c, s.pts.length); });
}
const unit = () => Math.min(W, H * 1.4);
const onGlass = () => { const c = glass.getContext('2d'); c.setTransform(D, 0, 0, D, 0, 0); return c; };
let fading = -9, swept = 0; const old = document.createElement('canvas');
// way：手往哪边挥，就从哪边开始抹掉；0 是整片淡出
function wipe(way = 0) {
  swept = calm.matches ? 0 : way;
  old.width = glass.width; old.height = glass.height; old.getContext('2d').drawImage(glass, 0, 0); fading = now;
  marks.length = lines.length = flying.length = 0; hands.forEach((h) => { h.pen = null; }); onGlass().clearRect(0, 0, W, H);
}

let ear = null;
function smack(size) {
  if (!ear || ear.state !== 'running') return;
  // 亲一下的声音：嘴唇分开的短促一响，加一点气声
  const t = ear.currentTime, out = ear.createGain(); out.gain.value = .1 + size * .5; out.connect(ear.destination);
  const o = ear.createOscillator(), a = ear.createGain(), f = rnd(420, 560) * (1.3 - size);
  o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 3.2, t + .055);
  a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(.7, t + .012); a.gain.exponentialRampToValueAtTime(.0001, t + .075);
  o.connect(a).connect(out); o.start(t); o.stop(t + .09);
  const n = ear.createBufferSource(), b = ear.createBuffer(1, 2400, ear.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
  const p = ear.createBiquadFilter(); p.type = 'bandpass'; p.frequency.value = 2600; n.buffer = b; n.connect(p).connect(out); n.start(t + .045);
}

/* ---------------------------------------------------------------- 飞 */
const face = { x: 0, y: 0, w: 0, mx: 0, my: 0, on: false, seen: -9, pucker: false };
// 落点：大致朝手送的方向，避开脸和已经有印子的地方
function land(x, y, dx, dy, w) {
  const long = Math.hypot(dx, dy) || 1, reach = face.w * 1.1, taken = [...marks, ...flying.map((f) => f.to)];
  // 写了字的地方也算占着，别盖住
  const words = lines.flatMap((l) => l.pts.filter((_, i) => i % 12 === 0));
  let best = null, low = Infinity;
  for (let i = 0; i < 26; i++) {
    const spread = .25 + i * .09, px = x + dx / long * reach * rnd(.3, 1.1) + rnd(-1, 1) * face.w * spread, py = y + dy / long * reach * rnd(.3, 1.1) + rnd(-1, 1) * face.w * spread;
    const keep = (v, a, b) => (v < a ? a + rnd(0, .2) * (b - a) : v > b ? b - rnd(0, .2) * (b - a) : v), q = [keep(px, W * .07, W * .93), keep(py, H * .1, H * .78)];   // 出界的往里收，不排成一条线
    let bad = i * .05 + Math.max(0, 1 - Math.hypot((q[0] - face.x) / (face.w * .75), (q[1] - face.y) / (face.w * .95))) * 5;
    taken.forEach((m) => { bad += Math.max(0, 1 - Math.hypot(q[0] - m.x * W, (q[1] - m.y * H) * 1.5) / ((m.w + w) * unit() * .5)) * 2; });
    words.forEach((p) => { bad += Math.max(0, 1 - Math.hypot(q[0] - p[0] * W, (q[1] - p[1] * H) * 1.4) / (w * unit() * .62)) * .5; });
    if (bad < low) { low = bad; best = q; }
  }
  return best;
}
function send(x, y, dx, dy, { size = 1, speed = 1, wait = 0 } = {}) {
  const w = clamp(face.w / Math.min(W, H * 1.4), .12, .42) * .52 * size * rnd(.9, 1.1), [tx, ty] = land(x, y, dx, dy, w);
  const lean = clamp((tx - x) / W * 1.2, -.5, .5);
  flying.push({ x, y, dx, dy, born: now + wait, last: clamp(.95 / speed, .5, 1.1), beat: rnd(8, 11), sway: rnd(-1, 1),
    to: { x: tx / W, y: ty / H, w, r: lean + rnd(-.22, .22), img: stamps[turn++ % stamps.length] } });
  calls.first ||= now;
}
function throwKiss(h, t) {
  const v = clamp(Math.hypot(h.vx, h.vy) / face.w / 3), dx = h.x - face.mx, dy = h.y - face.my;
  calls.push(t);
  send(h.x, h.y, dx, dy, { size: .95 + v * .4, speed: .9 + v * .7 });
  h.threw = t;
}
function burst(t) {
  burstAt = t;
  for (let i = 0; i < 9; i++) { const a = rnd(0, 6.3); send(face.mx + Math.cos(a) * face.w * .4, face.my + Math.sin(a) * face.w * .3, Math.cos(a), Math.sin(a) * .7, { size: rnd(.4, .85), speed: rnd(.8, 1.2), wait: i * .05 }); }
}
const calls = []; let burstAt = -9;
// 手掌抹过去：每一条快慢不一样，边上拖出一丝一丝
function smear(p) {
  const c = old.getContext('2d'), n = 46, soft = W * .07, drag = W * .13; c.setTransform(D, 0, 0, D, 0, 0); c.globalCompositeOperation = 'destination-out';
  if (swept < 0) { c.translate(W, 0); c.scale(-1, 1); }
  const far = p * (W + soft + drag);
  for (let i = 0; i < n; i++) {
    const x = far - drag * (.5 + .3 * Math.sin(i * .53) + .2 * Math.sin(i * 2.9)); if (x <= 0) continue;
    const s = c.createLinearGradient(x - soft, 0, x, 0); s.addColorStop(0, '#000'); s.addColorStop(1, 'transparent'); c.fillStyle = s; c.fillRect(0, i * H / n, x, H / n + 1);
  }
  c.globalCompositeOperation = 'source-over';
}

function draw(dt) {
  g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H);
  if (mode === 'try') dummy();
  // 玻璃有厚度：背面的镜子里还有一个淡淡的影子
  const sheet = (c, k) => { g.globalAlpha = .17 * k; g.drawImage(c, 4, 6, W, H); g.globalAlpha = k; g.drawImage(c, 0, 0, W, H); g.globalAlpha = 1; };
  const gone = (now - fading) / (swept ? .5 : .32);
  if (gone < 1) { if (swept) smear(1 - (1 - gone) ** 2); sheet(old, swept ? 1 : (1 - gone) ** 2); }
  sheet(glass, 1);
  hands.forEach((h) => nib(h, dt));
  const size = unit();
  for (let i = flying.length - 1; i >= 0; i--) {
    const f = flying[i], m = f.to, t = (now - f.born) / (calm.matches ? .01 : f.last); if (t < 0) continue;
    const tx = m.x * W, ty = m.y * H;
    if (t >= 1 && !f.hit) { f.hit = now; smack(clamp(m.w * 3)); }
    if (f.hit) {
      // 贴上：先压扁，再离开，留下印子
      const s = (now - f.hit) / .2;
      if (s >= 1) { marks.push(m); stamp(onGlass(), m); flying.splice(i, 1); continue; }
      g.globalAlpha = clamp(s * 2.5); stamp(g, m); g.globalAlpha = 1;
      const k = m.w * size / SPAN * (1.08 + s * .16);
      g.save(); g.globalAlpha = (1 - s) ** 1.5; g.translate(tx, ty); g.rotate(m.r); g.scale(1.06, .94); g.drawImage(shiny, -SW * k / 2, -SH * k / 2, SW * k, SH * k); g.restore();
      continue;
    }
    // 先离开手，再越来越快地朝镜子来
    const e = t * t * (1.9 - .9 * t), arc = Math.sin(t * Math.PI), side = Math.sin(t * 7 + f.sway * 3) * face.w * .09 * (1 - t) * Math.sign(f.sway);
    const x = mix(f.x, tx, e) + side, y = mix(f.y, ty, e) - arc * face.w * .26;
    const k = m.w * size / SPAN * mix(.32, 1.08, t * t) * clamp(t * 9), flap = 1 - .42 * Math.abs(Math.sin(t * f.beat)) * (1 - t * t);
    g.save(); g.translate(x, y); g.rotate(m.r * t + Math.sin(t * 6 + f.sway) * .16 * (1 - t)); g.scale(1 + (1 - flap) * .12, flap);
    g.drawImage(shiny, -SW * k / 2, -SH * k / 2, SW * k, SH * k); g.restore();
  }
}

/* ---------------------------------------------------------------- 认动作
   手到过嘴边（near）→ 上膛；然后离开，或者朝镜头伸（手变大）→ 飞出去。
   距离都用脸宽来量，坐近坐远一样。 */
const hands = [0, 1].map(() => ({ on: false, seen: -9, threw: -9 }));
function track(seen, t) {
  // 手甩得快时，同一只手会被认成重叠的两只，只留一只
  const found = seen.filter((f, i) => !seen.slice(0, i).some((o) => Math.hypot(o.x - f.x, o.y - f.y) < Math.max(o.size, f.size) * .6));
  const free = [...hands];
  // 先配离得近的，手挡住脸时会丢一会儿，0.8 秒内回来还算同一只
  found.map((f) => ({ f, d: Math.min(...hands.map((h) => (t - h.seen < .8 ? Math.hypot(h.x - f.x, h.y - f.y) : 1e5))) })).sort((a, b) => a.d - b.d).forEach(({ f }) => {
    const far = (o) => (t - o.seen < .8 ? Math.hypot(o.x - f.x, o.y - f.y) * (o.pen ? .5 : 1) : 1e5), h = free.sort((a, b) => far(a) - far(b)).shift(); if (!h) return;
    const gap = t - h.seen;
    if (gap > .8) Object.assign(h, { x: f.x, y: f.y, size: f.size, vx: 0, vy: 0, near: -9, armed: false, small: f.size, since: t, wrote: -9, calm: t, trail: [], maybe: 0, pre: null, pen: null, fist: false, spent: false, v: 0, puff: 0, blow: false, close: -9 });
    else { const d = Math.max(gap, .016), k = .55; h.vx = mix(h.vx, (f.x - h.x) / d, k); h.vy = mix(h.vy, (f.y - h.y) / d, k); h.x = f.x; h.y = f.y; h.size = mix(h.size, f.size, .5); }
    h.tips = f.tips; h.seen = t; if (!wave(h, f, t) && !write(h, f, t)) judge(h, t);
  });
}
/* 擦掉：张开手掌，朝一边快速挥过一大段。
   从嘴边出发的是送吻，停在嘴边的是要亲，都不算；写完字挪手也不算，要整只手张开。 */
let wiped = -9;
function wave(h, f, t) {
  const p = h.trail, e = { x: f.x, y: f.y, t, open: f.open }; p.push(e); while (t - p[0].t > .6) p.shift();
  if (p.length < 3 || t - wiped < 1 || h.armed || h.blow || t - h.wrote < .25 || hands.some((o) => t - o.threw < .8) || !(marks.length + lines.length)) { h.maybe = 0; return false; }
  // 往回找这一挥是从哪开始的。摄像头会给重复的画面，停一两帧、抖一点都算还在挥
  const way = Math.sign(e.x - p[0].x) || 1; let i = p.length - 1; for (let j = i - 1; j >= 0 && (p[j].x - p[i].x) * way < W * .012; j--) if ((p[j].x - p[i].x) * way < 0) i = j;
  const s = p[i], run = Math.abs(e.x - s.x), part = p.slice(i), far = (o) => Math.hypot(o.x - face.mx, o.y - face.my) > face.w * .62;
  if (run < Math.min(W * .5, Math.max(face.w * 1.35, W * .25)) || Math.abs(e.y - s.y) > run * .6 || !far(s) || !far(e) || part.filter((o) => o.open).length < part.length * .6) {
    // 朝脸挥过来、停在半路：等一下，手没有去亲，才算擦
    if (!h.maybe || t - h.maybe < .25) return false;
    const dir = h.dir, off = Math.min(...f.tips.map(([x, y]) => Math.hypot(x - face.mx, y - face.my))) < face.w * .6; h.maybe = 0; if (off) return false;
    return clear(h, t, dir);
  }
  const past = (e.x - face.mx) * way; if (past < face.w * .5 && (s.x - face.mx) * way < 0) { h.maybe ||= t; h.dir = way; return false; }
  return clear(h, t, way);
}
function clear(h, t, way) {
  h.maybe = 0; wiped = t; calls.wiped ||= now; h.spent = true; wipe(way); return true;
}
/* 写字。伸食指出墨，握拳停墨。返回 true 就不再当飞吻看。
   开始写以后，手指经过嘴边、口红架都照写不误；一两帧没认清也不断笔。 */
const HOLD = 1;   // 最后一个点先悬着：握拳时指尖会往里勾一下
// 手停着就压住抖动，动得越快越跟手（One Euro）
function steady(h, [x, y], t) {
  const dt = t - (h.nt || 0); h.nt = t;
  if (!(dt < .25)) { h.nx = h.rx = x; h.ny = h.ry = y; h.v = 0; return; }
  const low = (hz) => 1 - Math.exp(-6.283 * hz * dt);
  h.v = mix(h.v, Math.hypot(x - h.rx, y - h.ry) / Math.max(dt, .008) / H, low(6)); h.rx = x; h.ry = y;
  const k = low(2 + h.v * 22); h.nx = mix(h.nx, x, k); h.ny = mix(h.ny, y, k);
}
function write(h, f, t) {
  steady(h, f.tip, t);
  if (pick >= 0 && t - pickAt > .3) point(-1);
  const p = [h.nx, h.ny, clamp(h.v / 1.6)];
  if (h.pen) {
    h.wrote = t;
    if (f.pose === 'point') {
      // 刚才没认清的那几个点，手指还伸着，就补上
      h.buf.forEach((q) => h.pen.add(...q)); h.buf.length = 0; h.doubt = 0; h.pen.add(...p); h.pen.trace(HOLD);
      if (!inTray(h) || over(h) === shade || h.v > .15) h.rest = t; else if (t - h.rest > .4) {
        // 停在另一支口红上：换色。要是这一笔就是直直伸过来拿口红的，不留
        const i = over(h), q = h.pen.pts, a = q[0], b = q[q.length - 1], far = Math.hypot(b[0] - a[0], b[1] - a[1]), long = q.reduce((o, p, j) => o + (j ? Math.hypot(p[0] - q[j - 1][0], p[1] - q[j - 1][1]) : 0), 0);
        if (t - h.began < 1.6 && far > long * .9 && b[1] - a[1] > far * .5) { h.pen = null; repaint(); } else lift(h, t);
        choose(i);
      }
      return true;
    }
    if (!h.doubt) { h.doubt = t; h.wide = false; } h.wide ||= f.pose === 'open'; h.buf.push(p);
    if (t - h.doubt > (f.pose === 'fist' ? .05 : f.pose === 'open' ? .08 : .35)) { lift(h, t); h.fist = !h.wide; }
    return true;
  }
  if (f.pose === 'open') h.fist = false; else if (t - h.wrote > 2.5) h.fist = false;
  if (inTray(h) && (f.pose === 'point' || f.two)) { h.pre = null; h.ready = true; reachTray(h, t); return true; }
  if (f.pose !== 'point' || t - h.threw < .3) { h.pre = null; h.ready = false; return h.fist; }   // 写完握着拳挪来挪去，不算飞吻
  h.ready = true; (h.pre ||= []).push([...p, t]);
  // 手正飞快地动，或者正在送吻，要看久一点才信
  if (h.pre.length < 2 || t - h.pre[0][3] < (h.armed || h.v > 1.3 ? .16 : .06)) return !h.armed;
  h.pen = new Stroke(SHADES[shade][1], unit() * .021); h.pre.forEach(([x, y, v]) => h.pen.add(x, y, v)); h.pen.trace(HOLD);
  Object.assign(h, { pre: null, buf: [], doubt: 0, shown: 1, began: t, rest: t, wrote: t, armed: false, blow: false, near: -9 });
  return true;
}
function lift(h, t) {
  h.pre = null; if (!h.pen) return; const s = h.pen; h.pen = null; h.wrote = t; h.fist = true;
  h.spent = Math.hypot(h.nx - face.mx, h.ny - face.my) < face.w * .9;   // 在嘴边收笔，要先离开再回来才算亲
  s.finish(onGlass(), HOLD); lines.push({ hex: s.hex, w: s.width / unit(), seed: s.seed, pts: s.pts.map(([x, y, f]) => [x / W, y / H, f]) }); calls.wrote ||= now;
}
// 指尖蘸着口红。摄像头一秒 30 张，屏幕一秒 60 次以上，中间的由这里补匀
function nib(h, dt) {
  if (now - h.seen > .4) { lift(h, now); h.ready = false; return; }
  if (!h.ready && !h.pen) return;
  let x = h.nx, y = h.ny;
  if (h.pen) {
    const s = h.pen, n = s.pts.length; h.shown += (n - h.shown) * (1 - Math.exp(-dt / .02)); const k = clamp(Math.ceil(h.shown), 1, n);
    s.draw(onGlass(), Math.min(s.sure, k)); s.draw(g, k, false); [x, y] = s.pts[k - 1];
  }
  const w = unit() * (h.pen ? .0135 : .0115); g.fillStyle = SHADES[shade][1]; g.beginPath(); g.arc(x, y, w, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(x - w * .32, y - w * .36, w * .3, w * .18, -.6, 0, 7); g.fill();
}
/* 食指伸到口红上，停一下，就拿起来 */
let boxes = [], pick = -1, pickAt = 0;
const over = (h) => boxes.findIndex((b) => h.nx > b.left && h.nx < b.right && h.ny > b.top), inTray = (h) => over(h) >= 0;
function reachTray(h, t) { const i = over(h); if (i !== pick) { point(i); pickAt = t; h.reach = t; } else { if (t - h.reach > .32) choose(i); pickAt = t; } }
function point(i) { pick = i; [...tray.children].forEach((b, j) => b.classList.toggle('hot', i === j)); }

function judge(h, t) {
  if (t - face.seen > 4) return;   // 手挡着脸时认不到脸，先用刚才的位置
  const fw = face.w, d = Math.min(...h.tips.map(([x, y]) => Math.hypot(x - face.mx, y - face.my))) / fw, far = Math.hypot(h.x - face.mx, h.y - face.my) / fw;
  if (d < .37) {
    // 要在嘴边停一下才算亲，只是路过不算
    if (Math.hypot(h.vx, h.vy) > fw * 1.1) h.calm = t;
    if (!h.armed && !h.spent && t - h.wrote > .35 && t - h.calm > .1) {
      h.armed = true; h.since = h.calm; h.small = h.size;
    }
    h.near = t; h.small = Math.min(h.small, mix(h.small, h.size, .3));
  } else { h.calm = t; if (d > .6) h.spent = false; }
  if (h.armed && t - h.near > 1.2) h.armed = false;
  if (d < .9) h.close = t;
  // 吹：手在嘴下面托着，嘴嘟起来
  const under = h.y - face.my > Math.abs(h.x - face.mx), steady = Math.hypot(h.vx, h.vy) < fw * 1.6, cup = steady && d > .16 && far < 1.7 && h.y > face.my + fw * .12;
  if (cup && face.pucker && t - face.seen < .25 && (h.armed || h.blow || t - h.near < 3)) { if (!h.blow) h.puff = t; h.blow = true; return; }
  h.blow = false;
  // 往下放可能是要托着吹，所以要放得更远才算送出去
  const grown = h.size / h.small, out = d > .5 && far > (under ? 1.25 : .8), push = grown > 1.45 && h.size > fw * .45;
  // 刚亲过的那只跟丢了，这只从嘴边出来，就是它
  const lost = out && !h.armed && t - h.close < .5 && hands.find((o) => o !== h && o.armed && t - o.seen > .05 && t - o.near < .7);
  if (lost) { lost.armed = false; h.armed = true; h.since = lost.since; }
  if (h.armed && t - h.since > .1 && (out || push)) { h.armed = false; h.spent = true; throwKiss(h, t); }
  // 两只手一起离开嘴边：另一只刚送过，这只也在往外走
  if (out && t - h.close < 1 && t - burstAt > 1 && hands.some((o) => o !== h && t - o.threw < .6)) burst(t);
}
function puffs(t) {
  hands.forEach((h) => {
    if (!h.blow || t - h.seen > .4 || t - h.puff < .15 || t - (h.blew || 0) < .12) return;
    const fw = face.w; h.blew = t; h.armed = false; h.spent = true; calls.push(t);   // 真吹出来了，才不再算一次送出
    send(h.x + rnd(-.12, .12) * fw, h.y - fw * .1, h.x - face.mx + rnd(-1, 1) * fw, rnd(-1, .4) * fw, { size: rnd(.34, .62), speed: rnd(.8, 1.25) });
  });
}

let low = null, wide = 0, samples = [];
function readFace(r, t, ratio) {
  const p = r.faceLandmarks[0]; if (!p) { if (t - face.seen > .5) { face.on = false; face.pucker = false; } return; }
  const at = (i) => spot(p[i].x, p[i].y), a = at(234), b = at(454), top = at(10), chin = at(152), l = at(61), q = at(291);
  const covered = hands.some((h) => t - h.seen < .3 && (Math.hypot(h.x - face.mx, h.y - face.my) < h.size * 1.05 || Math.min(...h.tips.map(([x, y]) => Math.hypot(x - face.mx, y - face.my))) < face.w * .37));
  const k = face.on ? (covered ? .15 : .6) : 1, w = Math.max(Math.hypot(a[0] - b[0], a[1] - b[1]), Math.hypot(top[0] - chin[0], top[1] - chin[1]) * .72);
  face.w = mix(face.w, w, face.on ? .25 : 1); face.x = mix(face.x, (top[0] + chin[0]) / 2, k); face.y = mix(face.y, (top[1] + chin[1]) / 2, k);
  face.mx = mix(face.mx, (l[0] + q[0]) / 2, k); face.my = mix(face.my, (at(13)[1] + at(14)[1]) / 2, k); face.on = true; face.seen = t;
  // 嘟嘴：嘴比平时窄，加上模型自己的判断。每个人平时的嘴不一样，所以只看变化
  const s = {}; (r.faceBlendshapes[0]?.categories || []).forEach((c) => { s[c.categoryName] = c.score; });
  const v = s.mouthPucker || 0, m = Math.hypot(l[0] - q[0], l[1] - q[1]) / w;
  if (low === null) { low = v; wide = m; }
  if (!covered) { low = mix(low, v, v < low ? .2 : .004); wide = mix(wide, m, m > wide ? .08 : .004); }
  const score = clamp((1 - m / wide) / .2) * .6 + clamp((v - low) / Math.max(.2, (1 - low) * .6)) * .6;
  face.pucker = !covered && score > (face.pucker ? .38 : .52);   // 手挡着嘴时，模型看到的嘴是猜的，不算 face.score = score;
  // 趁你没动，记下你的唇形
  if (samples && !covered && t > opened + .8 && score < .25 && (s.jawOpen || 0) < .06 && Math.max(s.mouthSmileLeft || 0, s.mouthSmileRight || 0) < .35) {
    samples.push(lipsFrom(p, ratio));
    if (samples.length >= 14) { lips = average(samples); samples = null; mix_lipstick(); }
  }
}

/* ---------------------------------------------------------------- 摄像头 */
let mode = 'start', opened = 0, marker = null, grabber = null, lastFrame = -1, tick = 0, mark = 0;
const spot = (nx, ny) => { const s = Math.max(W / cam.videoWidth, H / cam.videoHeight); return [W / 2 + (.5 - nx) * cam.videoWidth * s, H / 2 + (ny - .5) * cam.videoHeight * s]; };
let fresh = false, due = false;
const watch = () => { fresh = true; cam.requestVideoFrameCallback(watch); };
// 柔光只要一张很小的画面，放大了自然是糊的
const gl = glow.getContext('2d'); function soften() { gl.filter = 'blur(2px) brightness(1.1) saturate(1.15)'; gl.drawImage(cam, -3, -2, glow.width + 6, glow.height + 4); }
function look() {
  if (cam.readyState < 2) return;
  if (!cam.requestVideoFrameCallback && cam.currentTime !== lastFrame) { lastFrame = cam.currentTime; fresh = true; }
  // 摄像头来了新画面才看，同一张不看两遍。先看手，下一拍再看脸，不挤在一起；写字时脸少看几次
  if (!fresh) { if (due) { due = false; mark = Math.max(mark + 1, performance.now()); readFace(marker.detectForVideo(cam, mark), now, cam.videoWidth / cam.videoHeight); } return; }
  fresh = false; mark = Math.max(mark + 1, performance.now()); tick++;
  if (tick % (hands.some((h) => h.pen) ? 6 : 1) === 0) due = true;
  soften();
  const r = grabber.detectForVideo(cam, mark);
  track(r.landmarks.map((p, n) => {
    const e = r.worldLandmarks[n] || p, dir = (a, b) => { const d = [e[b].x - e[a].x, e[b].y - e[a].y, e[b].z - e[a].z], l = Math.hypot(...d) || 1; return d.map((o) => o / l); };
    // 每根手指有多直：1 是笔直，0 以下是弯回来
    const straight = [5, 9, 13, 17].map((m) => { const a = dir(m, m + 1), b = dir(m + 1, m + 3); return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; });
    const [i1, m1, r1, p1] = straight, two = i1 > .72 && r1 < .5 && p1 < .6;
    const pose = i1 < .2 ? 'fist' : m1 > .65 && i1 > .5 ? 'open' : i1 > .68 && m1 < .5 && (r1 < .5 || p1 < .5) ? 'point' : '';
    const open = Math.min(...straight) > .6;
    const q = p.map((o) => spot(o.x, o.y)), c = [0, 5, 9, 13, 17].map((i) => q[i]), dist = (a, b) => Math.hypot(q[a][0] - q[b][0], q[a][1] - q[b][1]);
    const x = c.reduce((s, o) => s + o[0], 0) / 5, y = c.reduce((s, o) => s + o[1], 0) / 5;
    return { x, y, size: Math.max(dist(0, 9), dist(5, 17) * 1.25), tips: [[x, y], q[8], q[12], q[16], q[9]], tip: q[8], pose, two, open };
  }), now);
}
async function open() {
  const go = $('#go'), lead = $('#lead'); go.disabled = true; go.textContent = '正在打开…';
  hear();
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' } });
    cam.srcObject = stream; await cam.play();
  } catch (e) {
    console.warn(e); go.disabled = false; go.textContent = '再试一次';
    lead.textContent = !navigator.mediaDevices ? '这里打不开摄像头。点右上角的菜单，选“在浏览器打开”，用 Safari 或 Chrome 再试。' : e.name === 'NotAllowedError' ? '浏览器没有拿到摄像头权限。点地址栏左边的图标，允许摄像头，再试一次。' : '没有找到能用的摄像头。关掉正在用它的软件，再试一次。'; return;
  }
  try {
    go.textContent = '正在准备，第一次要等一会儿…';
    const { FilesetResolver, FaceLandmarker, HandLandmarker } = await import(`${MP}/vision_bundle.mjs`), files = await FilesetResolver.forVisionTasks(`${MP}/wasm`);
    [marker, grabber] = await Promise.all([
      FaceLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: `${MODEL}/face_landmarker/face_landmarker/float16/1/face_landmarker.task`, delegate: 'GPU' }, runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true }),
      HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: `${MODEL}/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`, delegate: 'GPU' }, runningMode: 'VIDEO', numHands: 2, minHandDetectionConfidence: .4, minHandPresenceConfidence: .4, minTrackingConfidence: .4 }),
    ]);
    // 第一次识别会卡一下，在进场前先跑掉
    mark = performance.now(); marker.detectForVideo(cam, mark); grabber.detectForVideo(cam, mark);
  } catch (e) {
    console.warn(e); cam.srcObject.getTracks().forEach((t) => t.stop()); cam.srcObject = null; go.disabled = false; go.textContent = '再试一次'; lead.textContent = '动作识别没有下载下来。检查一下网络，再试一次。'; return;
  }
  cam.classList.add('on'); glow.classList.add('on'); if (cam.requestVideoFrameCallback) watch(); enter('cam');
}
function enter(m) { intro = null; wipe(); mode = m; opened = now = performance.now() / 1000; $('#start').classList.add('gone'); $('#start').inert = true; document.body.classList.add('live'); setTimeout(measure, 700); wake(); if (m === 'try') cv.classList.add('try'); }
function hear() { ear ||= new (window.AudioContext || window.webkitAudioContext)(); ear.resume(); }

/* ---------------------------------------------------------------- 用鼠标试：鼠标就是手 */
const hand = { x: 0, y: 0, down: false, pen: false };
function dummy() {
  const u = Math.min(H * .3, W * .5), x = W / 2, y = H * .43;
  Object.assign(face, { x, y, w: u, mx: x, my: y + u * .34, on: true, seen: now });
  g.fillStyle = '#e6dadd'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#d3bfc5'; g.beginPath(); g.moveTo(x - u * 1.5, H); g.bezierCurveTo(x - u * 1.45, y + u * 1.25, x - u * .3, y + u * 1.3, x - u * .24, y + u * .95); g.lineTo(x - u * .24, y + u * .4); g.lineTo(x + u * .24, y + u * .4); g.lineTo(x + u * .24, y + u * .95); g.bezierCurveTo(x + u * .3, y + u * 1.3, x + u * 1.45, y + u * 1.25, x + u * 1.5, H); g.fill();
  g.fillStyle = '#dccbd0'; g.beginPath(); g.moveTo(x, y - u * .72); g.bezierCurveTo(x + u * .62, y - u * .72, x + u * .6, y + u * .1, x + u * .42, y + u * .42); g.bezierCurveTo(x + u * .3, y + u * .64, x + u * .14, y + u * .74, x, y + u * .74); g.bezierCurveTo(x - u * .14, y + u * .74, x - u * .3, y + u * .64, x - u * .42, y + u * .42); g.bezierCurveTo(x - u * .6, y + u * .1, x - u * .62, y - u * .72, x, y - u * .72); g.fill();
  const k = u * .4 / SPAN; g.drawImage(shiny, face.mx - SW * k / 2, face.my - SH * k / 2, SW * k, SH * k);
}
const where = (e) => { hand.x = e.clientX; hand.y = e.clientY; };
cv.addEventListener('pointerdown', (e) => { if (mode !== 'try') return; hear(); where(e); hand.down = true; hand.pen = Math.hypot(hand.x - face.mx, hand.y - face.my) > face.w * .3; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', (e) => { if (hand.down) where(e); });
['pointerup', 'pointercancel'].forEach((n) => cv.addEventListener(n, () => { hand.down = false; }));

/* ---------------------------------------------------------------- 口红架 */
tray.innerHTML = SHADES.map(([name, c], i) => `<button type="button" style="--c:${c}" aria-label="口红：${name}" aria-pressed="${i === 0}"><svg viewBox="0 0 44 150" aria-hidden="true"><g class="bullet"><path d="M10 92V30C10 17 20 6 33 3c1.500-.3 2.500.6 2.500 2V92Z" fill="var(--c)"/><path d="M10 34C10 19 21 7 34 4c1 9-9 25-24 30Z" fill="#fff" opacity=".3"/><path d="M14.500 40v50" stroke="#fff" stroke-width="2.600" stroke-linecap="round" opacity=".38"/><path d="M32 22v70" stroke="#000" stroke-width="5" opacity=".1"/></g><path d="M7 78h30v24H7z" fill="url(#metal)"/><path d="M3 100h38v50H3z" fill="url(#case)"/></svg></button>`).join('');
function choose(i) { if (i === shade) return; shade = i; [...tray.children].forEach((o, j) => o.setAttribute('aria-pressed', i === j)); click(); clearTimeout(choose.t); choose.t = setTimeout(mix_lipstick, 30); }
[...tray.children].forEach((b, i) => { b.onclick = () => choose(i); });
const measure = () => { boxes = [...tray.children].map((b) => { const r = b.getBoundingClientRect(); return { left: r.left - 3, right: r.right + 3, top: Math.min(r.top - 14, H * .8) }; }); };
function click() { if (!ear || ear.state !== 'running') return; const t = ear.currentTime, o = ear.createOscillator(), a = ear.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(1500, t); o.frequency.exponentialRampToValueAtTime(700, t + .03); a.gain.setValueAtTime(.12, t); a.gain.exponentialRampToValueAtTime(.0001, t + .05); o.connect(a).connect(ear.destination); o.start(t); o.stop(t + .06); }
clean.onclick = () => wipe();
addEventListener('keydown', (e) => { if (mode === 'start') return; if (e.code === 'Space' || e.key === 'Backspace') { e.preventDefault(); wipe(); } else if (SHADES[e.key - 1]) choose(e.key - 1); });
// 不动鼠标，“擦干净”自己收起来，拍出来画面里只有口红
let sleep = 0; const wake = () => { clean.classList.remove('quiet'); document.body.classList.remove('still'); clearTimeout(sleep); sleep = setTimeout(() => { clean.classList.add('quiet'); document.body.classList.add('still'); }, 2500); };
addEventListener('pointermove', wake); addEventListener('pointerdown', wake);
$('#go').onclick = open; $('#fake').onclick = () => { hear(); enter('try'); };

function hint() {
  if (mode === 'start') return '';
  if (calls.first && calls.wrote) { hint.at ||= now; return mode === 'cam' && !calls.wiped && now - hint.at > 1.5 && now - hint.at < 6.5 ? '张开手掌一挥，全部擦掉' : ''; }
  if (mode === 'try') return calls.wrote ? '从嘴唇按住，往外甩' : '按住空的地方，写几个字';
  if (!face.on) return '坐到镜头前';
  return calls.wrote ? '亲一下手，送出来' : '伸出食指就能写，握拳就停';
}

/* ---------------------------------------------------------------- 开场：口红自己写下 mwah，再印一个吻 */
let intro = null;
function poster(play) {
  marks.length = lines.length = 0; fit();
  const tall = H > W, s = tall ? W * .175 : Math.min(W * .128, H * .25), x0 = tall ? W * .08 : W * .09, y0 = tall ? H * .4 : H * .5;
  const pen = new Stroke(SHADES[0][1], s * .19); MWAH.forEach(([x, y]) => pen.pts.push([x0 + x * s + y * -s * .14, y0 + y * s, .2]));
  const kiss = { x: (x0 + s * (tall ? 4.1 : 5.55)) / W, y: (y0 + s * (tall ? 1.15 : -.62)) / H, w: s * (tall ? 1.7 : 1.75) / unit(), r: -.24, img: stamps[2] };
  intro = { pen, kiss, at: now + .35, n: pen.pts.length };
  if (!play || calm.matches) { pen.end(onGlass(), intro.n); marks.push(kiss); stamp(onGlass(), kiss); intro = null; }
}
function opening() {
  if (!intro) return; const t = (now - intro.at) / 1.7; if (t < 0) return;
  if (t < 1) { intro.pen.draw(onGlass(), Math.floor(t * intro.n)); return; }
  if (!intro.done) { intro.done = now; intro.pen.end(onGlass(), intro.n); }
  const k = intro.kiss; flying.push({ x: W * .8, y: H * 1.1, born: now, last: .55, beat: 9, sway: .5, to: k }); face.w ||= H * .3; intro = null;
}
addEventListener('resize', () => { if (mode === 'start') poster(); else fit(); measure(); });

let before = performance.now();
function loop(ms) {
  requestAnimationFrame(loop); const dt = clamp((ms - before) / 1000, .001, .05); before = ms; now = performance.now() / 1000;
  if (mode === 'cam') look();
  if (mode === 'try' && face.on && hand.down) track([{ x: hand.x, y: hand.y, size: face.w * .6, tips: [[hand.x, hand.y]], tip: [hand.x, hand.y], pose: hand.pen ? 'point' : 'open' }], now);
  if (mode === 'try' && !hand.down) hands.forEach((h) => { lift(h, now); h.ready = false; });
  if (mode !== 'start') puffs(now);
  if (mode === 'start') opening();
  say(hint()); draw(dt);
}
mix_lipstick(); poster(true); requestAnimationFrame(loop);
if (location.hash === '#debug') window.kiss = { face, hands, flying, marks, calls, lines, get shade() { return shade; }, get boxes() { return boxes; } };
