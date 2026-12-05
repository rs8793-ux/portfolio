/* The label press: two linked rollers (labels on the left, the round dies on the right),
   plus the print view where one label is run through the rollers ink by ink. */
import { BREW, BEERS, STYLES } from './data.js';
import { posterLayers, flatten, plateArt, INK, INKNAME, paperTexture, matSrc, illoSrc, labelSrc, loadImg } from './art.js';
import { $, clamp, lerp, smooth, RM } from './util.js';

const ITEMS = [{ i: 0, lineup: true, name: 'The full range', slug: 'tap-list' },
  ...BEERS.map((a, k) => ({ ...a, i: k + 1, slug: a.name.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-') }))];
export const N = ITEMS.length;
export const itemBySlug = s => ITEMS.findIndex(it => it.slug === s);
const STEP = Math.PI * 2 / 9;          // 40° between items
const VIS = Math.PI * .72;             // draw only near the front
const stage = $('#stage'), wL = $('#wL'), wR = $('#wR');
const pad = n => String(n).padStart(2, '0');

let cards = [], plates = [], layersCache = [];
let V = 0, B = 0, Bprev = 0, vel = 0, ent = 0;     // target, shown, velocity (items / frame)
let W = 0, H = 0, lay = {};
let on = false, raf = 0, last = 0;
let lastInput = 0, inputKind = 'drag', settled = true, shown = -1, landedAt = 0, hunt = 0, press = 0, burst = 0;
let pointer = { x: -1, y: -1 };

/* ---------- build ---------- */
export async function build(onProgress) {
  await Promise.all(["900 100px Fraunces", "italic 400 40px Fraunces", "600 40px Fraunces", "700 20px 'Courier Prime'", "400 20px 'Courier Prime'"].map(f => document.fonts.load(f)));
  const [mats, labels] = await Promise.all([
    Promise.all(ITEMS.map(it => loadImg(matSrc(it)))),
    Promise.all(ITEMS.map(it => it.lineup ? null : loadImg(labelSrc(it))))]);
  for (const it of ITEMS) {
    const L = posterLayers(it, 1280, 720, labels[it.i]); layersCache[it.i] = L;
    const flat = labels[it.i] || flatten(L, 1280, 720);   // a beer's card is its finished label
    const c = document.createElement('div'); c.className = 'card';
    const small = document.createElement('canvas'); small.width = 800; small.height = 450;
    small.getContext('2d').drawImage(flat, 0, 0, 800, 450);
    c.append(small); c.dataset.i = it.i; wL.append(c); cards.push(c);
    const p = document.createElement('div'); p.className = 'plate'; p.append(plateArt(it, 360, mats[it.i])); p.dataset.i = it.i; wR.append(p); plates.push(p);
    onProgress?.((it.i + 1) / N);
    await new Promise(requestAnimationFrame);
  }
  resize(); addEventListener('resize', resize);
  bindInput();
}
function resize() {
  W = innerWidth; H = innerHeight;
  const mob = W / H < 1.2;
  if (!mob) {
    const cardA = Math.min(W * .35, H * .86);
    const R = Math.max(H * .62, cardA * .95);
    const cx = Math.max(cardA / 2 + 32, W * .225);
    const pA = Math.min(W * .135, H * .25);
    lay = { mob, R, cardA, cw: cardA / 1.6, pA, pw: pA / 1.6, xL: cx - R, yL: H / 2, xR: W * .7 + R, yR: H / 2, base: 0 };
  } else {
    // keep the label clear of the centre text: its bottom edge stays ~90px above the middle
    const cardA = Math.min(W * .86, H * .36 * 16 / 9, Math.max(260, (H / 2 - 186) * 16 / 9));
    const R = Math.max(W * .9, cardA * 1.05);
    const cy = Math.max(cardA * 9 / 32 + 96, H * .22);
    const pA = Math.min(W * .36, H * .19);
    lay = { mob, R, cardA, cw: cardA / 1.6, pA, pw: pA / 1.6, xL: W / 2, yL: cy - R, xR: W / 2, yR: H * .8 + R, base: Math.PI / 2 };
  }
  cards.forEach(c => { c.style.width = lay.cw + 'px'; c.style.height = lay.cw * 9 / 16 + 'px'; c.style.marginLeft = -lay.cw / 2 + 'px'; c.style.marginTop = -lay.cw * 9 / 32 + 'px'; });
  plates.forEach(p => { p.style.width = p.style.height = lay.pw + 'px'; p.style.margin = -lay.pw / 2 + 'px 0 0 ' + -lay.pw / 2 + 'px'; });
  wL.style.transform = `translate(${lay.xL}px,${lay.yL}px) rotateX(-5deg) rotateY(${lay.mob ? 0 : 14}deg)`;
  wR.style.transform = `translate(${lay.xR}px,${lay.yR}px) rotateX(-5deg) rotateY(${lay.mob ? 0 : -14}deg)`;
}

/* ---------- input ---------- */
const PXW = .0011 / STEP, PXD = .0034 / STEP;
let drag = null, lastWheel = 0;
function bindInput() {
  stage.addEventListener('wheel', e => {
    if (!on) return; e.preventDefault();
    const now = performance.now(), gap = now - lastWheel; lastWheel = now;
    const d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (gap > 40 && Math.abs(d) >= 60 && e.deltaMode === 0 && Number.isInteger(d)) {      // a mouse notch: exactly one item
      V = clamp(Math.round(V) + Math.sign(d), 0, N - 1);
    } else {
      let dv = d * (e.deltaMode === 1 ? 16 : 1) * PXW;
      if (gap > 40) dv = clamp(dv, -.05, .05);
      V = clamp(V + dv, -.3, N - 1 + .3);
    }
    lastInput = now; inputKind = 'wheel'; settled = false;
  }, { passive: false });
  stage.addEventListener('pointerdown', e => {
    if (!on || e.button !== 0) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), v: 0, moved: false, touch: e.pointerType === 'touch', V0: V };
    stage.setPointerCapture(e.pointerId); stage.classList.add('drag');
  });
  stage.addEventListener('pointermove', e => {
    pointer.x = e.clientX; pointer.y = e.clientY;
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y, now = performance.now();
    if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 8) drag.moved = true;
    const along = lay.mob ? (dx + dy * .2) : (dy - dx);  // drag up or left turns the press forward
    const dv = drag.touch ? -along / 90 : -along * PXD;
    V = clamp(V + dv, -.4, N - 1 + .4);
    V += -Math.sin(V * Math.PI * 2) * .05 * .2; // a soft detent at each item
    drag.v = lerp(drag.v, dv / Math.max(1, now - drag.t) * 16.7, .5);
    drag.x = e.clientX; drag.y = e.clientY; drag.t = now; lastInput = now; inputKind = 'drag'; settled = false;
  });
  const end = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null; stage.classList.remove('drag');
    if (!d.moved) { click(e); return; }
    if (d.touch && Math.abs(d.v) > .02) V = clamp(Math.round(d.V0) + Math.sign(d.v), 0, N - 1);
    else V = clamp(V + d.v * 90 * .02 * 6, -.3, N - 1 + .3);
    lastInput = performance.now();
  };
  stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
  stage.addEventListener('pointerleave', () => { pointer.x = -1; });
  stage.addEventListener('keydown', e => {
    if (!on) return;
    if (['ArrowRight', 'ArrowDown'].includes(e.key)) { e.preventDefault(); stepBy(1); }
    else if (['ArrowLeft', 'ArrowUp'].includes(e.key)) { e.preventDefault(); stepBy(-1); }
    else if (e.key === 'Enter') openActive();
  });
  addEventListener('keydown', e => {
    if (!on || e.target.closest('input,textarea,#stage,a,button')) return;
    if (['ArrowRight', 'ArrowDown'].includes(e.key)) { e.preventDefault(); stepBy(1); }
    else if (['ArrowLeft', 'ArrowUp'].includes(e.key)) { e.preventDefault(); stepBy(-1); }
  });
}
function stepBy(d) { V = clamp(Math.round(V) + d, 0, N - 1); lastInput = performance.now(); inputKind = 'key'; settled = false; }
function click(e) {
  const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('.card,.plate');
  if (!el) return;
  const i = +el.dataset.i;
  if (i === Math.round(B) && Math.abs(V - B) < .3) openActive();
  else { V = i; lastInput = performance.now(); settled = false; }
}
function openActive() { burst = 1; const i = clamp(Math.round(V), 0, N - 1); setTimeout(() => { location.hash = `#/label/${ITEMS[i].slug}`; }, RM ? 0 : 160); }

/* ---------- centre labels: drum roll, then a slot-reel scramble ---------- */
let curTitle = '';
const lines = [$('#cE'), $('#cT'), $('#cC'), $('#cA').parentElement];
function labelHTML(it) {
  if (it.lineup) return [`N°${pad(1)} / ${pad(N)}`, 'The full range', `<span class="chip">${BEERS.length} beers</span><span class="chip">5 inks</span><span class="chip">${BREW.place}</span>`];
  return [`N°${pad(it.i + 1)} / ${pad(N)}`, it.name, `<span class="chip"><i style="background:${INK[it.ink]}"></i>${it.style}</span><span class="chip">${it.abv.toFixed(1)}%</span><span class="chip">${it.ibu} IBU</span>`];
}
function setLabels(i, dir) {
  const it = ITEMS[i], [e, t, c] = labelHTML(it);
  const a = $('#cA'); a.href = `#/label/${it.slug}`; a.textContent = it.lineup ? 'Print the tap list' : 'Print the label';
  $('#cN').textContent = `${it.lineup ? 'Tap list' : INKNAME[it.ink] + ' ink'} · ${pad(i + 1)}/${pad(N)}`;
  fitTitle(t); curTitle = t; clearTimeout($('#cT')._t);
  [[0, e], [1, t], [2, c]].forEach(([k, html], j) => roll(lines[k], html, dir, [.16, .12, .095][j]));
  roll(lines[3], null, dir, .075);
}
/* the title shrinks to fit (down to 72%), then wraps to two lines */
const probe = document.createElement('span');
function fitTitle(text) {
  const box = $('#cT').parentElement; box.style.fontSize = ''; box.style.height = '';
  const base = parseFloat(getComputedStyle(box).fontSize), maxW = box.clientWidth;
  probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font:inherit;letter-spacing:inherit';
  probe.textContent = text; box.append(probe);
  const w = probe.offsetWidth; probe.remove();
  const k = Math.min(1, maxW / w);
  if (k >= .72) box.style.fontSize = base * k + 'px';
  else { box.style.fontSize = base * .82 + 'px'; box.style.height = '2.3em'; }
}
function roll(el, html, dir, lag) {
  if (RM) { if (html !== null) el.innerHTML = html; return; }
  const box = el.parentElement, h = box.offsetHeight || 20;
  const dur = .42 + (.16 - lag) * 3;
  const old = el.cloneNode(true); old.removeAttribute('id'); old.style.position = 'absolute'; old.style.left = 0; old.style.right = 0; old.style.top = 0;
  if (old.querySelector('a')) old.querySelector('a').removeAttribute('id');
  box.append(old);
  if (html !== null) el.innerHTML = html;
  const o = { duration: dur * 1000, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both', delay: (.16 - lag) * 400 };
  old.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${-dir * h}px)` }], o).onfinish = () => old.remove();
  el.animate([{ transform: `translateY(${dir * h}px)` }, { transform: 'translateY(0)' }], o);
}
function reel(el) {
  if (RM || !el) return;
  const text = curTitle; el.setAttribute('aria-label', text); clearTimeout(el._t);
  const GL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#*&';
  el.innerHTML = [...text].map((ch, k) => {
    if (ch === ' ') return ' ';
    const turns = 2 + Math.floor(Math.random() * 3);
    const glyphs = Array.from({ length: turns }, () => GL[(Math.random() * GL.length) | 0]).concat(ch);
    const delay = .2 + Math.random() * .04 * text.length * .5;
    return `<span class="reel" aria-hidden="true"><span class="w">${ch}</span><span class="col" style="transition:transform 1.6s cubic-bezier(.16,1,.3,1) ${delay}s" data-n="${turns}">${glyphs.map(g => `<span>${g}</span>`).join('')}</span></span>`;
  }).join('');
  requestAnimationFrame(() => requestAnimationFrame(() => el.querySelectorAll('.reel>.col').forEach(s => { s.style.transform = `translateY(-${s.dataset.n * 1.1}em)`; })));
  el._t = setTimeout(() => { if (curTitle === text) el.textContent = text; }, 2600);
}

/* ---------- frame ---------- */
const pnT = $('#pnT'), pnD = $('#pnD'), pnS = $('#pnS');
let boil = 0, boilAt = 0;
function frame(now) {
  raf = requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
  const nf = dt * 60;
  // snap once input goes quiet
  const idle = now - lastInput;
  if (!drag && !settled && idle > (inputKind === 'wheel' ? 160 : 60)) {
    V = clamp(Math.round(V + vel / .24 * .6), Math.max(0, Math.round(B) - 6), Math.min(N - 1, Math.round(B) + 6));
    settled = true;
  }
  const step = clamp((V - B) * (1 - Math.pow(.92, nf * 1.6)), -.13 * nf, .13 * nf);
  B += step; vel = lerp(vel, (B - Bprev) / nf, .3); Bprev = B;
  const ai = clamp(Math.round(B), 0, N - 1);
  if (ai !== shown) { const dir = shown < 0 ? 1 : Math.sign(ai - shown); shown = ai; setLabels(ai, dir); if (navigator.vibrate && drag?.touch) navigator.vibrate(5); landedAt = 0; }
  if (settled && Math.abs(V - B) < .004 && !landedAt) { landedAt = now; hunt = 1; press = 1; reel($('#cT')); }
  if (landedAt && now - landedAt > 6000) { landedAt = now; reel($('#cT')); }
  hunt *= Math.exp(-5 * dt); press *= Math.exp(-9 * dt); burst *= Math.pow(.88, nf);
  const t = (now - landedAt) / 1000, wob = landedAt ? .18 * Math.PI / 180 * hunt * Math.sin(11 * t) * 6 : 0;

  // pencil: while the press turns, the cards go graphite, their edges wobble like a hand-drawn line,
  // and hatching comes up over them. The wobble is redrawn a few times a second, like a sketch.
  const vr = vel * STEP;
  const a = clamp(Math.abs(Math.tanh(vr * 16)) * 1.8 + burst * .9, 0, 1);
  if (a > .03 && !RM) {
    stage.style.filter = 'url(#pencil)';
    pnD.setAttribute('scale', (a * 7).toFixed(2));
    pnS.setAttribute('values', (1 - a * .78).toFixed(3));
    if (now - boilAt > 90) { boilAt = now; pnT.setAttribute('seed', 1 + (++boil % 7)); }
    stage.style.setProperty('--hatch', a.toFixed(3));
  } else if (stage.style.filter) { stage.style.filter = ''; stage.style.setProperty('--hatch', 0); }

  const px = pointer.x < 0 ? 0 : (pointer.x / W - .5), py = pointer.y < 0 ? 0 : (pointer.y / H - .5);
  for (let k = 0; k < N; k++) {
    const a = (k - B) * STEP + ent;
    const c = cards[k], p = plates[k];
    if (Math.abs(a) > VIS) { c.style.visibility = p.style.visibility = 'hidden'; continue; }
    c.style.visibility = p.style.visibility = '';
    const f = smooth(1 - Math.abs(a) / STEP);
    const ang = a + lay.base;
    // poster card: on the left wheel, its long side along the spoke
    let sc = lerp(.9, 1.6, f) * (1 - press * .03 * f);
    const tx = Math.cos(ang) * lay.R, ty = Math.sin(ang) * lay.R;
    const tiltX = -py * .15 * .55 * f, tiltY = px * .15 * .55 * f;
    c.style.transform = `translate3d(${tx}px,${ty}px,${f * 40}px) rotate(${a + wob * f}rad) rotateX(${tiltX}rad) rotateY(${tiltY}rad) scale(${sc})`;
    c.style.filter = f > .98 ? '' : `brightness(${1 - .22 * (1 - f)}) blur(${(1 - f) * 2.2}px)`;
    c.style.zIndex = Math.round(f * 100);
    c.style.setProperty('--sheen', (1 - f * .5 + px * .6).toFixed(3));
    // printing plate on the right wheel, turning the other way (1:1, like meshed gears)
    const b = Math.PI - a + (lay.mob ? -Math.PI / 2 * 2 + Math.PI / 2 : 0);
    const bang = lay.mob ? -Math.PI / 2 - a : Math.PI - a;
    const px2 = Math.cos(bang) * lay.R, py2 = Math.sin(bang) * lay.R;
    const rock = clamp(vel * 40, -.5, .5) * (1 - f * .5);
    const psc = lerp(.9, 1.6, f) * (1 - press * .05 * f);
    p.style.transform = `translate3d(${px2}px,${py2}px,${f * 30}px) rotate(${-a + rock + wob * f}rad) scale(${psc})`;
    p.style.filter = f > .98 ? '' : `brightness(${1 - .22 * (1 - f)})`;
    p.style.zIndex = Math.round(f * 100);
  }
}
export function enter(i) {
  on = true;
  if (typeof i === 'number' && i >= 0) { V = B = Bprev = i; shown = -1; }
  last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  setTimeout(() => stage.focus({ preventScroll: true }), 50);
}
export function leave() { on = false; cancelAnimationFrame(raf); stage.style.filter = ''; }
/* the first appearance: the rollers swing round into place */
export function entrance() {
  if (RM) return;
  const t0 = performance.now(), a0 = -1.62, a1 = STEP * .42;
  const tick = now => {
    const t = (now - t0) / 1000;
    if (t < 1.25) { const e = 1 - Math.pow(1 - t / 1.25, 3); ent = lerp(a0, a1, e); requestAnimationFrame(tick); }
    else if (t < 2.35) { const e = 1 - Math.pow(2, -10 * (t - 1.25) / 1.1); ent = lerp(a1, 0, e); requestAnimationFrame(tick); }
    else ent = 0;
  };
  ent = a0; requestAnimationFrame(tick);
  document.querySelectorAll('.centre .line').forEach((l, k) => l.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 900, delay: 450 + k * 70, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' }));
}

/* ---------- print view ---------- */
const view = $('#v-print');
let printAnims = [];
export function renderPrint(i) {
  const it = ITEMS[i], L = layersCache[i], nx = ITEMS[(i + 1) % N];
  const rows = it.lineup
    ? [['Beers', `${BEERS.length} on the board`], ['Inks', Object.keys(STYLES).map(k => INKNAME[k]).join(', ')], ['Tap room', `${BREW.place}, ${BREW.taproom}`], ['Tours', 'Saturdays at 11:00']]
    : [['Style', it.style], ['Strength', `${it.abv.toFixed(1)}% ABV`], ['Bitterness', `${it.ibu} IBU`], ['Hops', it.hops], ['Malt', it.malt], ['Ink', `${INKNAME[it.ink]}: ${STYLES[it.ink].label.toLowerCase()}`]];
  view.innerHTML = `
  <div class="print">
    <div class="press" id="pPress">
      <div class="rollers" aria-hidden="true"><div class="roller top"></div><div class="roller bot"></div></div>
      <div class="feed"><div class="sheet" id="pSheet" role="img" aria-label="Label: ${it.lineup ? 'Low Weir tap list, the full range' : it.name + ', ' + it.style + ', ' + it.abv.toFixed(1) + '% ABV'}"></div></div>
      <div class="inks" id="pInks">${L.map(l => `<span><i style="background:${INK[l.ink]}"></i>${INKNAME[l.ink]}</span>`).join('')}</div>
    </div>
    <div class="p-info">
      ${it.lineup ? `<figure class="illo" aria-hidden="true"><img src="${illoSrc(it)}" alt="" draggable="false"></figure>` : ''}
      <span class="eyebrow mono">N°${pad(i + 1)} / ${pad(N)} · ${L.length} ink passes</span>
      <h1>${it.lineup ? 'The full range' : it.name}</h1>
      <p>${it.lineup ? 'Every beer we pour, on one sheet. Printed in malt red and press black on kraft board.' : it.blurb}</p>
      <dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
      <div class="btns">
        <button class="btn solid" id="pAgain">Run it again</button>
        <button class="btn" id="pSave">Save label</button>
        <a class="btn" href="#/" data-back="${i}">Back to the press</a>
        <a class="btn" href="#/label/${nx.slug}">Next: ${nx.lineup ? 'The full range' : nx.name}</a>
      </div>
      <p class="note mono">Low Weir is a fictional brewery. Every label is printed in your browser.</p>
    </div>
  </div>`;
  const sheet = $('#pSheet');
  const board = paperTexture(1280, 720); board.className = 'board'; sheet.append(board);
  L.forEach(l => { const c = document.createElement('canvas'); c.width = 1280; c.height = 720; c.getContext('2d').drawImage(l.c, 0, 0); c.dataset.off = l.off.join(','); sheet.append(c); });
  $('#pAgain').addEventListener('click', () => runPrint());
  $('#pSave').addEventListener('click', () => {
    const a = document.createElement('a'); a.download = `low-weir-${it.slug}.png`;
    a.href = flatten(L, 1280, 720).toDataURL('image/png'); a.click();
  });
  view.scrollTop = 0;
}
// where each ink finally lands: its own small misregistration, in % of the sheet
const rest = c => { const [x, y] = (c.dataset.off || '0,0').split(',').map(Number); return `translate(${x / 12.8}%,${y / 7.2}%)`; };
export function runPrint() {
  printAnims.forEach(a => a.cancel()); printAnims = [];
  const sheet = $('#pSheet'); if (!sheet) return;
  const pressEl = $('#pPress'), inks = [...document.querySelectorAll('#pInks span')];
  const cs = [...sheet.querySelectorAll('canvas:not(.board)')];
  if (RM) { sheet.style.transform = 'none'; cs.forEach(c => c.style.transform = rest(c)); inks.forEach(s => s.classList.add('on')); return; }
  pressEl.classList.add('run'); inks.forEach(s => s.classList.remove('on'));
  const feed = 1700;
  printAnims.push(sheet.animate([{ transform: 'translateY(-101%)' }, { transform: 'translateY(0)' }], { duration: feed, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'both' }));
  cs.forEach((c, k) => {
    const ox = (Math.random() - .5) * 18, oy = (Math.random() - .5) * 10, delay = 250 + k * 380;
    printAnims.push(c.animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)' }], { duration: feed - 200, delay, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'both' }));
    printAnims.push(c.animate([{ transform: `translate(${ox}px,${oy}px)` }, { transform: `translate(${ox}px,${oy}px)`, offset: .55 }, { transform: rest(c) }], { duration: feed + 900, delay, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' }));
    setTimeout(() => inks[k]?.classList.add('on'), delay);
  });
  setTimeout(() => pressEl.classList.remove('run'), feed + 380 * cs.length);
}
export { ITEMS };
