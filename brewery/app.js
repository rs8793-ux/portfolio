import { nextTour } from './data.js';
import { $, RM, onPass } from './util.js';
import * as press from './press.js';
import * as pass from './pass.js';
import * as invite from './invite.js';

/* ---------- theme ---------- */
const root = document.documentElement;
function setTheme(t) {
  root.dataset.theme = t;
  document.querySelectorAll('[data-theme-set]').forEach(b => b.setAttribute('aria-pressed', b.dataset.themeSet === t));
  try { localStorage.setItem('lowweir-theme', t); } catch { }
}
setTheme((() => { try { return localStorage.getItem('lowweir-theme'); } catch { } })() || 'light');
document.querySelectorAll('[data-theme-set]').forEach(b => b.addEventListener('click', () => setTheme(b.dataset.themeSet)));

/* ---------- HUD ---------- */
const hT = $('#hT'), hF = $('#hF'), hG = $('#hG'), hP = $('#hP');
let frames = 0, fpsAt = performance.now();
(function fps(now) {
  frames++;
  if (now - fpsAt >= 1000) { hF.textContent = Math.round(frames * 1000 / (now - fpsAt)); frames = 0; fpsAt = now; }
  requestAnimationFrame(fps);
})(performance.now());
function clock() {
  const d = new Date();
  hT.textContent = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }).format(d).replace(' ', '');
  // countdown to the next Saturday tour
  const ms = nextTour(d) - d, dd = Math.floor(ms / 864e5), hh = Math.floor(ms / 36e5) % 24;
  hG.textContent = dd > 0 ? `${dd}D ${hh}H` : `${hh}H ${Math.floor(ms / 6e4) % 60}M`;
}
clock(); setInterval(clock, 15000);
onPass(p => { hP.textContent = p.name ? `${p.name}, No. ${p.no}` : "Not printed yet"; });

/* ---------- nav pill: a highlight that slides under the current link ---------- */
const pill = $('.pill'), hl = $('.pill .hl');
function moveHL(v) {
  const a = pill.querySelector(`[data-v="${v}"]`);
  pill.querySelectorAll('a').forEach(x => x.removeAttribute('aria-current'));
  if (!a) { hl.style.width = '0px'; return; }
  a.setAttribute('aria-current', 'page');
  hl.style.width = a.offsetWidth + 'px'; hl.style.transform = `translateX(${a.offsetLeft}px)`;
}
// magnetic links
pill.querySelectorAll('a').forEach(a => {
  a.addEventListener('pointermove', e => { const r = a.getBoundingClientRect(); a.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .15}px,${(e.clientY - r.top - r.height / 2) * .15}px)`; a.style.transition = 'transform .1s'; });
  a.addEventListener('pointerleave', () => { a.style.transition = 'transform .8s cubic-bezier(.34,1.8,.5,1)'; a.style.transform = ''; });
});

/* ---------- router with a veil wipe ---------- */
const views = { press: $('#v-press'), print: $('#v-print'), pass: $('#v-pass'), invite: $('#v-invite') };
const mods = { press, print: { enter() { }, leave() { } }, pass, invite };
let cur = null, busy = false, queued = false, backTo = -1;
function parse() {
  const h = location.hash.replace(/^#\/?/, '');
  if (h.startsWith('label/')) { const i = press.itemBySlug(h.slice(6)); if (i >= 0) return { v: 'print', i }; }
  if (h === 'pass') return { v: 'pass' };
  if (h === 'invite') return { v: 'invite' };
  return { v: 'press' };
}
function show(r) {
  Object.entries(views).forEach(([k, el]) => el.classList.toggle('on', k === r.v));
  if (r.v === 'print') { press.renderPrint(r.i); backTo = r.i; }
  mods[r.v].enter(r.v === 'press' ? backTo : undefined);
  if (r.v === 'print') setTimeout(press.runPrint, RM ? 0 : 250);
  if (r.v === 'press') backTo = -1;
  moveHL(r.v === 'print' ? 'press' : r.v);
  document.title = { press: 'Low Weir Brewing Co.', print: 'Label: Low Weir Brewing Co.', pass: 'Tour pass: Low Weir Brewing Co.', invite: 'Invitation: Low Weir Brewing Co.' }[r.v];
}
const veil = $('.veil'), scrim = $('.scrim');
async function route() {
  if (busy) { queued = true; return; }
  const r = parse();
  if (cur && r.v === cur.v && r.i === cur.i) return;
  if (!cur || RM) { if (cur) mods[cur.v].leave(); cur = r; show(r); return; }
  busy = true;
  const from = views[cur.v];
  const ease = 'cubic-bezier(.87,0,.13,1)';
  const a1 = veil.animate([{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 1000, easing: ease, fill: 'forwards' });
  from.animate([{ transform: 'none' }, { transform: 'translateY(10px) scale(.96)' }], { duration: 1000, easing: ease });
  scrim.animate([{ opacity: 0 }, { opacity: .55 }], { duration: 1000, easing: ease });
  await a1.finished;
  mods[cur.v].leave(); cur = r; show(r);
  const a2 = veil.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 100% 0)' }], { duration: 900, easing: ease, fill: 'forwards' });
  await a2.finished;
  busy = false;
  if (queued) { queued = false; route(); }
}
addEventListener('hashchange', route);
addEventListener('resize', () => cur && moveHL(cur.v === 'print' ? 'press' : cur.v));
// "Back to the press" lands on the poster you came from
document.addEventListener('click', e => { const a = e.target.closest('[data-back]'); if (a) backTo = +a.dataset.back; });

/* ---------- boot: a counter while the posters are printed ---------- */
(async () => {
  const ldN = $('#ldN'), steps = [0, 5, 9, 17, 27, 39, 52, 64, 78, 89];
  let k = 0; const iv = setInterval(() => { if (k < steps.length) ldN.textContent = steps[k++]; }, 110);
  pass.init(); invite.init();
  await press.build();
  await new Promise(r => setTimeout(r, RM ? 0 : Math.max(0, steps.length * 110 - performance.now())));
  clearInterval(iv); ldN.textContent = '100';
  await new Promise(r => setTimeout(r, RM ? 0 : 220));
  route();
  $('#loader').classList.add('out');
  if (parse().v === 'press') press.entrance();
  setTimeout(() => $('#loader').remove(), 1200);
})();
