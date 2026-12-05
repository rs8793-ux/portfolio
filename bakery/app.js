import { MENU, byId, euro } from './menu.js';
import { HeroDough, renderBakes } from './dough.js';
import { Hand } from './hand.js';
import { Baker } from './chat.js';

const $ = (s, r = document) => r.querySelector(s);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (matchMedia('(max-width: 860px)').matches) { document.getElementById('quick').hidden = true; document.getElementById('more').setAttribute('aria-expanded', 'false'); }
const small = () => matchMedia('(max-width: 860px)').matches;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const canvas = $('#dough');
const stage = $('#stage');
let dough = null;
try { dough = new HeroDough(canvas, { reduced }); } catch (e) { console.warn(e); stage.classList.add('nogl'); }
const hand = new Hand(document.body, { reduced });
const baker = new Baker();
let introCtl = null;
let pics = {};

/* ---------------- layout: ring + side marks follow the dough ---------------- */
function layout() {
  if (!dough) return;
  dough.scale = small() ? 1.62 : 1.95;
  dough.target = small() ? [0, -.22, 0] : [0, -.15, 0];
  dough.resize();
  const c = dough.toScreen([0, -.25, 0]);
  const r = Math.min(dough.cw, dough.ch) * (small() ? .45 : .38);
  stage.style.setProperty('--rx', c.x + 'px');
  stage.style.setProperty('--ry', c.y + 'px');
  stage.style.setProperty('--rd', r * 2 + 'px');
  stage.style.setProperty('--mx', c.x + r * 1.02 + 'px');
  stage.style.setProperty('--my', c.y - r * .35 + 'px');
  hand.size = small() ? .5 : Math.max(.55, Math.min(.78, innerHeight / 1100));
}
addEventListener('resize', layout);
layout();

// canvas-relative -> page coordinates
const page = (pt) => { const r = canvas.getBoundingClientRect(); return { x: r.left + pt.x, y: r.top + pt.y }; };

/* ---------------- the headline that keeps re-shaping itself ---------------- */
const LINES = ['a lump of dough.', 'a bakery by hand.', 'up at 4:10 a.m.', '36-hour sourdough.', 'flour on everything.'];
let li = 0;
const word = $('#cycleWord');
async function nextLine() {
  li = (li + 1) % LINES.length;
  if (reduced) { word.textContent = LINES[li]; return; }
  word.classList.add('squash');
  await wait(83);
  word.textContent = LINES[li];
  word.classList.replace('squash', 'stretch');
  await wait(83);
  word.classList.remove('stretch');
}
$('#cycle').addEventListener('click', nextLine);
let cycleTimer = reduced ? 0 : setInterval(() => { if (!document.hidden) nextLine(); }, 3600);
$('#cycle').addEventListener('mouseenter', () => { clearInterval(cycleTimer); cycleTimer = 0; });

/* ---------------- menu rail ---------------- */
const cards = $('#cards');
MENU.forEach((m, i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'card';
  b.dataset.id = m.id;
  b.innerHTML = `
    <span class="meta"><span class="no">${m.no}</span><span>${m.kind}<b>${m.out}</b></span></span>
    <h3>${m.name}</h3>
    <span class="pic" aria-hidden="true"></span>
    <span class="foot"><span>${m.line}</span><strong>${euro(m.price)}</strong></span>`;
  b.setAttribute('aria-label', `${m.name}, ${m.kind}, ${euro(m.price)}. Open`);
  b.addEventListener('click', () => openSheet(m.id));
  cards.appendChild(b);
});
function railProgress() {
  const horiz = small();
  const max = horiz ? cards.scrollWidth - cards.clientWidth : cards.scrollHeight - cards.clientHeight;
  const pos = horiz ? cards.scrollLeft : cards.scrollTop;
  const f = max > 0 ? pos / max : 0;
  const idx = Math.min(MENU.length, Math.max(1, Math.round(f * (MENU.length - 1)) + 1));
  $('#railCount').textContent = `${idx} / ${MENU.length}`;
  $('#railBar').style.transform = `translateX(${f * (100 / .14 - 100)}%)`;
}
cards.addEventListener('scroll', railProgress, { passive: true });
railProgress();

function paintPics() {
  if (Object.keys(pics).length) return;
  pics = renderBakes(MENU.map((m) => m.id));
  document.querySelectorAll('.card').forEach((c) => {
    const src = pics[c.dataset.id];
    if (src) c.querySelector('.pic').innerHTML = `<img src="${src}" alt="">`;
  });
}

/* ---------------- dragging the dough ---------------- */
let drag = null;
canvas.addEventListener('pointerdown', (e) => {
  if (!dough) return;
  if (introCtl) { skipIntro(); }
  const r = canvas.getBoundingClientRect();
  const hit = dough.hit(e.clientX - r.left, e.clientY - r.top);
  if (!hit) return;
  e.preventDefault();
  canvas.setPointerCapture(e.pointerId);
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  dough.startPull(hit);
  canvas.classList.add('grabbing');
  if (hand.poseName !== 'point' || hand.el.classList.contains('on')) { hand.say(''); }
  pulled = true;
});
canvas.addEventListener('pointermove', (e) => {
  if (!dough) return;
  if (drag && e.pointerId === drag.id) { dough.movePull(e.clientX - drag.x, e.clientY - drag.y); return; }
  if (e.pointerType === 'mouse') {
    const r = canvas.getBoundingClientRect();
    canvas.classList.toggle('idle', !dough.hit(e.clientX - r.left, e.clientY - r.top));
  }
});
const endDrag = (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  drag = null;
  canvas.classList.remove('grabbing');
  const strong = Math.hypot(...dough.pull) > .25;
  dough.endPull(true);
  if (strong) puff(e.clientX, e.clientY);
};
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

// keyboard: arrows tug the dough a little
canvas.tabIndex = 0;
canvas.addEventListener('keydown', (e) => {
  const k = { ArrowLeft: [-60, 0], ArrowRight: [60, 0], ArrowUp: [0, -60], ArrowDown: [0, 40] }[e.key];
  if (!k || !dough) return;
  e.preventDefault();
  const side = dough.sidePoint(k[0] < 0 ? -1 : 1);
  dough.startPull(k[0] ? side : dough.topPoint(0));
  dough.movePull(k[0], k[1]);
  setTimeout(() => dough.endPull(false), 180);
});

// a puff of flour when the dough snaps back
function puff(x, y) {
  if (reduced) return;
  for (let i = 0; i < 10; i++) {
    const d = document.createElement('i');
    const a = Math.random() * Math.PI * 2, r = 20 + Math.random() * 40;
    d.style.cssText = `position:fixed;z-index:25;left:${x}px;top:${y}px;width:${3 + Math.random() * 5}px;height:${3 + Math.random() * 5}px;border-radius:50%;background:#fbf6ec;pointer-events:none;opacity:.9`;
    document.body.appendChild(d);
    d.animate([{ transform: 'translate(-50%,-50%)', opacity: .9 }, { transform: `translate(calc(-50% + ${Math.cos(a) * r}px), calc(-50% + ${Math.sin(a) * r - 18}px))`, opacity: 0 }],
      { duration: 700 + Math.random() * 400, easing: 'steps(7)' }).onfinish = () => d.remove();
  }
}

/* ---------------- the intro: dough kneads itself, the hand helps ---------------- */
let pulled = false;
function handAtTop(dx = 0, lift = 0) {
  const p = page(dough.toScreen(dough.topPoint(dx)));
  return { x: p.x, y: p.y - lift };
}
async function intro() {
  if (!dough) { paintPics(); return; }
  introCtl = new AbortController();
  const signal = introCtl.signal;
  if (reduced) { finishIntro(); return; }
  const oven = $('#oven');
  const pressing = { gather: [-.2, 'press'], press: [0, 'press'], roll: [.25, 'press'], fold: [-.25, 'pinch'], ball: [0, 'press'], round: [.15, 'press'], shape: [-.3, 'press'] };
  let handFrame = 0;
  const ok = await dough.knead({
    signal,
    cue: (name, i, st, n) => {
      if (signal.aborted) return;
      const ps = pressing[name];
      if (ps && i > 0) {
        // the hand sits on the dough, bobbing one frame up, one frame down
        const pt = handAtTop(ps[0], (handFrame++ % 2) * 6 - 22);
        hand.pose(ps[1]);
        hand.el.classList.add('on');
        hand.place({ x: pt.x, y: pt.y, a: 180 + ps[0] * 30 + (Math.random() - .5) * 6, s: hand.size });
      }
      if (name === 'proof' && i === 1) hand.leave();
      if (name === 'bake') {
        const f = n ? i / n : 0;
        oven.style.opacity = String(Math.sin(f * Math.PI) * .9);
      }
    },
  });
  oven.style.opacity = '0';
  if (!ok) return;
  introCtl = null;
  revealChrome();
  paintPics();
  await demoPull(signal);
  await tour();
}
function skipIntro() {
  if (!introCtl) return;
  introCtl.abort();
  introCtl = null;
  hand.leave();
  $('#oven').style.opacity = '0';
  finishIntro();
}
function finishIntro() {
  introCtl = null;
  dough.finish();
  revealChrome();
  paintPics();
  parkHand();
}
function revealChrome() {
  $('#ring').classList.add('on');
  $('#marks').classList.add('on');
}

// the hand shows that the dough can be pulled
async function demoPull() {
  if (pulled) return;
  const side = dough.sidePoint(1);
  const s = dough.toScreen(side);
  const p = page(s);
  await hand.go({ x: p.x + 70, y: p.y + 10, a: -60, pose: 'open', s: hand.size }, { frames: 7 });
  if (pulled) return;
  hand.pose('pinch');
  await hand.go({ x: p.x + 8, y: p.y + 4, a: -80 }, { frames: 4 });
  dough.startPull(side);
  for (let i = 1; i <= 7; i++) {
    if (pulled) break;
    dough.movePull(i * 18, -i * 4);
    hand.place({ x: p.x + 8 + i * 18 * (dough.ch / dough.ch), y: p.y + 4 - i * 4, a: -80 + i, s: hand.size });
    await wait(83);
  }
  await wait(160);
  dough.endPull(false);
  if (pulled) return;
  hand.pose('open');
  await hand.go({ x: p.x + 90, y: p.y + 30, a: -40 }, { frames: 4 });
  hand.say('Go on, pull the dough', { x: p.x + 40, y: p.y - 60, side: 'above' });
  await wait(1800);
}

// then walks you to the menu and the chat
async function tour() {
  if (small()) { await pointAtCard(MENU[0].id, 'Today’s bakes are here'); await wait(1500); }
  else {
    await pointAtCard(MENU[0].id, 'Today’s bakes. Tap one to open it');
    await wait(1900);
  }
  const ask = $('#q').getBoundingClientRect();
  await hand.go({ x: ask.left + 30, y: ask.top - 6, a: 160, pose: 'point' }, { frames: 7 });
  hand.say('Or order through the baker', { x: ask.left - 70, y: ask.top - 150, side: small() ? 'above' : 'left' });
  document.querySelectorAll('.card.lit').forEach((c) => c.classList.remove('lit'));
  await wait(2000);
  parkHand();
}
async function parkHand() {
  if (!dough) return;
  hand.say('');
  const side = page(dough.toScreen(dough.sidePoint(1)));
  if (small()) { await hand.leave(); return; }
  await hand.go({ x: side.x + 34, y: side.y + 6, a: -62, pose: 'open' }, { frames: reduced ? 1 : 6 });
  if (!pulled) hand.say('Pull the dough', { x: side.x + 40, y: side.y - 70, side: 'above' });
}

async function pointAtCard(id, text) {
  const card = cards.querySelector(`[data-id="${id}"]`);
  if (!card) return;
  document.querySelectorAll('.card.lit').forEach((c) => c.classList.remove('lit'));
  const behavior = reduced ? 'auto' : 'smooth';
  if (small()) cards.scrollTo({ left: card.offsetLeft - cards.offsetLeft - 2, behavior });
  else cards.scrollTo({ top: card.offsetTop - cards.offsetTop - 2, behavior });
  await wait(reduced ? 0 : 420);
  const r = card.getBoundingClientRect();
  card.classList.add('lit');
  hand.say('');
  // only walk the hand over if the card is actually on screen
  if (r.top < 40 || r.bottom > innerHeight - 90 || r.left > innerWidth - 40) return;
  if (small()) {
    await hand.go({ x: r.left + r.width / 2, y: r.top - 4, a: 180, pose: 'point' }, { frames: 7 });
    if (text) hand.say(text, { x: r.left + r.width / 2, y: r.top - 150, side: 'above' });
  } else {
    await hand.go({ x: r.left - 6, y: r.top + r.height * .45, a: 90, pose: 'point' }, { frames: 7 });
    if (text) hand.say(text, { x: r.left - 150, y: r.top + r.height * .45 - 90, side: 'left' });
  }
}

/* ---------------- chat ---------------- */
const log = $('#log');
const chat = $('#chat');
const input = $('#q');
let busy = false;

function openChat() {
  chat.classList.add('on');
  document.body.classList.add('chatting');
  $('#quick').hidden = true;
  $('#more').setAttribute('aria-expanded', 'false');
}
function closeChat() {
  chat.classList.remove('on');
  document.body.classList.remove('chatting');
  document.querySelectorAll('.card.lit').forEach((c) => c.classList.remove('lit'));
  hand.say('');
  parkHand();
}
$('#closeChat').addEventListener('click', closeChat);
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if ($('#sheet').classList.contains('on')) closeSheet();
  else if (chat.classList.contains('on')) closeChat();
});
$('#more').addEventListener('click', () => {
  const q = $('#quick');
  if (chat.classList.contains('on')) { closeChat(); q.hidden = false; }
  else q.hidden = !q.hidden;
  $('#more').setAttribute('aria-expanded', String(!q.hidden));
});

function bubble(cls) {
  const d = document.createElement('div');
  d.className = 'msg ' + cls;
  log.appendChild(d);
  log.scrollTop = log.scrollHeight;
  return d;
}
async function send(text) {
  text = (text || '').trim();
  if (!text || busy) return;
  if (introCtl) skipIntro();
  busy = true;
  openChat();
  bubble('you').textContent = text;
  input.value = '';
  const res = baker.reply(text);
  const typing = bubble('baker typing');
  typing.innerHTML = '<i></i><i></i><i></i>';
  await wait(reduced ? 150 : 520 + Math.min(900, (res?.say?.join(' ').length || 0) * 6));
  typing.remove();
  busy = false;
  if (!res) return;
  const b = bubble('baker');
  res.say.forEach((s) => {
    const p = document.createElement('p');
    p.textContent = s;
    if (/fictional|made up/i.test(s)) p.className = 'fic';
    b.appendChild(p);
  });
  if (res.receipt) {
    const r = document.createElement('div');
    r.className = 'receipt';
    res.receipt.rows.forEach((row) => {
      const d = document.createElement('div');
      d.innerHTML = '<span></span><span></span>';
      d.children[0].textContent = `${row.q} × ${row.name}`;
      d.children[1].textContent = row.sum;
      r.appendChild(d);
    });
    const t = document.createElement('div');
    t.className = 'tot';
    t.innerHTML = '<span>Total</span><span></span>';
    t.children[1].textContent = res.receipt.total;
    r.appendChild(t);
    b.appendChild(r);
  }
  if (res.actions?.length) {
    const w = document.createElement('div');
    w.className = 'replies';
    res.actions.forEach((a) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = a.label;
      btn.addEventListener('click', () => (a.open ? openSheet(a.open) : send(a.send)));
      w.appendChild(btn);
    });
    b.appendChild(w);
  }
  log.scrollTop = log.scrollHeight;
  updateBasket();
  if (res.replay) replay();
  else if (res.point === 'rail') pointAtCard(MENU[0].id, small() ? '' : 'All seven are here');
  else if (res.point) pointAtCard(res.point, '');
  if (res.bye && !small()) { hand.say(''); await hand.go({ x: innerWidth / 2 + 260, y: innerHeight - 220, a: 10, pose: 'wave' }, { frames: 6 }); hand.wave(3); }
}
function updateBasket() {
  const el = $('#basket');
  const n = baker.count;
  el.classList.toggle('on', n > 0);
  if (String(n) !== $('#basketN').textContent) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  $('#basketN').textContent = n;
  el.setAttribute('aria-label', `Basket: ${n} item${n === 1 ? '' : 's'}, ${euro(baker.total)}`);
}
$('#basket').addEventListener('click', () => send('What’s in my basket?'));
$('#ask').addEventListener('submit', (e) => { e.preventDefault(); send(input.value); });
document.querySelectorAll('[data-say]').forEach((b) => b.addEventListener('click', () => send(b.dataset.say)));
$('#orderBtn').addEventListener('click', () => { send('What’s fresh today?'); });
$('#storyBtn').addEventListener('click', () => send('Tell me about the bakery'));
$('#againBtn').addEventListener('click', () => replay());

async function replay() {
  if (!dough || introCtl) return;
  pulled = true;
  hand.say('');
  if (reduced) { dough.finish(); return; }
  introCtl = new AbortController();
  const signal = introCtl.signal;
  const oven = $('#oven');
  const pressing = { gather: [-.2, 'press'], press: [0, 'press'], roll: [.25, 'press'], fold: [-.25, 'pinch'], ball: [0, 'press'], round: [.15, 'press'], shape: [-.3, 'press'] };
  let k = 0;
  await dough.knead({
    signal,
    cue: (name, i, st, n) => {
      if (signal.aborted) return;
      const ps = pressing[name];
      if (ps && i > 0) {
        const pt = handAtTop(ps[0], (k++ % 2) * 6 - 22);
        hand.pose(ps[1]);
        hand.el.classList.add('on');
        hand.place({ x: pt.x, y: pt.y, a: 180 + ps[0] * 30, s: hand.size });
      }
      if (name === 'proof' && i === 1) hand.leave();
      if (name === 'bake') oven.style.opacity = String(Math.sin((n ? i / n : 0) * Math.PI) * .9);
    },
  });
  oven.style.opacity = '0';
  if (introCtl && introCtl.signal === signal) introCtl = null;
  if (!signal.aborted && !chat.classList.contains('on')) parkHand();
}

/* ---------------- a bake, opened ---------------- */
const sheet = $('#sheet');
let sheetId = null, lastFocus = null;
function openSheet(id) {
  const m = byId(id);
  if (!m) return;
  sheetId = id;
  lastFocus = document.activeElement;
  $('#sheetTag').textContent = `No. ${m.no} · ${m.kind} · ${m.out}`;
  $('#sheetTitle').textContent = m.name;
  $('#sheetLead').textContent = m.blurb;
  paintPics();
  $('#sheetPic').innerHTML = pics[id] ? `<img src="${pics[id]}" alt="A clay-like render of the ${m.name}">` : '';
  $('#sheetSpecs').innerHTML = '';
  m.specs.forEach(([k, v]) => {
    const d = document.createElement('div');
    d.innerHTML = '<dt></dt><dd></dd>';
    d.children[0].textContent = k; d.children[1].textContent = v;
    $('#sheetSpecs').appendChild(d);
  });
  $('#sheetSteps').innerHTML = '';
  m.steps.forEach((s) => { const li = document.createElement('li'); li.textContent = s; $('#sheetSteps').appendChild(li); });
  $('#sheetPrice').textContent = euro(m.price);
  sheet.classList.add('on');
  sheet.setAttribute('aria-hidden', 'false');
  hand.say('');
  hand.el.classList.remove('on');
  const paper = sheet.querySelector('.paper');
  paper.scrollTop = 0;
  setTimeout(() => paper.focus(), 60);
}
function closeSheet() {
  sheet.classList.remove('on');
  sheet.setAttribute('aria-hidden', 'true');
  lastFocus?.focus?.();
}
sheet.querySelectorAll('[data-close]').forEach((el) => el.addEventListener('click', closeSheet));
$('#sheetAdd').addEventListener('click', () => { const m = byId(sheetId); closeSheet(); send(`Add one ${m.keys[0]}`); });
$('#sheetAsk').addEventListener('click', () => { const m = byId(sheetId); closeSheet(); send(`Tell me about the ${m.keys[0]}`); });
sheet.addEventListener('keydown', (e) => {
  if (e.key !== 'Tab') return;
  const f = [...sheet.querySelectorAll('button')];
  const i = f.indexOf(document.activeElement);
  if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
  else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
});

/* ---------------- go ---------------- */
setTimeout(paintPics, 60);
document.fonts?.ready.then(() => { layout(); intro(); }) ?? intro();
