/* Big headings turn into emoji under the pointer: the letters near it shrink
   away and small things pop up in their place, then turn back.
   A heading is cut into letters only when someone reaches it. Each letter keeps
   the width it had in the line, so nothing moves until the first one pops. */
const HEADS = '.saying, .reel b, .head h1, .case-body h2, .next b, .about h1, .about h2';
const ALL = ['📻', '🔋', '🎧', '🗝️', '🕹️', '📼', '🧸', '🪴', '🍄', '🎈', '🪩', '📷', '🍩', '🪁', '⌚', '🧲', '🎲', '🧁', '🚀', '🪐', '☎️', '🧭', '🍒', '🫖', '🍋', '🐚', '✏️', '🎨'];
const SETS = {
  'trace': ['🔧', '🔩', '⚙️', '🦾', '🤖', '📐', '📏', '🔦', '📷', '🧲', '🔋', '💡', '🧰', '🪛', '🔍', '🧩'],
  'little-bloom': ['🌷', '🌼', '🌱', '🌈', '🧸', '🎈', '🖍️', '🦋', '🐞', '🍓', '🪁', '🌻', '⭐', '🏡', '🐣', '🧁'],
  'tmall-campus': ['🎒', '📚', '🧧', '💰', '🪙', '🎧', '🚲', '🛍️', '📱', '🏷️', '🧮', '🍜', '🧋', '✏️', '📦', '🐱'],
  'social-ostrich': ['🌐', '💬', '📱', '👀', '🔒', '🪶', '🥚', '💻', '🔔', '📡', '🙈', '❤️', '📷', '🕶️', '🔮', '🛜'],
  'petair': ['🐶', '🐾', '🦴', '🎾', '✈️', '🧳', '🐕', '🥣', '🏠', '🩺', '🧸', '💜', '🐩', '🛁', '🎀', '🪮'],
  'echo-heart': ['❤️', '🎹', '🎧', '🥁', '💓', '🎤', '🎵', '👋', '🎸', '🔊', '🎷', '🩺', '😮', '🎺', '🎻', '🎚️'],
  'blind-box-choir': ['🎁', '🎵', '🎶', '🧸', '🎪', '🚂', '🎠', '🎀', '🍭', '🎹', '🪆', '🎈', '📦', '🎤', '🦄', '🐌'],
};
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const rnd = (a, b) => a + Math.random() * (b - a);
let last = '';
function pick(set) {
  let e;
  do e = set[Math.floor(Math.random() * set.length)]; while (e === last);
  return last = e;
}

/* ---- letters */
export const letter = (c) => `<span class="ch"><i class="lt">${c === '&' ? '&amp;' : c === '<' ? '&lt;' : c}</i><i class="pop" aria-hidden="true"></i></span>`;
const cut = new Map();   // heading -> its own markup, put back when the window changes size
function split(el) {
  const text = el.textContent.replace(/\s+/g, ' ').trim(), size = parseFloat(getComputedStyle(el).fontSize), k = el.getBoundingClientRect().width / el.offsetWidth || 1;
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), range = document.createRange(), lines = [];
  let top = null, word = null, gap = false;
  while (walk.nextNode()) {
    const node = walk.currentNode;
    let at = 0;
    for (const c of node.data) {
      range.setStart(node, at); range.setEnd(node, at += c.length);
      if (/\s/.test(c)) { gap = true; continue; }
      const r = range.getBoundingClientRect(), mid = r.top + r.height / 2;
      if (top === null || Math.abs(mid - top) > r.height * .5) { lines.push([]); word = null; top = mid; }
      if (!word || gap) lines.at(-1).push(word = []);
      gap = false;
      word.push(letter(c).replace('>', ` style="--w:${(r.width / k / size).toFixed(4)}em">`));
    }
  }
  cut.set(el, el.innerHTML);
  el.setAttribute('aria-label', text);
  el.innerHTML = lines.map((l) => `<span class="ln" aria-hidden="true">${l.map((w) => `<span class="wd">${w.join('')}</span>`).join(' ')}</span>`).join('');
}
function mend() {
  leave();
  cut.forEach((html, el) => { el.innerHTML = html; el.removeAttribute('aria-label'); });
  cut.clear();
}

/* ---- where every letter rests, in the heading's own space */
let now = null, spots = [], size = 0, part = false;   // part: a line of it is still moving (data-hold)
function enter(el) {
  if (!el.querySelector('.ch')) split(el);
  now = el;
  size = parseFloat(getComputedStyle(el).fontSize);
  part = !!el.querySelector('[data-hold]');
  el.classList.add('still');
  const b = el.getBoundingClientRect(), kx = b.width / el.offsetWidth || 1, ky = b.height / el.offsetHeight || 1;
  spots = [...el.querySelectorAll('.ch')].filter((c) => c.checkVisibility({ visibilityProperty: true }) && !c.closest('[data-hold]')).map((c) => {
    const r = c.getBoundingClientRect(), w = r.width / kx;
    return { c, x: (r.left - b.left) / kx + w / 2, y: (r.top - b.top + r.height / 2) / ky, w, h: r.height / ky, on: false };
  });
  spots.forEach((s) => s.c.style.setProperty('--w', (s.w / size).toFixed(4) + 'em'));
  el.offsetWidth;
  el.classList.remove('still');
  el.classList.add('playing');
}
function flip(s, on) {
  if (s.on === on) return;
  s.on = on;
  if (on) {
    const o = s.c.lastElementChild, a = rnd(0, Math.PI * 2), home = s.c.closest('[data-set]');
    o.textContent = pick(SETS[home?.dataset.set] || ALL);
    o.style.cssText = `--r:${rnd(-6, 6).toFixed(1)}deg;--r0:${rnd(-40, 40).toFixed(1)}deg;--rx:${rnd(38, 70).toFixed(0)}deg;--rise:${rnd(.17, .4).toFixed(3)}em;--k:${rnd(1, 1.22).toFixed(3)};--ax:${Math.cos(a).toFixed(3)};--ay:${Math.sin(a).toFixed(3)};--ang:${(Math.random() < .5 ? 0 : rnd(0, 6)).toFixed(2)}deg`;
    o.offsetWidth;
  }
  s.c.style.setProperty('--w', (on ? Math.max(s.w / size, .69) : s.w / size).toFixed(4) + 'em');
  s.c.classList.toggle('on', on);
}
function leave() {
  if (!now) return;
  spots.forEach((s) => flip(s, false));
  now.classList.remove('playing');
  now = null; spots = [];
}
function at(e) {
  const el = e.target.closest?.(HEADS);
  if (!el || el.dataset.hold || calm.matches || document.body.classList.contains('moving')) return leave();
  if (el !== now || (part && !el.querySelector('[data-hold]'))) { leave(); enter(el); }
  const b = el.getBoundingClientRect(), x = (e.clientX - b.left) * el.offsetWidth / b.width, y = (e.clientY - b.top) * el.offsetHeight / b.height;
  spots.forEach((s) => flip(s, Math.abs(y - s.y) < s.h * .55 && Math.abs(x - s.x) < size * .42 + s.w / 2));
}
addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; if (e.buttons) leave(); else at(e); });
document.documentElement.addEventListener('pointerleave', leave);
addEventListener('blur', leave);
addEventListener('wheel', leave, { passive: true, capture: true });
addEventListener('scroll', leave, { passive: true, capture: true });
// A finger taps a heading for a short burst. Headings inside buttons just do their job.
let burst = 0;
addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse' || e.target.closest?.('button')) return;
  at(e);
  clearTimeout(burst);
  burst = setTimeout(leave, 900);
});
let wide = innerWidth;
addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; mend(); } });
