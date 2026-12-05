// The baker's hand: a floury clay hand drawn in SVG and lit by the #dough filter.
// It moves like a stop-motion puppet: a few held poses per move, never a smooth glide.

const NS = 'http://www.w3.org/2000/svg';
// viewBox 0 0 200 270; the index fingertip in the "point" pose sits at TIP
export const TIP = { x: 118, y: 16 };

// finger: base, base angle (deg, -90 = up), segment lengths, width
const FINGERS = [
  { id: 'index', b: [118, 108], a: -90, l: [50, 42], w: 25 },
  { id: 'middle', b: [96, 102], a: -96, l: [52, 42], w: 26 },
  { id: 'ring', b: [74, 108], a: -104, l: [46, 38], w: 25 },
  { id: 'pinky', b: [56, 122], a: -114, l: [36, 30], w: 22 },
];
const THUMB = { b: [140, 160], l: [36, 32], w: 27 };

// curl 0 = straight, 1 = tucked; spread adds to the base angle
const POSES = {
  point: { curl: { index: 0, middle: .92, ring: .95, pinky: .95 }, spread: 0, thumb: [-150, .7] },
  open: { curl: { index: .05, middle: .05, ring: .08, pinky: .1 }, spread: 1, thumb: [-30, 0] },
  press: { curl: { index: .12, middle: .12, ring: .14, pinky: .16 }, spread: .25, thumb: [-55, .2] },
  pinch: { curl: { index: .55, middle: .65, ring: .7, pinky: .75 }, spread: .1, thumb: [-120, .45] },
  wave: { curl: { index: 0, middle: 0, ring: .04, pinky: .08 }, spread: 1.3, thumb: [-25, 0] },
};

const rad = (d) => d * Math.PI / 180;
const step = ([x, y], a, l) => [x + Math.cos(rad(a)) * l, y + Math.sin(rad(a)) * l];

function fingerPath(f, curl, spread) {
  const a0 = f.a + (f.a + 96) * spread * .9;
  const k = 1 - curl * .78; // foreshortened as the finger curls toward us
  const j = step(f.b, a0, f.l[0] * k);
  const t = step(j, a0 + curl * 40, f.l[1] * (1 - curl * .9));
  return `M${f.b[0]},${f.b[1]}L${j[0].toFixed(1)},${j[1].toFixed(1)}L${t[0].toFixed(1)},${t[1].toFixed(1)}`;
}

export class Hand {
  constructor(root, { reduced = false } = {}) {
    this.reduced = reduced;
    this.el = document.createElement('div');
    this.el.className = 'hand';
    this.el.setAttribute('aria-hidden', 'true');
    this.el.innerHTML = `
      <svg viewBox="0 0 200 270" width="200" height="270">
        <g class="skin" filter="url(#kneadHand)">
          <path class="sleeve" d="M62,206 C62,236 60,262 58,300 L146,300 C144,262 142,236 142,206 Z"/>
          <ellipse class="palm" cx="100" cy="150" rx="50" ry="56"/>
          <g class="fingers"></g>
          <path class="thumb" d=""/>
          <path class="cuff" d="M56,200 C82,190 122,190 148,200 C150,210 150,218 148,226 C122,216 82,216 56,226 C54,218 54,210 56,200 Z"/>
        </g>
        <g class="crease"><path d="M84,118 q4,8 2,16"/><path d="M104,114 q3,8 1,16"/><path d="M120,120 q2,7 -1,14"/></g>
        <g class="flour">
          <circle cx="86" cy="140" r="5"/><circle cx="110" cy="158" r="3.4"/><circle cx="76" cy="168" r="2.6"/><circle cx="120" cy="136" r="2.2"/><circle cx="96" cy="60" r="2.4"/>
        </g>
      </svg>`;
    root.appendChild(this.el);
    this.fingers = FINGERS.map((f) => {
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('stroke-width', f.w);
      this.el.querySelector('.fingers').appendChild(p);
      return p;
    });
    this.thumb = this.el.querySelector('.thumb');
    this.thumb.setAttribute('stroke-width', THUMB.w);
    this.label = document.createElement('div');
    this.label.className = 'hand-say';
    root.appendChild(this.label);
    this.pos = { x: -300, y: window.innerHeight + 200, a: 20, s: 1 };
    this.size = 1;
    this.pose('open');
    this.place(this.pos);
    this.token = 0;
  }
  pose(name) {
    const P = POSES[name] || POSES.open;
    this.poseName = name;
    FINGERS.forEach((f, i) => this.fingers[i].setAttribute('d', fingerPath(f, P.curl[f.id], P.spread)));
    const [ta, tc] = P.thumb;
    const j = step(THUMB.b, ta, THUMB.l[0] * (1 - tc * .5));
    const t = step(j, ta - 20 - tc * 50, THUMB.l[1] * (1 - tc * .55));
    this.thumb.setAttribute('d', `M${THUMB.b[0]},${THUMB.b[1]}L${j[0]},${j[1]}L${t[0]},${t[1]}`);
    this.el.dataset.pose = name;
  }
  place({ x, y, a, s = this.size }) {
    this.pos = { x, y, a, s };
    this.el.style.transform = `translate(${x - TIP.x}px, ${y - TIP.y}px) rotate(${a}deg) scale(${s})`;
  }
  // stop-motion move: `frames` held poses at 12 fps, with a little wobble
  async go({ x, y, a = 0, pose, s = this.size }, { frames = 7, hold = 0 } = {}) {
    const my = ++this.token;
    if (pose) this.pose(pose);
    this.el.classList.add('on');
    const from = { ...this.pos };
    if (this.reduced) frames = 1;
    for (let i = 1; i <= frames; i++) {
      if (my !== this.token) return false;
      const t = i / frames;
      const e = 1 - Math.pow(1 - t, 2.2);
      const j = i === frames ? 0 : 1;
      this.place({
        x: from.x + (x - from.x) * e + (Math.random() - .5) * 4 * j,
        y: from.y + (y - from.y) * e + (Math.random() - .5) * 4 * j,
        a: from.a + (a - from.a) * e + (Math.random() - .5) * 4 * j,
        s,
      });
      await new Promise((r) => setTimeout(r, 83));
    }
    if (hold) await new Promise((r) => setTimeout(r, hold));
    return my === this.token;
  }
  async wave(times = 3) {
    const my = ++this.token;
    this.pose('wave');
    const { x, y, a } = this.pos;
    for (let i = 0; i < times * 2; i++) {
      if (my !== this.token) return;
      this.place({ x, y, a: a + (i % 2 ? -14 : 12) });
      await new Promise((r) => setTimeout(r, 160));
    }
    this.place({ x, y, a });
  }
  say(text, { x, y, side = 'right' } = {}) {
    if (!text) { this.label.classList.remove('on'); return; }
    this.label.textContent = text;
    this.label.dataset.side = side;
    this.label.style.left = x + 'px';
    this.label.style.top = y + 'px';
    this.label.classList.add('on');
  }
  async leave() {
    this.say('');
    await this.go({ x: this.pos.x - 80, y: window.innerHeight + 260, a: this.pos.a - 10 }, { frames: 5 });
    this.el.classList.remove('on');
  }
}
