/* The opening. One clock runs it, in milliseconds from the first frame:
   the portrait pops up, the name jumps out of the project shapes and the
   project buttons follow; all of it flies to the top edge; the sentence arrives the
   same way while things from the projects burst out and circle it; they drop,
   the second line rolls over, and the block takes their place (app.js). */
import { PROJECTS, SHAPES } from './data.js';
import { letter } from './emoji.js';

const $ = (s, r = document) => r.querySelector(s);
const N = PROJECTS.length, INK = '#17161a';
const gate = $('#gate'), hello = $('.hello'), face = $('.face-me'), coins = $('.coins'), say = $('.saying'), roll = $('.roll'), sky = $('.sky');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const hue = (k) => PROJECTS[((k % N) + N) % N].color;
const glyph = (k, extra = '') => `<svg class="shape" viewBox="0 0 24 24" ${extra} style="color:${hue(k)}">${SHAPES[PROJECTS[k % N].shape]}</svg>`;

// What the second line says for each project, and the thing that stands for it.
const TOPICS = [['arm', 'machines'], ['flower', 'childhood'], ['calculator', 'pocket money'], ['globe', 'being online'], ['dog', 'my dog'], ['glove', 'heartbeats'], ['doll4', 'collecting']];
// Clockwise from the top. Size is the longest side beside a 72px sentence.
const THINGS = [['flower', 104], ['camera', 122], ['books', 112], ['globe', 142], ['glove', 142], ['doll2', 150], ['house', 134], ['dog', 108], ['arm', 158], ['collar', 116], ['doll4', 146]];

/* ---- markup */
const letters = (t) => [...t].map(letter).join('');
const chunks = (t) => t.split(' ').map((w) => `<span class="wd">${(w.match(/.{1,3}/g) || []).map((c) => `<span class="ck">${letters(c)}</span>`).join('')}</span>`).join(' ');
hello.innerHTML = [...'Jessi Sun'].map((c) => (c === ' ' ? ' ' : `<span class="ck" aria-hidden="true">${letters(c)}</span>`)).join('');
coins.innerHTML = PROJECTS.map((p, i) => `<li><button type="button" data-i="${i}" aria-label="${p.name}" title="${p.name}" style="background:${p.color}">${glyph(i).replace(/style="[^"]*"/, '')}</button></li>`).join('');
$('.line-one').innerHTML = chunks('I ask small questions');
roll.innerHTML = TOPICS.map(([pic, word], i) => `<span class="turn" data-set="${PROJECTS[i].id}">${i ? letters('about') : chunks('about')} <img src="media/things/${pic}.webp" alt=""> ${i ? word.split(' ').map(letters).join(' ') + letters('.') : chunks(word + '.')}</span>`).join('');
say.setAttribute('aria-label', `I ask small questions about ${TOPICS.slice(0, -1).map((t) => t[1]).join(', ')} and ${TOPICS.at(-1)[1]}.`);
sky.innerHTML = THINGS.map(([n]) => `<img src="media/things/${n}.webp" alt="">`).join('');
[...hello.children, ...say.querySelectorAll('.ck')].forEach((c, i) => c.insertAdjacentHTML('afterbegin', glyph(i % N, 'preserveAspectRatio="none"')));
const things = [...sky.children], turns = [...roll.children];

/* ---- shapes that turn into letters */
let acts = [];
const act = (el, frames, o) => { const a = el.animate(frames, { fill: 'backwards', ...o }); acts.push(a); return a; };
function spell(list, start, step, high) {
  list.forEach((ck, i) => {
    const [s, ...chars] = ck.children, at = start + i * step, r = [-16, 9, 0, 14, -8][i % 5];
    act(s, [
      { opacity: 0, transform: `scale(0) rotate(${r - 40}deg)`, easing: 'cubic-bezier(.2,.8,.4,1)' },
      { opacity: 1, transform: `scale(1.06) rotate(${r}deg)`, offset: .3 },
      { opacity: 1, transform: `scale(1) rotate(${r}deg)`, offset: .55, easing: 'ease-in' },
      { opacity: 0, transform: `scale(1.12) rotate(${r}deg)` },
    ], { delay: at, duration: 290, fill: 'both' });
    chars.forEach((c, k) => {
      const t = at + 155 + k * 14, tilt = (i + k) % 2 ? 6 : -6;
      act(c, [
        { opacity: 0, transform: `translateY(${-high * .2}em) scale(.7)`, easing: 'cubic-bezier(.2,.8,.4,1)' },
        { opacity: 1, transform: `translateY(${-high}em) rotate(${tilt}deg)`, offset: .2, easing: 'cubic-bezier(.5,0,.8,.6)' },
        { opacity: 1, transform: `translateY(${high * .1}em) rotate(${-tilt * .3}deg)`, offset: .6, easing: 'ease-out' },
        { opacity: 1, transform: `translateY(${-high * .1}em)`, offset: .8, easing: 'ease-in' },
        { opacity: 1, transform: 'none' },
      ], { delay: t, duration: 460 });
      act(c, [...[4, 3, 2, 1, 0].map((n) => ({ color: hue(i + n) })), { color: INK }], { delay: t, duration: 600 });
    });
  });
}

/* ---- things in orbit, as a pure function of the clock */
const BURST = 1615, FALL = 3560, LAND = 4700;
function sweep(t) {
  const w = innerWidth, h = innerHeight, f = parseFloat(getComputedStyle(say).fontSize) / 72;
  const cx = w / 2, cy = h * .515, a = Math.min(w * .41, 760), b = Math.min(h * .4, a * 1.9);
  things.forEach((el, i) => {
    const age = t - BURST - i * 33, size = THINGS[i][1] * clamp(f, .56, 1.15);
    if (age <= 0 || t > LAND) { el.style.visibility = 'hidden'; return; }
    const p = 1 - (1 - clamp(age / 680, 0, 1)) ** 3, pop = p + Math.sin(clamp(age / 680, 0, 1) * Math.PI) * .08;
    const th = (-84 + i * 360 / things.length + (t - BURST) * .0145) * Math.PI / 180, r = .34 + .66 * p;
    const fall = Math.max(0, (t - FALL - i * 22) / 1000), pull = clamp(1 - .9 * (fall / .55) ** 1.6, 0, 1);
    const x = cx + Math.cos(th) * a * r * pull, y = cy + Math.sin(th) * b * r + 2110 * fall * fall * (h / 752);
    const tip = Math.sin(t / 620 + i * 2) * 3 + [6, -8, 4, -6, 8, -5, 5, 0, -8, 4, 7, 3][i];
    el.style.visibility = 'visible';
    el.style.opacity = clamp(age / 160, 0, 1);
    el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${tip}deg) scale(${(size / 200 * (.12 + .88 * pop)).toFixed(4)}) scaleX(${(1 - .5 * clamp(fall / .5, 0, 1)).toFixed(3)})`;
  });
}

/* ---- the second line rolls like the side of a block */
let topic = 0, rollTimer = 0;
function next() {
  const out = turns[topic], now = turns[topic = (topic + 1) % N], half = roll.offsetHeight / 2;
  const at = (deg, lean) => `translateZ(${-half}px) rotateX(${deg}deg) translateZ(${half}px) skewX(${lean}deg)`;
  const o = { duration: 420, easing: 'cubic-bezier(.6,0,.3,1)' };
  now.classList.add('on');
  roll.dataset.hold = 1;
  out.animate([{ transform: at(0, 0), opacity: 1 }, { opacity: 1, offset: .9 }, { transform: at(90, -16), opacity: 0 }], o).onfinish = () => { out.classList.remove('on'); delete roll.dataset.hold; };
  now.animate([{ transform: at(-90, -16), opacity: 0 }, { opacity: 1, offset: .1 }, { transform: at(0, 0), opacity: 1 }], o);
}
function keepRolling(wait) {
  clearTimeout(rollTimer);
  rollTimer = setTimeout(() => { if (document.body.dataset.view === 'gate' && !document.hidden && !say.classList.contains('playing')) next(); keepRolling(2150); }, wait);
}

/* ---- small bits that fly out */
const BITS = ['<rect x="5" y="5" width="14" height="14" rx="3"/>', '<circle cx="12" cy="12" r="7"/>', '<path d="M6 5l13 7-13 7z"/>'];
function bits(box, n, start, from, to, size, time) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2, stray = n > 8 ? 1 + ((i * 37) % 11) / 12 : 1;
    const go = (d, s) => `translate(-50%,-50%) translate(${Math.cos(a) * d * stray}px,${Math.sin(a) * d * stray}px) rotate(${i * 34}deg) scale(${s})`;
    box.insertAdjacentHTML('beforeend', `<svg class="bit" viewBox="0 0 24 24" style="width:${size}px;height:${size}px;color:${hue(i * 5)}">${BITS[[0, 2, 0, 1][i % 4]]}</svg>`);
    const el = box.lastElementChild;
    act(el, [{ opacity: 0, transform: go(from, .2), easing: 'cubic-bezier(.1,.7,.3,1)' }, { opacity: 1, transform: go(to * .94, 1), offset: .4 }, { opacity: 1, transform: go(to, 1), offset: .66 }, { opacity: 0, transform: go(to * 1.03, 0) }], { delay: start, duration: time, fill: 'both' }).onfinish = () => el.remove();
  }
}

/* ---- the whole opening */
let t0 = 0, raf = 0, live = false, after = null;
const clock = () => document.timeline.currentTime - t0;
function tick() {
  const t = clock();
  sweep(t);
  if (t < LAND) raf = requestAnimationFrame(tick); else { end(); after?.(); }
}
function end() {
  live = false;
  delete say.dataset.hold;
  cancelAnimationFrame(raf);
  sweep(LAND + 1);
}
export function settle() {
  acts.forEach((a) => a.cancel());
  acts = [];
  document.querySelectorAll('.bit').forEach((b) => b.remove());
  end();
  gate.classList.add('lit');
  turns.forEach((x, i) => x.classList.toggle('on', i === topic));
  if (!calm.matches) keepRolling(2150);
}
export function play(done) {
  settle();
  after = done;
  if (calm.matches) return done();
  clearTimeout(rollTimer);
  topic = 0;
  turns.forEach((x, i) => { x.classList.toggle('on', i === 0); x.getAnimations().forEach((a) => a.cancel()); });
  live = true;
  say.dataset.hold = 1;
  t0 = document.timeline.currentTime;
  const w = innerWidth, h = innerHeight, move = { duration: 620, easing: 'cubic-bezier(.6,0,.2,1)' };
  const place = (el, x, y, s) => { const r = el.getBoundingClientRect(); return [{ transform: `translate(${x - r.x - r.width / 2}px,${y - r.y - r.height / 2}px) scale(${s})` }, { transform: 'none' }]; };
  // the portrait, then the name, then the buttons
  const D = Math.min(149, w * .36), F = Math.min(68, w * .15);
  act(face, place(face, w / 2, h * .37, D / face.offsetWidth), { delay: 1280, ...move });
  act(face.firstElementChild, [{ transform: 'scale(0)', easing: 'cubic-bezier(.2,.7,.4,1)' }, { transform: 'scale(1.07)', offset: .6, easing: 'ease-in-out' }, { transform: 'none' }], { delay: 60, duration: 500 });
  const ring = $('.ring'); ring.style.top = h * .37 + 'px';
  bits(ring, 8, 170, D * .3, D * .72, 17, 470);
  act(hello, place(hello, w / 2, h * .52, F / parseFloat(getComputedStyle(hello).fontSize)), { delay: 1280, ...move });
  spell([...hello.children], 190, 44, .58);
  const y = h * .68;
  [...coins.children].forEach((c, i) => {
    const r = c.getBoundingClientRect();
    act(c, [{ transform: `translateY(${y - r.y - r.height / 2}px)` }, { transform: 'none' }], { delay: 1280 + i * 32, ...move });
    act(c.firstElementChild, [{ opacity: 0, transform: 'translateY(8px) scale(.45)' }, { opacity: 1, transform: 'none' }], { delay: 340 + i * 44, duration: 240, easing: 'cubic-bezier(.2,.8,.3,1.2)' });
  });
  // the sentence and the things around it
  const parts = [...$('.line-one').querySelectorAll('.ck'), ...turns[0].querySelectorAll('.ck')];
  spell(parts, 1560, 36, .26);
  const icon = turns[0].querySelector('img');
  act(icon, [{ opacity: 0, transform: 'scale(.2) rotate(-30deg)' }, { opacity: 1, transform: 'scale(1.12) rotate(4deg)', offset: .7 }, { opacity: 1, transform: 'none' }], { delay: 1715, duration: 420, easing: 'ease-out' });
  act(icon, [{ transform: 'rotateY(0)' }, { transform: 'rotateY(360deg)' }], { delay: 2880, duration: 620, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'none' });
  act($('.wave'), [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'none', offset: .08 }, { opacity: 1, transform: 'none', offset: .94 }, { opacity: 0, transform: 'scale(.3)' }], { delay: 1900, duration: 2380, fill: 'both' });
  // everything drops, the line rolls over, the note comes down
  bits(sky.parentElement.querySelector('.dust'), 14, FALL + 60, Math.min(w, h) * .1, Math.min(w * .3, h * .42), 11, 1000);
  keepRolling(3995);
  act($('.said'), [{ opacity: 0, transform: 'translateY(-26px) scale(.97)' }, { opacity: 1, transform: 'none' }], { delay: 5600, duration: 420, easing: 'cubic-bezier(.2,.8,.3,1)' });
  // last of all, the thought beside the portrait
  act($('.think', face), [{ opacity: 0, transform: 'scale(.8)' }, { opacity: 1, transform: 'none' }], { delay: 6150, duration: 360, easing: 'cubic-bezier(.2,.8,.3,1.2)' });
  raf = requestAnimationFrame(tick);
}
// Someone in a hurry skips to the fall.
const hurry = () => {
  if (!live || clock() >= FALL) return;
  const d = FALL - clock();
  t0 -= d;
  acts.forEach((a) => { a.currentTime += d; });
  keepRolling(3995 - FALL);
};
gate.addEventListener('wheel', hurry, { passive: true });
gate.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && !e.target.closest('button, a')) hurry(); });
addEventListener('keydown', (e) => { if (!e.metaKey && !e.ctrlKey && document.body.dataset.view === 'gate') hurry(); });
$('.said button').addEventListener('click', () => { $('.said').hidden = true; });
export const pictures = () => Promise.all([...sky.children, ...roll.querySelectorAll('img'), face.querySelector('img')].map((i) => i.decode().catch(() => {})));
