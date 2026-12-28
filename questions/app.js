import { PROJECTS, SHAPES } from './data.js';
import { play, settle, pictures } from './intro.js';
import { begin } from './about.js';

const $ = (s, r = document) => r.querySelector(s);
const N = PROJECTS.length;
const mod = (a, n) => ((a % n) + n) % n;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const small = matchMedia('(max-width: 820px)');
const shape = (k) => `<svg class="shape" viewBox="0 0 24 24" aria-hidden="true">${SHAPES[k]}</svg>`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const gate = $('#gate'), stage = $('#stage'), kase = $('#case'), about = $('#about');
const INK = '#17161a';
const tint = (p) => p.mist.map((c, i) => `--m${i + 1}:${c}`).join(';');

/* A cover is one picture, a film, or a wall of columns that scroll up and down in turn.
   Every copy of a wall reads the same clock, so the block, the picture in
   flight and the project page stay in step. */
const SPEED = 36;
const covers = (p) => (p.cover.film ? [calm.matches ? p.cover.src : p.cover.first] : p.cover.wall ? p.cover.wall.cols.map((c) => c.src) : [p.cover.src]);
function cover(p, label) {
  const w = p.cover.wall;
  if (p.cover.film) return `<canvas class="film" data-film="${p.id}" width="1920" height="1080" style="background-image:url(${covers(p)[0]})" ${label ? `role="img" aria-label="${p.cover.alt}"` : 'aria-hidden="true"'}></canvas>`;
  if (!w) return `<img src="${p.cover.src}" alt="${label ? p.cover.alt : ''}" draggable="false">`;
  const now = performance.now();
  return `<span class="wall"${label ? ` role="img" aria-label="${p.cover.alt}"` : ''} style="background:${w.ground}"><span class="wall-in">${w.cols.map((c, i) => `<span class="wall-col" style="animation:${i % 2 ? 'wall-down' : 'wall-up'} ${(c.h / SPEED).toFixed(2)}s linear -${(now / 1000).toFixed(3)}s infinite">${`<img src="${c.src}" width="314" height="${c.h}" alt="" draggable="false">`.repeat(2)}</span>`).join('')}</span></span>${label ? '' : `<span class="tab"><b>${w.title}</b>${p.name}</span><span class="go"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.500 12.500l9-9M5 3.500h7.500V11"/></svg></span>`}`;
}
const ready = (el) => Promise.all([...el.querySelectorAll('img')].map((i) => i.decode().catch(() => {})));

/* A film plays once, in one hidden player, and is drawn into every copy of its
   cover, so the block, the picture in flight and the project page never drift.
   It starts over each time its side turns into view, and rests when unseen. */
const films = new Map();
function paint() {
  document.querySelectorAll('canvas.film').forEach((c) => {
    const f = films.get(c.dataset.film);
    if (f && f.v.readyState > 1 && (f.begun || f.v.currentTime > 0)) c.getContext('2d').drawImage(f.v, 0, 0, 1920, 1080);
  });
}
function loadFilms() {
  PROJECTS.forEach((p, i) => {
    if (!p.cover.film || films.has(p.id)) return;
    const v = document.createElement('video');
    v.muted = v.loop = v.playsInline = true;
    v.preload = 'auto';
    const f = { v, src: p.cover.film, i, want: !calm.matches, on: false, begun: false };
    films.set(p.id, f);
    const next = () => (v.requestVideoFrameCallback ? v.requestVideoFrameCallback(draw) : requestAnimationFrame(draw));
    const draw = () => { paint(); if (v.requestVideoFrameCallback || !v.paused) next(); };
    if (v.requestVideoFrameCallback) next(); else v.addEventListener('playing', next);
    v.addEventListener('seeked', paint);
  });
}
function runFilms() {
  const up = !stage.classList.contains('down');
  films.forEach((f) => {
    // Fetch a film once its side is next in line, not all of them at once.
    if (f.src && (view === 'gate' ? up && Math.abs(near(f.i)) < .5 : Math.abs(near(f.i)) <= 1)) { f.v.src = f.src; f.src = ''; }
    const here = view === 'stage' || (view === 'gate' && up) ? Math.abs(near(f.i)) < 1 : view === 'case' && current() === f.i;
    const seen = here && (view !== 'case' || (!PROJECTS[f.i].recording && kase.scrollTop < ($('.hero')?.offsetHeight ?? 1)));
    if (here && !f.on && f.want && f.v.currentTime) f.v.currentTime = 0;
    f.on = here;
    if (seen && f.want) { if (f.v.paused) { f.begun = true; f.v.play().catch(() => {}); } } else if (!f.v.paused) f.v.pause();
  });
}

/* ---------------------------------------------------------------- turning block
   One number, `pos`, drives everything: the block, titles, ruler, colour,
   portrait coin and pulse line. Whole numbers are projects. */
const reel = $('.reel'), cube = $('.cube'), rotor = $('.rotor'), ruler = $('.ruler'), coin = $('.coin');
reel.innerHTML = PROJECTS.map((p) => `<button type="button" data-set="${p.id}"><b>${p.name}</b><span>${p.line}</span></button>`).join('');
ruler.innerHTML = PROJECTS.map((p, i) => `<div>${shape(p.shape)}<span>${i + 1}</span></div>`).join('');
rotor.innerHTML = '<span class="face"></span>'.repeat(4);
const titles = [...reel.children], marks = [...ruler.children], faces = [...rotor.children];
$('.mists').innerHTML = PROJECTS.map((p) => `<div class="mist" style="${tint(p)}"><i></i><i></i><i></i></div>`).join('');
const mists = [...$('.mists').children];
const near = (i) => mod(i - pos + N / 2, N) - N / 2;
let view = 'gate', pos = 0, vel = 0, target = 0, last = 0, raf = 0, ch = 0, landed = 0, dragging = null;

let clockEnd = 0;
function measure() {
  clockEnd = $('.hint').offsetLeft + Math.max($('.hint').offsetWidth, $('.clock').offsetWidth) + 12;
  ch = cube.offsetHeight;
  faces.forEach((f, k) => { f.style.transform = `rotateX(${-k * 90}deg) translateZ(${ch / 2}px)`; });
  rest();
  render();
}
function render() {
  rotor.style.transform = `translateZ(${-ch / 2}px) rotateX(${pos * 90}deg)`;
  faces.forEach((f, k) => {
    const n = k + 4 * Math.round((pos - k) / 4), p = PROJECTS[mod(n, N)];
    if (f.dataset.id !== p.id) { f.dataset.id = p.id; f.innerHTML = cover(p); paint(); }
    f.style.setProperty('--shade', (Math.min(1, Math.abs(n - pos)) * .55).toFixed(3));
  });
  const m = small.matches, gap = m ? 104 : 200;
  titles.forEach((t, i) => {
    const d = near(i), a = Math.abs(d), s = Math.sign(d);
    const y = s * (Math.min(a, 1) * (m ? 96 : d < 0 ? 96 : 176) + Math.max(a - 1, 0) * 58);
    t.style.transform = `translateY(${y - 32}px) scale(${1 - .6 * Math.min(a, 1)})`;
    t.style.opacity = m ? clamp(1 - a * 2.4, 0, 1) : clamp(1 - .28 * Math.min(a, 1) - Math.max(0, a - 1) * .14 - Math.max(0, a - 2) * 1.2, 0, 1);
    t.style.visibility = +t.style.opacity < .02 ? 'hidden' : '';
    t.lastChild.style.opacity = clamp(1 - a * 2.6, 0, 1);
    mists[i].style.opacity = clamp(1 - a, 0, 1);
    mists[i].style.visibility = a < 1 ? '' : 'hidden';
    marks[i].style.transform = `translateX(${d * gap}px)`;
    // Marks fade out before they reach the clock in the corner.
    marks[i].style.opacity = Math.min(clamp(3.1 - a * 1.1, 0, 1), small.matches ? 1 : clamp((ruler.offsetLeft + d * gap - clockEnd) / 30, 0, 1));
    marks[i].style.setProperty('--t', (.3 + .7 * clamp(1 - a, 0, 1)).toFixed(3));
  });
  coin.style.transform = `rotateY(${pos * 360}deg)`;
  runFilms();
}
function current() { return mod(Math.round(target), N); }
function name() {
  const p = PROJECTS[current()];
  cube.setAttribute('aria-label', view === 'gate' ? `See the projects, starting with ${p.name}` : `Open ${p.name}. ${p.question}`);
  titles.forEach((t, i) => t.setAttribute('aria-current', i === current()));
}
function frame(now) {
  const dt = Math.min(.032, (now - last) / 1000 || .016);
  last = now;
  if (!dragging) {
    for (let i = 0; i < 2; i++) { vel += (92 * (target - pos) - 14 * vel) * dt / 2; pos += vel * dt / 2; }
    if (Math.abs(target - pos) < .0006 && Math.abs(vel) < .004) { pos = target; vel = 0; }
  }
  const at = Math.round(pos);
  if (at !== landed && Math.abs(pos - at) < .3) { landed = at; beat(); }
  render();
  const quiet = ecg(dt);
  raf = pos !== target || dragging || !quiet ? requestAnimationFrame(frame) : 0;
}
function run() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
function turn(to) {
  target = to;
  name();
  if (calm.matches) { pos = to; vel = 0; landed = to; render(); return; }
  run();
}
const nearest = (i) => { const t = Math.round(target); return t + mod(i - t + N / 2, N) - N / 2; };

/* pulse line: flat while still, one beat each time a project lands */
const cv = $('.ecg'), cx = cv.getContext('2d'), trace = new Float32Array(148);
const BEAT = [0, .08, .16, .08, 0, 0, -.12, .5, 1, .3, -.42, -.12, 0, 0, .06, .16, .24, .2, .08, 0];
let queue = [], acc = 0, idle = 0;
function beat() { queue = [...BEAT]; idle = 0; thump(); run(); }
function ecg(dt) {
  acc += dt * 110;
  while (acc >= 1) { acc--; trace.copyWithin(0, 1); trace[147] = queue.length ? queue.shift() : 0; idle++; }
  cx.clearRect(0, 0, 296, 72);
  cx.strokeStyle = INK; cx.lineWidth = 3; cx.lineJoin = 'round';
  cx.beginPath();
  trace.forEach((v, i) => cx.lineTo(i * 2 + 1, 44 - v * 36));
  cx.stroke();
  return idle > 172;
}
let audio = null, sound = false;
$('.snd').addEventListener('click', (e) => {
  sound = !sound;
  e.currentTarget.textContent = sound ? 'Sound on' : 'Sound off';
  e.currentTarget.setAttribute('aria-pressed', sound);
  if (sound) { audio ??= new AudioContext(); audio.resume(); beat(); }
});
function thump() {
  if (!sound || !audio) return;
  [0, .17].forEach((d, i) => {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + d;
    o.frequency.setValueAtTime(i ? 78 : 96, t);
    o.frequency.exponentialRampToValueAtTime(40, t + .13);
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(i ? .28 : .42, t + .012);
    g.gain.exponentialRampToValueAtTime(.0001, t + .2);
    o.connect(g).connect(audio.destination);
    o.start(t); o.stop(t + .22);
  });
}

/* one wheel gesture moves one project; the tail of a trackpad swipe is ignored */
let wAt = 0, wStep = 0, wPrev = 0, wSum = 0, wTop = 0, tail = false;
function step(s) {
  const to = Math.round(target) + s;
  // Up from the first project leads back to the sentence.
  if (s < 0 && mod(to, N) === N - 1) go(''); else turn(to);
}
addEventListener('wheel', (e) => {
  if (view === 'case' || view === 'about' || e.ctrlKey) return;
  e.preventDefault();
  const now = performance.now(), d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX, a = Math.abs(d);
  const fresh = now - wAt > 90 || (now - wStep > 450 && a > wPrev + 8) || (now - wStep > 950 && a > wTop * .6);
  // The swipe that moved between the sentence and the block turns nothing else.
  if (now - wAt > 90 || a > wPrev + 8) tail = false;
  if (now - wAt > 200) wSum = 0;
  wTop = now - wAt > 90 ? a : Math.max(wTop, a);
  wAt = now; wPrev = a;
  if (busy || tail || (view === 'gate' && stage.classList.contains('down')) || (!fresh && wStep)) return;
  wSum += d;
  if (Math.abs(wSum) < 24) return;
  const s = Math.sign(wSum);
  wSum = 0;
  wStep = now;
  if (view === 'stage') step(s); else if (s > 0) dock();
}, { passive: false });

let moved = false;
stage.addEventListener('pointerdown', (e) => {
  moved = false;
  if (busy || view !== 'stage' || e.button !== 0 || e.target.closest('.bar')) return;
  dragging = { y: e.clientY, from: pos, t: performance.now(), v: 0, py: e.clientY, live: false };
});
addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const g = dragging, dy = e.clientY - g.y, now = performance.now();
  if (!g.live && Math.abs(dy) < 6) return;
  g.live = moved = true;
  g.v = .6 * g.v + .4 * (g.py - e.clientY) / Math.max(1, now - g.t);
  g.py = e.clientY; g.t = now;
  pos = g.from - dy / (ch * .95);
  vel = 0;
  run();
});
const drop = () => {
  if (!dragging) return;
  const g = dragging;
  dragging = null;
  if (!g.live) return;
  const to = clamp(Math.round(pos + g.v * .45), Math.round(g.from) - 2, Math.round(g.from) + 2);
  if (to < g.from && mod(Math.round(g.from), N) === 0) { turn(Math.round(g.from)); go(''); } else turn(to);
};
addEventListener('pointerup', drop);
addEventListener('pointercancel', drop);
cube.addEventListener('click', () => { if (busy) return; if (view === 'gate') dock(); else if (!moved) openCase(current()); });
titles.forEach((t, i) => t.addEventListener('click', () => {
  if (moved || busy) return;
  if (i === current()) openCase(i); else turn(nearest(i));
}));
$('.me').addEventListener('click', () => { if (!busy) go('about'); });
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || busy) return;
  if (view === 'gate') {
    if (['ArrowDown', 'PageDown'].includes(e.key) && !stage.classList.contains('down')) { e.preventDefault(); dock(); }
  } else if (view === 'stage') {
    const s = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }[e.key];
    if (s) { e.preventDefault(); step(s); } else if (e.key === 'Escape') go('');
  } else if (view === 'case' && e.key === 'Escape') go('work');
  else if (view === 'about' && e.key === 'Escape') leaveAbout();
});
const clock = $('.clock'), fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit', second: '2-digit' });
const tick = () => { clock.textContent = `New York, ${fmt.format(new Date())}`; };
tick();
setInterval(tick, 1000);

/* ---------------------------------------------------------------- first screen
   The opening is in intro.js. When it ends the block tumbles up and rests under
   the sentence; one scroll moves that same block to its place among the
   projects, and scrolling up from the first project brings it back. */
let opened = false;
function enterGate() {
  opened = true;
  load();
  stage.classList.add('down');
  stage.inert = true;
  play(rise);
}
function rise() {
  if (view !== 'gate') return;
  stage.classList.remove('down');
  stage.inert = false;
  measure();
  if (calm.matches) return;
  const to = Math.round(target);
  pos = landed = to - 1; vel = 0;
  cube.animate([{ translate: `-50% calc(-50% + ${innerHeight * .6}px)` }, { translate: '-50% -50%' }], { duration: 900, easing: 'cubic-bezier(.2,.8,.2,1)' });
  turn(to);
}
$('.hello').addEventListener('click', () => { if (!busy) enterGate(); });
$('.face-me').addEventListener('click', () => { if (busy) return; settle(); go('about'); });
$('.coins').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || busy) return;
  settle();
  dock(+b.dataset.i);
});
// Where the block rests under the sentence, measured from its place on the stage.
function rest() {
  const s = $('.saying'), h = gate.clientHeight, top = h / 2 + s.offsetHeight / 2 + clamp(h * .05, 26, 52);
  cube.style.setProperty('--px', `${innerWidth / 2 - cube.offsetLeft}px`);
  cube.style.setProperty('--py', `${top + cube.offsetHeight / 2 - cube.offsetTop}px`);
}
const GLIDE = { duration: 900, easing: 'cubic-bezier(.7,0,.2,1)' };
const leave = [{ opacity: 1, transform: 'none' }, { opacity: 0, offset: .5 }, { opacity: 0, transform: 'translateY(-22vh)' }];
async function glide(to) {
  const low = getComputedStyle(cube).transform, up = to === 'stage';
  document.body.classList.add('moving');
  show(to);
  if (!calm.matches) {
    const here = getComputedStyle(cube).transform;
    ['.scene', '.first', '.mast'].forEach((q) => $(q).animate(leave, { ...GLIDE, fill: 'both', direction: up ? 'normal' : 'reverse' }).finished.then((x) => x.cancel()));
    await cube.animate([{ transform: low }, { transform: here }], GLIDE).finished;
  }
  document.body.classList.remove('moving');
}
async function dock(i = current()) {
  if (busy) return;
  busy = true;
  setHash('work');
  tail = true;
  stage.classList.remove('down');
  measure();
  turn(nearest(i));
  await glide('stage');
  busy = false;
}
async function undock() {
  if (busy) return;
  busy = true;
  tail = true;
  turn(Math.round(target));
  await glide('gate');
  busy = false;
}
// A finger or mouse pulled up on the first screen does what a scroll does.
let pull = null;
gate.addEventListener('pointerdown', (e) => { pull = e.clientY; });
cube.addEventListener('pointerdown', (e) => { if (view === 'gate') pull = e.clientY; });
addEventListener('pointerup', (e) => {
  if (view === 'gate' && !stage.classList.contains('down') && pull !== null && pull - e.clientY > 36) dock();
  pull = null;
});
addEventListener('pointercancel', () => { pull = null; });

/* ---------------------------------------------------------------- moving between screens */
let busy = false;
function show(v) {
  view = v;
  document.body.dataset.view = v;
  gate.inert = v !== 'gate'; stage.inert = v === 'case' || v === 'about' || (v === 'gate' && stage.classList.contains('down')); kase.inert = v !== 'case'; about.inert = v !== 'about';
  if (v !== 'case') kase.querySelectorAll('video').forEach((x) => x.pause());
  loadFilms();
  name();
  runFilms();
}
const setHash = (h) => { if (location.hash.slice(1) !== h) history.pushState(null, '', h ? '#' + h : location.pathname + location.search); };
function go(h) { setHash(h); route(); }

// Someone who lands straight on the projects sees a short count, then the block spins in.
async function enterStage(i) {
  busy = true;
  stage.classList.remove('down');
  stage.classList.add('loading');
  pos = target = landed = i;
  show('stage');
  measure();
  await load();
  stage.classList.remove('loading');
  if (!calm.matches) { pos = i - 2; vel = 0; }
  turn(i);
  busy = false;
}
let loaded = null;
async function load() {
  let done = 0;
  const first = !loaded, el = $('.load'), t0 = performance.now(), min = calm.matches || !first ? 0 : 700;
  loaded ??= Promise.all(PROJECTS.map((p) => Promise.all(covers(p).map((s) => { const i = new Image(); i.src = s; return i.decode().catch(() => {}); })).then(() => { done++; })));
  if (!first) return loaded;
  let on = true;
  const until = Promise.race([loaded, wait(6000)]).then(() => wait(Math.max(0, min - (performance.now() - t0)))).then(() => { on = false; });
  (function count() {
    if (!on) return;
    el.textContent = String(Math.floor(100 * Math.min(done / N, min ? (performance.now() - t0) / min : 1))).padStart(3, '0');
    requestAnimationFrame(count);
  })();
  await until;
  el.textContent = '100';
}

const fig = (m) => {
  const media = m.video
    ? `<video src="${m.video}" poster="${m.src}" width="${m.w}" height="${m.h}" controls muted loop playsinline preload="none"></video>`
    : `<img src="${m.src}" width="${m.w}" height="${m.h}" alt="${m.cap}" loading="lazy" decoding="async">`;
  return `<figure style="flex:${(m.w / m.h).toFixed(3)} 1 0">${media}<figcaption>${m.cap}</figcaption></figure>`;
};
const rows = (r) => (r.length ? `<div class="wrap rows">${r.map((x) => `<div class="row">${x.map(fig).join('')}</div>`).join('')}</div>` : '');
const icon = { play: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M5 3v10l8-5z"/></svg>', pause: '<svg viewBox="0 0 16 16" aria-hidden="true"><path stroke-width="2.500" d="M5.500 3.500v9M10.500 3.500v9"/></svg>' };
const featureBlock = (f) => `<section class="wrap feats" aria-labelledby="feats-title"><h2 id="feats-title">${f.title}</h2>
  <div class="feat-screen"><video muted playsinline preload="auto" class="on" poster="${f.poster}"></video><video muted playsinline preload="auto"></video><button type="button" class="feat-pp" aria-label="Pause the videos">${icon.pause}</button></div>
  <div class="feat-text">${f.items.map((x) => `<p>${x.text}</p>`).join('')}</div>
  <ol class="feat-list">${f.items.map((x, i) => `<li><button type="button"><span class="fn">${i + 1}</span><span class="ft">${x.name}</span></button></li>`).join('')}</ol></section>`;
const processBlock = (s) => `<section class="wrap proc"><h2>${s.title}</h2><ol>${s.steps.map(([a, b, l]) => `<li><h3>${a}</h3><div><p>${b}</p>${l ? `<p class="plinks">${l.map(([t, h]) => `<a href="${h}" target="_blank" rel="noopener">${t}</a>`).join(' ')}</p>` : ''}</div></li>`).join('')}</ol></section>`;
/* Portfolio slides: a text-free plate with live words in their printed places.
   Wide screens show a whole slide, narrower ones a panel at a time, and phones
   read each picture followed by its words. */
const place = (o) => `--x:${o.x};--y:${o.y};--w:${o.w};--s:${o.s}`;
const wordBlock = (o, dir) => {
  const pics = (o.pics || []).map(([n, w, h]) => `<img src="media/${dir}/${n}.webp" width="${w}" height="${h}" alt="" loading="lazy" decoding="async">`).join('');
  const [href, x, y, w, h, label] = o.link || [];
  const plain = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const at = o.tag !== 'map' && o.tag !== 'pic' && `style="${place(o)}${o.lh ? `;line-height:${o.lh}` : ''}"`;
  const text = o.tag === 'pic' ? ''
    // Printed boxes on wide screens; a list to read downwards on a phone.
    : o.tag === 'map' ? `<ol class="nodes">${o.nodes.map(([nx, ny, nw, nh, words, key]) => `<li${key ? ' class="key"' : ''} style="--x:${nx};--y:${ny};--w:${nw};--h:${nh}">${words}</li>`).join('')}</ol>`
    : o.tag === 'code' ? `<div class="tx code" tabindex="0" role="region" aria-label="${o.label}" ${at.replace(/"$/, `;--h:${o.h}"`)}>${o.text.map((c) => `<pre>${c.split('\n').map((l) => `<span style="--in:${l.search(/\S|$/)}">${plain(l.trim())}\n</span>`).join('')}</pre>`).join('')}</div>`
    : o.tag === 'a' ? `<a class="tx" ${at} href="${o.href}" target="_blank" rel="noopener">${o.text[0]} <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 12 12 4M5 4h7v7"/></svg></a>`
    : o.tag === 'pre' ? `<pre class="tx" tabindex="0" ${at}>${plain(o.text)}</pre>`
    : o.list ? `<ul class="tx" ${at}>${o.text.map((s) => `<li>${s}</li>`).join('')}</ul>`
    : o.tag === 'p' ? `<div class="tx" ${at}>${o.text.map((s) => `<p>${s}</p>`).join('')}</div>`
    : `<${o.tag} class="tx${o.end ? ' end' : ''}${o.light ? ' light' : ''}" ${at}>${o.text[0]}</${o.tag}>`;
  const pair = o.pics?.length === 1 && o.tag === 'p' && o.text.length === 1 && !o.link;
  return `<div class="it${o.cap ? ' cap' : pair ? ' pair' : ''}">${pics ? `<div class="pics${o.pics.length > 1 ? ' many' : ''}">${pics}</div>` : ''}${text}${href ? `<a class="open" href="${href}" target="_blank" rel="noopener" aria-label="${label}" style="--x:${x};--y:${y};--w:${w};--h:${h}"><span>Open to read</span></a>` : ''}</div>`;
};
const sheetBlock = (sheets, dir = 'ostrich') => `<div class="sheets ${dir}">${sheets.map((s) => `<section class="sheet" style="--cols:${s.filter((p) => !p.full).map((p) => p.w + 'fr').join(' ')}">${s.map((p) => `<div class="panel${p.full ? ' full' : ''}${s.length === 1 || p.full ? ' whole' : ''}" style="--pw:${p.w};--ph:${p.h || 1620}"><img class="plate" src="media/${dir}/plate-${p.plate}.webp" width="${p.w}" height="${p.h || 1620}" alt="${p.alt}" loading="lazy" decoding="async">${p.items.map((o) => wordBlock(o, dir)).join('')}</div>`).join('')}</section>`).join('')}</div>`;
/* A real recording opens the page. It starts by itself without sound; one
   button starts it again from the top with sound. */
const recordBlock = (r) => `<video class="record" src="${r.src}" poster="${calm.matches ? r.still : r.first}" ${calm.matches ? '' : 'autoplay'} muted loop playsinline controls preload="auto" aria-label="${r.label}"></video>`;
function runRecording() {
  const v = $('.record'), b = $('.hear');
  v.muted = true;
  b.addEventListener('click', () => { v.muted = false; v.currentTime = 0; v.play().catch(() => {}); });
  v.addEventListener('volumechange', () => { b.hidden = !v.muted; });
  let rested = false;
  const eye = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting && !v.paused) { v.pause(); rested = true; } else if (e.isIntersecting && rested && view === 'case') { rested = false; v.play().catch(() => {}); }
  });
  eye.observe(v);
  stopFeatures = () => { eye.disconnect(); v.pause(); };
}
/* A walk-through: one video beside each step. The one showing most on the
   screen plays, the rest wait. Pausing one keeps them all still. */
const walkBlock = (s) => `<section class="wrap walk"><h2>${s.title}</h2><ol>${s.items.map((x, i) => `<li><div class="feat-screen"><video class="on" muted loop playsinline preload="none" poster="${x.poster}" data-src="${x.video}" aria-label="${x.name}"></video><button type="button" class="feat-pp"></button></div><div class="walk-text"><p class="walk-name"><span class="fn">${i + 1}</span>${x.name}</p><h3>${x.question}</h3><p>${x.text}</p></div></li>`).join('')}</ol><p class="walk-note">${s.note}</p></section>`;
function runWalk() {
  const vids = [...document.querySelectorAll('.walk video')], pps = vids.map((v) => v.nextElementSibling), part = new Map();
  let want = !calm.matches, now = null;
  const fetchFilm = (v) => {
    if (v.src) return;
    v.preload = 'auto';
    // Show the first frame while still off screen, so nothing jumps when it starts.
    v.addEventListener('loadeddata', () => { if (v.paused && want) v.currentTime = .001; }, { once: true });
    v.src = v.dataset.src;
  };
  const sync = () => {
    const best = vids.reduce((a, v) => ((part.get(v) || 0) > (part.get(a) || 0) ? v : a), vids[0]);
    now = (part.get(best) || 0) > .4 ? best : null;
    vids.forEach((v, i) => {
      if (v === now && want && view === 'case') { fetchFilm(v); v.play().catch(() => {}); } else v.pause();
      pps[i].innerHTML = want ? icon.pause : icon.play;
      pps[i].setAttribute('aria-label', want ? 'Pause the videos' : 'Play the videos');
    });
  };
  const eye = new IntersectionObserver((es) => { es.forEach((e) => part.set(e.target, e.intersectionRatio)); sync(); }, { threshold: [0, .2, .4, .6, .8, 1] });
  const early = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && want) fetchFilm(e.target); }), { root: kase, rootMargin: '80% 0px' });
  vids.forEach((v) => { eye.observe(v); early.observe(v); });
  pps.forEach((b) => b.addEventListener('click', () => { want = !want; sync(); }));
  sync();
  stopFeatures = () => { eye.disconnect(); early.disconnect(); vids.forEach((v) => { v.pause(); v.removeAttribute('src'); }); };
}
/* Feature videos: two stacked players so one can fade into the next. They run
   only while on screen, move on by themselves, and stop when the visitor says so. */
let stopFeatures = () => {};
function runFeatures(f) {
  const box = $('.feat-screen'), list = [...document.querySelectorAll('.feat-list li')], texts = [...$('.feat-text').children], pp = $('.feat-pp', box);
  let vids = [...box.querySelectorAll('video')], at = -1, want = !calm.matches, seen = false, token = 0;
  const sync = () => {
    const v = vids[0];
    if (want && seen) v.play().catch(() => {}); else v.pause();
    pp.innerHTML = want ? icon.pause : icon.play;
    pp.setAttribute('aria-label', want ? 'Pause the videos' : 'Play the videos');
  };
  const pick = async (i) => {
    const mine = ++token, first = at < 0, v = first ? vids[0] : vids[1];
    at = i;
    list.forEach((li, k) => { li.classList.toggle('on', k === i); li.firstChild.setAttribute('aria-current', k === i); texts[k].classList.toggle('on', k === i); });
    const src = f.items[i].video, warm = v.getAttribute('src') === src;
    if (!warm) v.src = src;
    if (!first) {
      if (!warm || v.readyState < 2) await new Promise((ok) => { v.onloadeddata = v.onerror = ok; });
      if (mine !== token) return;
      v.currentTime = 0;
      vids[0].pause();
      vids.reverse();
      vids[0].classList.add('on');
      vids[1].classList.remove('on');
    }
    sync();
    // Get the next one ready behind this one, so the films run on without a gap.
    setTimeout(() => { if (mine === token) vids[1].src = f.items[(i + 1) % list.length].video; }, 600);
  };
  vids.forEach((v) => {
    v.addEventListener('ended', () => { if (v === vids[0]) pick((at + 1) % list.length); });
  });
  list.forEach((li, i) => li.firstChild.addEventListener('click', () => { want = true; pick(i); }));
  const toggle = () => { want = !want; sync(); };
  pp.addEventListener('click', toggle);
  const eye = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (view === 'case') sync(); }, { threshold: .35 });
  eye.observe(box);
  pick(0);
  stopFeatures = () => { eye.disconnect(); token++; vids.forEach((v) => { v.pause(); v.removeAttribute('src'); }); };
}
const paras = (t) => t.map((x) => `<p>${x}</p>`).join('');
function fill(i) {
  const p = PROJECTS[i], q = PROJECTS[mod(i + 1, N)];
  stopFeatures();
  stopFeatures = () => {};
  $('.mist', kase).style.cssText = tint(p);
  $('.case-body').dataset.set = p.id;
  $('.case-body').innerHTML = `
    ${p.recording ? '<button type="button" class="pill hear">Play with sound</button>' : ''}<div class="hero${p.cover.film ? ' has-film' : ''}">${p.recording ? recordBlock(p.recording) : cover(p, true)}${p.cover.film && !p.recording ? '<button type="button" class="feat-pp"></button>' : ''}</div>
    ${p.front ? sheetBlock(p.front) : ''}
    <div class="wrap head">
      <p class="name">${shape(p.shape)}${p.name}</p>
      <h1 tabindex="-1">${p.question}</h1>
      <div class="copy">${paras(p.text)}${p.links.length ? `<div class="links">${p.links.map(([t, h]) => `<a class="pill" href="${h}" target="_blank" rel="noopener">${t} <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 12 12 4M5 4h7v7"/></svg></a>`).join('')}</div>` : ''}</div>
      ${p.facts.length ? `<dl class="facts">${p.facts.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>` : ''}
    </div>
    ${p.sheets ? sheetBlock(p.sheets, p.look) : ''}
    ${p.board || ''}
    ${p.walk ? walkBlock(p.walk) : ''}
    ${p.features ? featureBlock(p.features) : ''}
    ${p.process ? processBlock(p.process) : ''}
    ${rows(p.rows)}
    <button class="next" type="button" data-set="${q.id}" style="${tint(q)}"><i>Next, ${q.name}</i><b>${q.question}</b></button>
    <footer class="foot">
      <p><a href="mailto:jessisun836@gmail.com">Email me</a> <a href="media/Jessi-Sun-Resume.pdf" target="_blank" rel="noopener">Resume</a></p>
      <p>Layout and motion are studies of <a href="https://beaukelsey.com/" target="_blank" rel="noopener">beaukelsey.com</a> and <a href="https://errormade.tech/" target="_blank" rel="noopener">errormade.tech</a>, rebuilt in new code with AI tools.</p>
    </footer>`;
  paint();
  if (p.recording) runRecording();
  if (p.cover.film && !p.recording) {
    loadFilms();
    const f = films.get(p.id), b = $('.hero .feat-pp');
    const label = () => { b.innerHTML = f.want ? icon.pause : icon.play; b.setAttribute('aria-label', f.want ? 'Pause the film' : 'Play the film'); };
    b.addEventListener('click', () => { f.want = !f.want; label(); runFilms(); });
    label();
  }
  if (p.walk) runWalk();
  if (p.features) runFeatures(p.features);
  $('.next').addEventListener('click', () => { if (!busy) go('work/' + q.id); });
  kase.scrollTop = 0;
  document.title = `${p.name}, Jessi Sun`;
}
async function fly(p, a, b, out) {
  const f = document.createElement('div');
  f.className = 'flyer';
  f.innerHTML = cover(p);
  document.body.append(f);
  paint();
  await ready(f);
  f.querySelectorAll('.tab, .go').forEach((e) => e.animate({ opacity: out ? [0, 0, 1] : [1, 0, 0] }, { duration: 760, fill: 'both' }));
  const k = (r) => ({ left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  return { el: f, done: f.animate([k(a), k(b)], { duration: 760, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' }).finished };
}
const heroBox = (p) => {
  const width = kase.clientWidth || innerWidth;
  return p.cover.film
    ? { left: 0, top: 99, width, height: Math.min(width * 9 / 16, innerHeight - 99) }
    : { left: 0, top: 0, width, height: innerHeight * (small.matches ? .52 : .78) };
};
async function openCase(i, push = true) {
  if (busy) return;
  busy = true;
  if (push) setHash('work/' + PROJECTS[i].id);
  if (view === 'stage' && !calm.matches) {
    pos = target; vel = 0; render();
    const box = cube.getBoundingClientRect(), f = await fly(PROJECTS[i], box, heroBox(PROJECTS[i]));
    stage.classList.add('lift');
    cube.style.visibility = 'hidden';
    await f.done;
    fill(i);
    show('case');
    await ready($('.hero'));
    if (PROJECTS[i].recording) f.el.animate({ opacity: [1, 0] }, { duration: 420, fill: 'forwards' }).finished.then(() => f.el.remove());
    else f.el.remove();
    cube.style.visibility = '';
    stage.classList.remove('lift');
  } else {
    pos = target = landed = i; vel = 0;
    fill(i);
    show('case');
  }
  if (!calm.matches) $('.head').animate([{ opacity: 0, transform: 'translateY(28px)' }, { opacity: 1, transform: 'none' }], { duration: 560, easing: 'cubic-bezier(.2,.8,.2,1)' });
  $('.head h1').focus({ preventScroll: true });
  busy = false;
}
async function closeCase() {
  if (busy) return;
  busy = true;
  const i = current(), hero = $('.hero').getBoundingClientRect(), near = hero.bottom > 80;
  document.title = 'Jessi Sun, seven questions';
  show('stage');
  measure();
  name();
  if (near && !calm.matches) {
    stage.classList.add('lift');
    cube.style.visibility = 'hidden';
    const f = await fly(PROJECTS[i], hero, cube.getBoundingClientRect(), true);
    await f.done;
    cube.style.visibility = '';
    stage.classList.remove('lift');
    f.el.remove();
  }
  busy = false;
  cube.focus({ preventScroll: true });
  run();
}
$('.back').addEventListener('click', () => { if (!busy) go('work'); });
let caseY = 0;
kase.addEventListener('scroll', () => {
  const y = kase.scrollTop;
  runFilms();
  if (Math.abs(y - caseY) < 6) return;
  $('.back').classList.toggle('away', y > caseY && y > 120);
  caseY = y;
}, { passive: true });

/* About opens as a circle out of the portrait that was pressed and closes back into it. */
let under = null;   // the screen it was opened from
const face = () => { const r = $(under === 'gate' ? '.face-me' : '.me .coin').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width / 2]; };
function iris(open) {
  const [x, y, r] = face(), far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 4;
  const k = (n) => ({ clipPath: `circle(${n}px at ${x}px ${y}px)` });
  return about.animate(open ? [k(r), k(far)] : [k(far), k(r)], { duration: open ? 720 : 560, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'both' });
}
async function openAbout() {
  if (busy) return;
  busy = true;
  under = view === 'stage' || (view === 'gate' && opened) ? view : null;
  document.title = 'About Jessi Sun';
  begin();
  if (under && !calm.matches) {
    document.body.classList.add('over');
    const a = iris(true);
    await a.finished;
    show('about');
    a.cancel();
    document.body.classList.remove('over');
  } else show('about');
  $('h1', about).focus({ preventScroll: true });
  busy = false;
}
async function closeAbout() {
  busy = true;
  if (!calm.matches) document.body.classList.add('over');
  show(under);
  measure();
  if (!calm.matches) { const a = iris(false); await a.finished; document.body.classList.remove('over'); a.cancel(); }
  busy = false;
  $(under === 'gate' ? '.face-me' : '.me').focus({ preventScroll: true });
  run();
}
const leaveAbout = () => { if (!busy) go(under === 'gate' ? '' : 'work'); };
$('.back', about).addEventListener('click', leaveAbout);

function route() {
  const [a, id] = location.hash.slice(1).split('/'), i = PROJECTS.findIndex((p) => p.id === id);
  if (a === 'about') { if (view !== 'about') openAbout(); return; }
  if (view === 'about') document.title = 'Jessi Sun, seven questions';
  if (view === 'about' && under && under === (a === 'work' ? i < 0 && 'stage' : 'gate')) return closeAbout();
  if (a === 'work' && i >= 0) { if (view !== 'case' || current() !== i) openCase(i, false); }
  else if (a === 'work') { if (view === 'case') closeCase(); else if (view !== 'stage') { if (opened) dock(); else enterStage(0); } }
  else {
    document.title = 'Jessi Sun, seven questions';
    if (!opened) { show('gate'); enterGate(); } else if (view === 'stage') undock(); else { show('gate'); measure(); }
  }
}
const again = () => { if (busy) setTimeout(again, 100); else route(); };
addEventListener('popstate', again);
addEventListener('resize', () => { if (view !== 'case' && view !== 'about') measure(); });
name();
// The opening waits for its type and pictures, but never long.
Promise.race([Promise.all([document.fonts.ready, pictures()]), wait(2500)]).then(route);
