/* The lanyard pass: a small Verlet solver (fixed 1/120 s steps, 10 constraint passes).
   Strap = a chain of particles; card = a rigid body of 5 particles tied to each other. */
import { $, clamp, lerp, RM, getPass, setPass, onPass } from './util.js';
import { INK } from './art.js';

const view = $('#v-pass'), cvs = $('#strap'), badge = $('#badge');
const ctx = cvs.getContext('2d');
const STEP = 1 / 120, ITER = 10, DAMP = .988;
let W, H, dpr, bw, bh, unit, anchor, P = [], C = [], strapN = 12, body = [], grab = null;
let on = false, raf = 0, last = 0, acc = 0, t = 0, nudgeAt = 0, ptr = { x: -999, y: -999 };

function P_(x, y, pinned = false) { return { x, y, px: x, py: y, pinned }; }
function link(a, b, k, len) { C.push({ a, b, k, len: len ?? Math.hypot(a.x - b.x, a.y - b.y) }); }

function setup() {
  W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio, 2);
  cvs.width = W * dpr; cvs.height = H * dpr;
  const mob = W / H < 1.2 || W < 860;
  bw = mob ? Math.min(W * .58, H * .34 / 1.4 * 1.4, 300) : Math.min(320, H * .5 / 1.4);
  bh = bw * 1.4; unit = bw / 2.5;
  badge.style.setProperty('--bw', bw + 'px');
  anchor = { x: mob ? W / 2 : Math.min(W * .4, W - 380 - bw * .7), y: -20 };
  const strapLen = mob ? H * .2 : H * .3;
  strapN = 12; const sp = strapLen / strapN;
  P = []; C = []; body = [];
  const drop = RM ? 0 : H * 1.1;  // the hook drops in from above
  const a0 = P_(anchor.x, anchor.y, true); P.push(a0);
  for (let i = 1; i <= strapN; i++) P.push(P_(anchor.x + (i % 2 ? 1.5 : -1.5), anchor.y + i * sp - drop));
  for (let i = 0; i < strapN; i++) link(P[i], P[i + 1], .9, sp);
  for (let i = 0; i < strapN - 1; i++) link(P[i], P[i + 2], .35, sp * 2);
  const end = P[strapN], clipLen = unit * .72 * .5;
  const top = end.y + clipLen, left = anchor.x - bw / 2;
  const TL = P_(left, top), TR = P_(left + bw, top), BR = P_(left + bw, top + bh), BL = P_(left, top + bh), CL = P_(anchor.x, top + bh * .035);
  body = [TL, TR, BR, BL, CL]; P.push(...body);
  for (let i = 0; i < body.length; i++) for (let j = i + 1; j < body.length; j++) link(body[i], body[j], 1);
  link(end, CL, 1, clipLen);
  // a little sideways kick so it swings in
  body.forEach(p => { p.px = p.x - 6; });
}

function step() {
  t += STEP;
  const g = 34 * unit * STEP * STEP;
  const breeze = (Math.sin(.7 * t) + Math.sin(.43 * t)) * .0012 * unit;
  const maxV = .14 * unit;
  if (t > nudgeAt) { nudgeAt = t + 8 * (1 + (Math.random() - .5) * .8); if (!grab) body.forEach(p => { p.px -= .01 * unit * (Math.random() < .5 ? -1 : 1) * 6; }); }
  for (const p of P) {
    if (p.pinned) continue;
    let vx = (p.x - p.px) * DAMP, vy = (p.y - p.py) * DAMP;
    const sp = Math.hypot(vx, vy); if (sp > maxV) { vx *= maxV / sp; vy *= maxV / sp; }
    p.px = p.x; p.py = p.y;
    p.x += vx + (body.includes(p) ? breeze : 0); p.y += vy + g;
    // the pointer brushes the strap aside
    const dx = p.x - ptr.x, dy = p.y - ptr.y, d = Math.hypot(dx, dy), r = .22 * unit * 4;
    if (!body.includes(p) && d < r && d > .01) { const f = (r - d) / r * .6; p.x += dx / d * f; p.y += dy / d * f; }
  }
  if (grab) { grab.x += (grab.tx - grab.x) * .2; grab.y += (grab.ty - grab.y) * .2; }
  for (let k = 0; k < ITER; k++) {
    for (const c of C) solve(c.a, c.b, c.len, c.k);
    if (grab) grab.links.forEach(l => solve(grab, l.p, l.len, .55, true));
  }
}
function solve(a, b, len, k, aFixed = false) {
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-6;
  const diff = (d - len) / d * k;
  const wa = a.pinned || aFixed ? 0 : 1, wb = b.pinned ? 0 : 1, sum = wa + wb; if (!sum) return;
  const ox = dx * diff / sum, oy = dy * diff / sum;
  a.x += ox * wa; a.y += oy * wa; b.x -= ox * wb; b.y -= oy * wb;
}

/* ---------- draw ---------- */
function catmull(pts, samples) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const n = Math.ceil(samples / (pts.length - 1));
    for (let s = 0; s < n; s++) {
      const u = s / n, u2 = u * u, u3 = u2 * u;
      out.push({
        x: .5 * (2 * p1.x + (-p0.x + p2.x) * u + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * u2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * u3),
        y: .5 * (2 * p1.y + (-p0.y + p2.y) * u + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * u2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * u3)
      });
    }
  }
  out.push(pts[pts.length - 1]); return out;
}
const STRAP_TXT = 'LOW WEIR BREWING CO. ✱ BREWERY TOUR ✱ ';
function draw() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
  const end = P[strapN], CL = body[4];
  const pts = catmull(P.slice(0, strapN + 1), 56);
  const sw = unit * .46 * .62;
  // ribbon
  const L = [], R = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let tx = b.x - a.x, ty = b.y - a.y; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    const taper = 1 - Math.max(0, (i / pts.length - .8)) * 1.4;     // twists narrower toward the clip
    const w = sw / 2 * taper; pts[i].tx = tx; pts[i].ty = ty;
    L.push([pts[i].x - ty * w, pts[i].y + tx * w]); R.push([pts[i].x + ty * w, pts[i].y - tx * w]);
  }
  ctx.beginPath(); L.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); for (let i = R.length - 1; i >= 0; i--) ctx.lineTo(R[i][0], R[i][1]); ctx.closePath();
  ctx.fillStyle = INK.malt; ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 1; ctx.stroke();
  // woven text along the strap
  ctx.fillStyle = INK.foam; ctx.font = `700 ${sw * .5}px 'Courier Prime', monospace`; ctx.textBaseline = 'middle';
  let dist = 0, ci = 0; const cw = sw * .34; let next = sw * .6;
  for (let i = 1; i < pts.length; i++) {
    const seg = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    dist += seg;
    while (dist > next && i < pts.length - 4) {
      const ch = STRAP_TXT[ci++ % STRAP_TXT.length];
      ctx.save(); ctx.translate(pts[i].x, pts[i].y); ctx.rotate(Math.atan2(pts[i].ty, pts[i].tx)); ctx.fillText(ch, -cw / 2, 0); ctx.restore();
      next += cw;
    }
  }
  // metal clip: swivel ring and hook between strap end and the card
  const ang = Math.atan2(CL.y - end.y, CL.x - end.x) - Math.PI / 2;
  ctx.save(); ctx.translate(end.x, end.y); ctx.rotate(ang);
  const len = Math.hypot(CL.x - end.x, CL.y - end.y), mw = sw * .7;
  const gr = ctx.createLinearGradient(-mw, 0, mw, 0); gr.addColorStop(0, '#6d6d6d'); gr.addColorStop(.45, '#e8e8e8'); gr.addColorStop(1, '#5a5a5a');
  ctx.fillStyle = gr; ctx.strokeStyle = 'rgba(0,0,0,.35)';
  roundRect(-mw / 2, -sw * .1, mw, sw * .5, 3); ctx.fill(); ctx.stroke();
  ctx.lineWidth = Math.max(2, sw * .14); ctx.strokeStyle = gr;
  ctx.beginPath(); ctx.ellipse(0, len * .55, sw * .22, len * .36, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  // card transform from its body
  const [TL, TR] = body;
  const a = Math.atan2(TR.y - TL.y, TR.x - TL.x);
  const vx = (TL.x - TL.px + TR.x - TR.px) / 2;
  badge.style.transform = `translate(${TL.x}px,${TL.y}px) rotate(${a}rad) rotateY(${clamp(vx * .8, -14, 14)}deg)`;
}
function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

function frame(now) {
  raf = requestAnimationFrame(frame);
  acc += Math.min(.05, (now - last) / 1000); last = now;
  let n = 0; while (acc >= STEP && n < 8) { step(); acc -= STEP; n++; }
  if (n === 8) acc = 0;
  draw();
}

/* ---------- input ---------- */
let down = null;
badge.addEventListener('pointerdown', e => {
  if (e.button !== 0) return;
  badge.setPointerCapture(e.pointerId); badge.classList.add('hold');
  grab = { x: e.clientX, y: e.clientY, tx: e.clientX, ty: e.clientY, links: body.map(p => ({ p, len: Math.hypot(p.x - e.clientX, p.y - e.clientY) })) };
  down = { x: e.clientX, y: e.clientY, t: performance.now() };
});
badge.addEventListener('pointermove', e => { if (grab) { grab.tx = e.clientX; grab.ty = e.clientY; } });
const release = e => {
  if (!grab) return;
  grab = null; badge.classList.remove('hold');
  body.forEach(p => { p.px = p.x - (p.x - p.px) * .45 * 2.2; p.py = p.y - (p.y - p.py) * .45 * 2.2; });
  if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6 && performance.now() - down.t < 320) flip();
  down = null;
};
badge.addEventListener('pointerup', release); badge.addEventListener('pointercancel', release);
badge.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
badge.tabIndex = 0;
view.addEventListener('pointermove', e => { ptr.x = e.clientX; ptr.y = e.clientY; });
view.addEventListener('pointerleave', () => { ptr.x = ptr.y = -999; });
function flip() {
  badge.classList.toggle('flip');
  body.forEach((p, k) => { p.px += (k === 0 || k === 3 ? 1 : -1) * unit * .012 * 8; });  // a small spin kick
}

/* ---------- pass details ---------- */
/* the art block: press black, with the brewhouse drawn in fine line and the tier cut out of it */
function paintArt() {
  const c = $('#bArt'), S = 400, h = S * .7; c.width = S; c.height = h;
  const x = c.getContext('2d'); x.clearRect(0, 0, S, h);
  x.strokeStyle = INK.foam; x.lineWidth = 1.6; x.globalAlpha = .9;
  // a copper kettle and two fermenters, in outline
  const k = (cx, cy, r) => { x.beginPath(); x.arc(cx, cy, r, Math.PI, 0); x.lineTo(cx + r, cy + r * .9); x.lineTo(cx - r, cy + r * .9); x.closePath(); x.stroke();
    x.beginPath(); x.moveTo(cx, cy - r); x.lineTo(cx, cy - r * 1.4); x.lineTo(cx + r * 1.5, cy - r * 1.4); x.stroke(); };
  const f = (cx, top, w, hh) => { x.beginPath(); x.moveTo(cx - w / 2, top + w / 2); x.arc(cx, top + w / 2, w / 2, Math.PI, 0); x.lineTo(cx + w / 2, top + hh); x.lineTo(cx, top + hh + w * .45); x.lineTo(cx - w / 2, top + hh); x.closePath(); x.stroke();
    x.beginPath(); x.moveTo(cx - w * .3, top + hh + w * .28); x.lineTo(cx - w * .4, h); x.moveTo(cx + w * .3, top + hh + w * .28); x.lineTo(cx + w * .4, h); x.stroke(); };
  k(S * .27, h * .66, S * .12); f(S * .62, h * .12, S * .15, h * .5); f(S * .84, h * .2, S * .13, h * .42);
  x.globalAlpha = .35; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(0, h * .93 + i * 2.4); x.lineTo(S, h * .93 + i * 2.4); x.stroke(); }
}
export function init() {
  const nameIn = $('#nameIn');
  onPass(p => {
    $('#bName').textContent = p.name || 'Your name';
    $('#bName').style.opacity = p.name ? 1 : .35;
    $('#bTier').textContent = p.tier; $('#bNo').textContent = $('#bNo2').textContent = `No. ${p.no}`;
    $('#bSub').textContent = { Tour: 'Saturdays at 11:00, one hour', Tasting: 'Tour, then a flight of four', 'Brew day': 'A full day on the brew team' }[p.tier];
    $('#bFoot').innerHTML = p.tier === 'Tour' ? 'Admit one<br>Brewhouse' : p.tier === 'Tasting' ? 'Admit one<br>Brewhouse &amp; tap room' : 'Admit one<br>Every door';
  });
  const p = getPass(); nameIn.value = p.name;
  document.querySelector(`input[name=tier][value="${p.tier}"]`).checked = true;
  paintArt();
  nameIn.addEventListener('input', () => setPass({ name: nameIn.value.trim() }));
  document.querySelectorAll('input[name=tier]').forEach(r => r.addEventListener('change', () => setPass({ tier: r.value })));
  $('#passForm').addEventListener('submit', e => e.preventDefault());
  addEventListener('resize', () => { if (on) setup(); });
}
export function enter() {
  on = true; setup(); last = performance.now(); acc = 0;
  cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
}
export function leave() { on = false; cancelAnimationFrame(raf); }
