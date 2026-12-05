/* The invitation: a letter typed out on a typewriter. The paper rides on a carriage that moves so the
   typing point stays under the guide; each line ends with a carriage return and a line feed. */
import { $, clamp, lerp, RM, getPass, setPass } from './util.js';
import { BREW, nextTour } from './data.js';

const view = $('#v-invite'), desk = $('#desk'), carriage = $('#carriage'), letter = $('#letter'), typed = $('#typed'), stub = $('#stub');
let on = false, raf = 0, timer = 0, text = '', pos = 0, done = false, lastText = '';
let cx = 0, cy = 0, tx = 0, ty = 0, scrollOff = 0, caret = null, lineLen = 0, word = null;
let audio = null, sound = false;

function compose(p) {
  const name = p.name || 'friend';
  const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).replace(',', '');
  const tour = nextTour().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '');
  const extra = {
    Tour: 'At the end you get a third of a pint of Slow Water, poured straight from the tank.',
    Tasting: 'At the end you get a flight of four beers, poured by the people who brewed them.',
    'Brew day': 'You will stay on with the brew team, mash in, add the hops yourself, and take home a case of the beer when it is ready.'
  }[p.tier];
  return `${today}

Dear ${name},

You are invited to Low Weir Brewing on ${tour}, at eleven in the morning.

Your ${p.tier.toLowerCase()} pass, No. ${p.no}, has been printed and is waiting for you at the tap room door on ${BREW.place}. We start in the malt store, walk past the mash tun and the fermenters, and finish at the bar. ${extra}

Wear shoes with a good grip; the brewhouse floor is always wet. Under-18s are welcome on the tour and will be poured lemonade.

We will keep the kettle warm for you.

Yours, with grain in our boots,

The Low Weir brewers
`;
}
function typeChar(ch) {
  if (ch === '\n') {
    if (lineLen > 38) ding();
    lineLen = 0; word = null;
    typed.insertBefore(document.createTextNode('\n'), caret);
    return;
  }
  lineLen++;
  const s = document.createElement('span'); s.className = 'c'; s.textContent = ch;
  // every strike lands a little differently
  const o = .74 + Math.random() * .26, dy = (Math.random() - .5) * 1.1, r = (Math.random() - .5) * 1.6;
  s.style.cssText = `opacity:${o.toFixed(2)};top:${dy.toFixed(2)}px;${Math.random() < .08 ? 'text-shadow:.4px 0 0 currentColor;' : ''}${Math.abs(r) > .6 ? `display:inline-block;transform:rotate(${r.toFixed(2)}deg)` : ''}`;
  // letters of one word sit in a nowrap span so a word never splits across lines
  if (ch === ' ') { word = null; typed.insertBefore(document.createTextNode(' '), caret); return; }
  if (!word) { word = document.createElement('span'); word.className = 'wd'; typed.insertBefore(word, caret); }
  word.append(s);
  click();
}
function delayFor(ch, next) {
  let d = 14 + Math.random() * 18;
  if (ch === '.' || ch === ':') d += 240;
  else if (ch === ',') d += 120;
  else if (ch === '\n') d += next === '\n' ? 120 : 380;
  else if (ch === ' ' && Math.random() < .05) d += 140;
  return d;
}
function tick() {
  if (!on || pos >= text.length) { if (pos >= text.length) finish(); return; }
  const ch = text[pos++]; typeChar(ch);
  timer = setTimeout(tick, delayFor(ch, text[pos]));
}
function start(force) {
  clearTimeout(timer);
  const p = getPass(); text = compose(p);
  $('#sName').textContent = p.name || '—'; $('#sTier').textContent = p.tier; $('#sNo').textContent = p.no;
  $('#sWhen').textContent = nextTour().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '') + ' 11:00';
  $('#typedSr').textContent = text;
  if (!force && text === lastText && done) return;
  lastText = text; done = false; $('#stamp').textContent = 'Booked'; pos = 0; lineLen = 0; scrollOff = 0; word = null;
  view.classList.remove('done'); letter.classList.remove('done'); $('#stamp').classList.remove('in');
  $('#sStat').textContent = 'Being typed';
  document.querySelectorAll('#reply button').forEach(b => b.textContent = b.textContent.replace('[X]', '[ ]'));
  typed.innerHTML = ''; caret = document.createElement('span'); caret.className = 'caret'; typed.append(caret);
  if (RM) { while (pos < text.length) typeChar(text[pos++]); finish(); return; }
  desk.classList.add('typing');
  timer = setTimeout(tick, 600);
}
function finish() {
  if (done) return; done = true; clearTimeout(timer);
  desk.classList.remove('typing'); letter.classList.add('done');
  $('#sStat').textContent = 'Booked';
  setTimeout(() => $('#stamp').classList.add('in'), 500);
}
function skip() { clearTimeout(timer); const was = sound; sound = false; while (pos < text.length) typeChar(text[pos++]); sound = was; finish(); }

/* ---------- carriage ---------- */
function frame() {
  raf = requestAnimationFrame(frame);
  const W = innerWidth, H = innerHeight, lw = letter.offsetWidth;
  if (!done && caret) {
    const gx = W / 2, gy = H * .58;
    // on a narrow screen the paper stays centred and only feeds upwards
    tx = W > 860 ? gx - (letter.offsetLeft + caret.offsetLeft) : (W - lw) / 2;
    ty = gy - (letter.offsetTop + caret.offsetTop) - 14;
  } else {
    tx = (W - lw) / 2 - (W > 860 ? 140 : 0);
    const maxOff = Math.max(0, letter.offsetHeight + 160 - H);
    scrollOff = clamp(scrollOff, 0, maxOff);
    ty = 104 - scrollOff;
  }
  // the carriage snaps back fast on a return, and creeps along with each keystroke
  const k = Math.abs(tx - cx) > 60 ? .16 : .3;
  cx = lerp(cx, tx, k); cy = lerp(cy, ty, .14);
  carriage.style.transform = `translate(${cx.toFixed(2)}px,${cy.toFixed(2)}px)`;
  stub.style.left = lw + 28 + 'px'; stub.style.top = '36px';
}
desk.addEventListener('wheel', e => { if (!on || !done) return; e.preventDefault(); scrollOff += e.deltaY; }, { passive: false });
let ty0 = null;
desk.addEventListener('touchstart', e => { ty0 = e.touches[0].clientY; }, { passive: true });
desk.addEventListener('touchmove', e => { if (!done || ty0 === null) return; const y = e.touches[0].clientY; scrollOff += ty0 - y; ty0 = y; }, { passive: true });

/* ---------- sound (off until asked for) ---------- */
function ac() { if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)(); return audio; }
function click() {
  if (!sound) return;
  const a = ac(), t = a.currentTime, len = .03;
  const buf = a.createBuffer(1, a.sampleRate * len, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 6);
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800 + Math.random() * 1400; f.Q.value = 1.4;
  const g = a.createGain(); g.gain.value = .35;
  src.connect(f).connect(g).connect(a.destination); src.start(t);
}
function ding() {
  if (!sound) return;
  const a = ac(), t = a.currentTime, o = a.createOscillator(), g = a.createGain();
  o.frequency.value = 2093; o.type = 'sine';
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.18, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + 1.2);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + 1.3);
}

export function init() {
  $('#retype').addEventListener('click', () => start(true));
  $('#skip').addEventListener('click', skip);
  $('#snd').addEventListener('click', e => { sound = !sound; e.currentTarget.textContent = `Sound: ${sound ? 'on' : 'off'}`; e.currentTarget.setAttribute('aria-pressed', sound); if (sound) ac().resume(); });
  $('#reply').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    document.querySelectorAll('#reply button').forEach(x => x.textContent = x.textContent.replace('[X]', '[ ]'));
    b.textContent = b.textContent.replace('[ ]', '[X]');
    const yes = b.dataset.r === 'yes';
    $('#sStat').textContent = yes ? 'Coming' : 'Rebook';
    const st = $('#stamp'); st.textContent = yes ? 'See you Saturday' : 'Another week'; st.classList.remove('in'); void st.offsetWidth; st.classList.add('in');
    setPass({ reply: b.dataset.r });
  });
}
export function enter() {
  on = true; const W = innerWidth;
  if (!cx && !cy) { cx = W; cy = innerHeight; }
  start(false);
  cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
}
export function leave() { on = false; clearTimeout(timer); cancelAnimationFrame(raf); }
