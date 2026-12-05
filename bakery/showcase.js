// The turntable: an endless belt of clay bakes that you scroll, drag or arrow through.
// The bake in the middle is big and sharp, the rest shrink, tilt and blur away.
// When the belt comes to rest, the middle bake slumps back into a lump of dough and is
// pinched back into shape, frame by frame, by the baker's hand.
import { euro } from './menu.js';

const VERT = 'attribute vec2 a;varying vec2 vUv;void main(){vUv=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
const FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uTex;uniform float uRev;uniform float uSeed;uniform vec3 uClay;uniform vec4 uP[4];
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float A(vec2 uv){vec2 b=step(vec2(0.),uv)*step(uv,vec2(1.));return texture2D(uTex,uv).a*b.x*b.y;}
float blurA(vec2 uv,float r){float s=A(uv)*2.,n=2.;
  for(int i=0;i<12;i++){float a=float(i)*.5236;vec2 o=vec2(cos(a),sin(a));s+=A(uv+o*r)+A(uv+o*r*.5);n+=2.;}return s/n;}
void main(){
  vec2 uv=vUv;
  // how "finished" this spot is: a patchy global reveal plus the four pinches
  float rv=uRev-(vn(uv*5.+uSeed*.3)-.5)*.55;
  for(int i=0;i<4;i++){float d=distance(uv,uP[i].xy);rv=max(rv,uP[i].z*smoothstep(uP[i].w,uP[i].w*.3,d));}
  rv=clamp(rv,0.,1.);
  float k=1.-rv;
  vec2 dsp=vec2(vn(uv*3.+uSeed),vn(uv*3.+uSeed+9.))-.5;
  vec2 suv=uv+dsp*.1*k;
  // a pinch drags the dough toward the fingers while it is happening
  for(int i=0;i<4;i++){vec2 q=uv-uP[i].xy;float w=exp(-dot(q,q)/(uP[i].w*uP[i].w*.3));suv+=q*w*.4*uP[i].z*(1.-uP[i].z);}
  float r=.05*k+.002;
  float ba=blurA(suv,r);
  vec4 tex=texture2D(uTex,suv);
  float alpha=mix(tex.a,smoothstep(.3,.58,ba),k);
  float e=.014,rr=r+.022;
  float hx=blurA(suv+vec2(e,0.),rr)-blurA(suv-vec2(e,0.),rr);
  float hy=blurA(suv+vec2(0.,e),rr)-blurA(suv-vec2(0.,e),rr);
  float fp=vn(uv*70.+uSeed)-.5;
  vec3 n=normalize(vec3(-hx*3.2+fp*.2*k,-hy*3.2+fp*.2*k,.55));
  vec3 L=normalize(vec3(-.5,.62,.62));
  float dif=clamp(dot(n,L),0.,1.);
  float sp=pow(max(reflect(-L,n).z,0.),16.)*.28;
  vec3 clay=uClay*(.42+.78*dif)+sp*vec3(1.,.95,.86);
  vec3 col=mix(clay,tex.rgb*mix(1.,.82+.36*dif,k*1.4),rv);
  gl_FragColor=vec4(col*alpha,alpha);
}`;

class Sculptor {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'sculpt';
    const gl = this.canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true });
    this.gl = gl;
    if (!gl) return;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.bindAttribLocation(p, 0, 'a');
    gl.linkProgram(p);
    gl.useProgram(p);
    this.u = {};
    for (const n of ['uTex', 'uRev', 'uSeed', 'uClay', 'uP']) this.u[n] = gl.getUniformLocation(p, n);
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  }
  load(img) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  }
  size(w, h) {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.canvas.style.width = w + 'px';
    this.canvas.style.height = h + 'px';
  }
  draw({ rev, seed, clay, pinches }) {
    const gl = this.gl, u = this.u;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.uniform1i(u.uTex, 0);
    gl.uniform1f(u.uRev, rev);
    gl.uniform1f(u.uSeed, seed);
    gl.uniform3fv(u.uClay, clay);
    const P = new Float32Array(16);
    for (let i = 0; i < 4; i++) P.set(pinches[i] || [0, 0, 0, .1], i * 4);
    gl.uniform4fv(u.uP, P);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}

// average colour and a few solid points of a cut-out, for the dough tint and the pinch spots
function study(img) {
  const s = 32, c = document.createElement('canvas');
  c.width = c.height = s;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0, s, s);
  const d = x.getImageData(0, 0, s, s).data;
  let r = 0, g = 0, b = 0, n = 0;
  const solid = [];
  for (let i = 0; i < s * s; i++) {
    const a = d[i * 4 + 3] / 255;
    if (a > .6) { r += d[i * 4]; g += d[i * 4 + 1]; b += d[i * 4 + 2]; n++; solid.push([(i % s + .5) / s, 1 - (Math.floor(i / s) + .5) / s]); }
  }
  // lighten toward raw dough so the lump reads as clay, not as a stain
  const mix = (v) => (v / Math.max(1, n) / 255) * .7 + .3 * .93;
  return { clay: [mix(r), mix(g) * .97, mix(b) * .9], solid };
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const wrap = (v, n) => ((v % n) + n) % n;

export class Showcase {
  constructor(root, items, { reduced = false, hand = null, onOpen = () => {}, onFocus = () => {} } = {}) {
    this.root = root;
    this.items = items;
    this.N = items.length;
    this.reduced = reduced;
    this.hand = hand;
    this.onOpen = onOpen;
    this.onFocus = onFocus;
    this.pos = 0; this.target = 0; this.vel = 0;
    this.lastInput = 0;
    this.drag = null;
    this.active = false;
    this.current = -1;
    this.sculpted = -1;
    this.run = 0;
    this.belt = root.querySelector('.belt');
    this.ring = root.querySelector('.ring-big');
    this.tag = root.querySelector('.tag-follow');
    this.info = new Map();
    this.els = items.map((m, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'bake';
      b.dataset.i = i;
      b.setAttribute('aria-label', `${m.name}, ${euro(m.price)}`);
      b.innerHTML = `<span class="lift"><img src="${m.img}" alt="" draggable="false" decoding="async"></span>`;
      b.addEventListener('click', (e) => this.click(i, e));
      this.belt.appendChild(b);
      // each bake gets its own resting tilt and height, like things tipped onto a table
      const h = Math.sin(i * 12.9898) * 43758.5453;
      const r2 = Math.sin(i * 78.233) * 12543.21;
      b._tilt = ((h - Math.floor(h)) - .5) * 34;
      b._lift = ((r2 - Math.floor(r2)) - .5);
      return b;
    });
    try { this.sculptor = new Sculptor(); if (!this.sculptor.gl) this.sculptor = null; } catch (e) { console.warn(e); this.sculptor = null; }
    this.bind();
    this.resize();
    addEventListener('resize', () => this.resize());
    this.tick = this.tick.bind(this);
    this.prev = performance.now();
    requestAnimationFrame(this.tick);
  }
  resize() {
    const w = innerWidth, h = innerHeight;
    this.small = w < 861;
    this.size = this.small ? Math.min(w * .74, 320) : Math.min(h * .5, 430, w * .32);
    this.gap = this.small ? w * .66 : Math.max(this.size * .82, Math.min(w * .26, 420));
    this.cx = w / 2;
    this.cy = this.small ? h * .5 : h * .55;
    this.els.forEach((b) => { b.style.width = b.style.height = this.size + 'px'; });
    this.layout(true);
  }
  bind() {
    const r = this.root;
    r.addEventListener('wheel', (e) => {
      if (!this.active || e.target.closest('.chat, .sheet')) return;
      e.preventDefault();
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      this.target += Math.max(-1.2, Math.min(1.2, d / (this.gap * .9)));
      this.lastInput = performance.now();
    }, { passive: false });
    this.belt.addEventListener('pointerdown', (e) => {
      if (!this.active) return;
      this.drag = { id: e.pointerId, x: e.clientX, t0: this.target, last: e.clientX, lt: performance.now(), v: 0, moved: 0 };
      this.belt.setPointerCapture(e.pointerId);
    });
    this.belt.addEventListener('pointermove', (e) => {
      if (this.drag && e.pointerId === this.drag.id) {
        const dx = e.clientX - this.drag.x;
        const now = performance.now();
        this.drag.v = (e.clientX - this.drag.last) / Math.max(1, now - this.drag.lt);
        this.drag.last = e.clientX; this.drag.lt = now;
        this.drag.moved = Math.max(this.drag.moved, Math.abs(dx));
        this.target = this.drag.t0 - dx / this.gap;
        this.lastInput = now;
      }
      if (this.tag && e.pointerType === 'mouse') {
        this.tag.style.transform = `translate(${e.clientX + 18}px, ${e.clientY + 14}px)`;
      }
    });
    const end = (e) => {
      if (!this.drag || e.pointerId !== this.drag.id) return;
      this.target -= this.drag.v * 1000 / this.gap * .28;
      this.dragged = this.drag.moved > 6;
      this.drag = null;
      this.lastInput = performance.now();
    };
    this.belt.addEventListener('pointerup', end);
    this.belt.addEventListener('pointercancel', end);
    this.belt.addEventListener('pointerleave', () => this.tag?.classList.remove('on'));
    addEventListener('keydown', (e) => {
      if (!this.active || e.target.closest('input, .sheet')) return;
      if (e.key === 'ArrowRight') { this.step(1); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { this.step(-1); e.preventDefault(); }
    });
  }
  step(d) { this.target = Math.round(this.target) + d; this.lastInput = performance.now() - 1000; }
  click(i, e) {
    if (this.dragged) { this.dragged = false; return; }
    const u = this.offset(i);
    if (Math.abs(u) < .5) this.onOpen(this.items[i].id);
    else this.goTo(i);
  }
  offset(i) { return wrap(i - this.pos + this.N / 2, this.N) - this.N / 2; }
  goTo(iOrId) {
    const i = typeof iOrId === 'number' ? iOrId : this.items.findIndex((m) => m.id === iOrId);
    if (i < 0) return;
    const u = wrap(i - this.target + this.N / 2, this.N) - this.N / 2;
    this.target = Math.round(this.target + u);
    this.lastInput = performance.now() - 1000;
  }
  tick(now) {
    requestAnimationFrame(this.tick);
    const dt = Math.min(.05, (now - this.prev) / 1000);
    this.prev = now;
    if (!this.active || document.hidden) return;
    if (!this.drag && now - this.lastInput > 150) this.target = Math.round(this.target);
    const k = this.reduced ? 1 : 1 - Math.pow(1 - .1, dt * 60);
    const before = this.pos;
    this.pos += (this.target - this.pos) * k;
    if (Math.abs(this.target - this.pos) < .0005) this.pos = this.target;
    this.vel = (this.pos - before) / Math.max(dt, .001);
    this.layout();
    const near = wrap(Math.round(this.pos), this.N);
    if (near !== this.current) { this.current = near; this.onFocus(this.items[near], near); }
    const still = !this.drag && this.pos === this.target && Math.abs(this.vel) < .01;
    if (still && near !== this.sculpted) { this.sculpted = near; this.sculpt(near); }
    if (!still && this.run && Math.abs(this.target - Math.round(this.pos)) > .4) this.cancelSculpt();
  }
  layout(force) {
    const lean = Math.max(-16, Math.min(16, this.vel * 9));
    this.els.forEach((b, i) => {
      const u = this.offset(i), a = Math.abs(u);
      if (a > 3.6 && !force) { if (b._hid !== true) { b.style.visibility = 'hidden'; b._hid = true; } return; }
      if (b._hid) { b.style.visibility = ''; b._hid = false; }
      const near = Math.min(a, 1);
      const sc = 1 - .42 * Math.min(1, a / 1.6) - .08 * Math.max(0, a - 1.6);
      const x = this.cx + u * this.gap * (1 - .06 * Math.min(a, 3));
      const y = this.cy + b._lift * 70 * near - near * (this.small ? 10 : 34) + Math.max(0, a - 1) * 18;
      const rot = b._tilt * (.35 + .65 * near) + u * 5 - lean;
      b.style.transform = `translate(${x - this.size / 2}px, ${y - this.size / 2}px) rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
      b.style.zIndex = String(100 - Math.round(a * 10));
      const blur = this.reduced ? 0 : Math.max(0, Math.min(5, (a - .55) * 2.4));
      b.style.filter = blur > .2 ? `blur(${blur.toFixed(1)}px)` : '';
      b.classList.toggle('center', a < .5);
    });
    if (this.ring && !this.reduced) this.ring.style.transform = `rotate(${(-this.pos * 9).toFixed(2)}deg)`;
  }
  cancelSculpt() {
    this.run++;
    const c = this.sculptor?.canvas;
    if (c?.parentNode) { c.parentNode.querySelector('img').style.visibility = ''; c.remove(); }
    if (this.hand && this.handBusy) { this.handBusy = false; this.hand.leave(); }
    this.sculpted = -1;
  }
  // Slump into dough, then four pinches bring the bake back, at 12 frames a second.
  async sculpt(i) {
    const my = ++this.run;
    const el = this.els[i], img = el.querySelector('img'), m = this.items[i];
    if (this.reduced || !this.sculptor) return;
    if (!img.complete) await img.decode().catch(() => {});
    if (my !== this.run) return;
    if (!this.info.has(i)) this.info.set(i, study(img));
    const { clay, solid } = this.info.get(i);
    // the drawn box of the picture inside the square button
    const box = this.size, ar = img.naturalWidth / img.naturalHeight;
    const w = ar >= 1 ? box : box * ar, h = ar >= 1 ? box / ar : box;
    const S = this.sculptor;
    S.size(w, h);
    S.load(img);
    S.canvas.style.left = (box - w) / 2 + 'px';
    S.canvas.style.top = (box - h) / 2 + 'px';
    el.querySelector('.lift').appendChild(S.canvas);
    // four pinch spots spread around the shape
    const pick = (ang) => {
      let best = solid[0] || [.5, .5], bd = -1;
      for (const p of solid) {
        const dx = p[0] - .5, dy = p[1] - .5, r = Math.hypot(dx, dy);
        const score = r - Math.abs(Math.atan2(dy, dx) - ang) * .25;
        if (score > bd) { bd = score; best = p; }
      }
      return [best[0] * .8 + .1, best[1] * .8 + .1];
    };
    const spots = [pick(2.4), pick(.5), pick(-1.3), [.5, .55]];
    const pin = spots.map((s) => [s[0], s[1], 0, .32]);
    const F = 24, melt = 4;
    const squash = [[1, 1], [1.04, .9], [1.1, .8], [1.14, .74], [1.1, .8], [1, .9], [.96, .98], [.98, 1.04], [1, 1.02]];
    const lift = el.querySelector('.lift');
    let seed = Math.random() * 20;
    this.handBusy = !!this.hand && !this.small;
    for (let f = 0; f <= F; f++) {
      if (my !== this.run) return;
      let rev;
      if (f <= melt) { rev = 1 - f / melt; if (f === 1) img.style.visibility = 'hidden'; }
      else {
        const t = (f - melt) / (F - melt);
        rev = Math.max(0, t * 1.15 - .25);
        const pi = Math.min(3, Math.floor((f - melt - 1) / 4.5));
        for (let k = 0; k < 4; k++) {
          const start = melt + 1 + k * 4.5;
          pin[k][2] = Math.max(0, Math.min(1, (f - start) / 3));
        }
        if (this.handBusy && (f - melt - 1) % 4.5 < 1) this.pinchHand(el, spots[pi], w, h, box);
      }
      const sq = squash[Math.min(squash.length - 1, f < melt + 2 ? f : f - melt + 2)] || [1, 1];
      lift.style.transform = `scale(${sq[0]},${sq[1]})`;
      seed += .23 + Math.random() * .12;
      S.draw({ rev: Math.max(0, Math.min(1, rev)), seed, clay, pinches: pin });
      await wait(83);
    }
    if (my !== this.run) return;
    S.draw({ rev: 1.6, seed, clay, pinches: pin });
    img.style.visibility = '';
    S.canvas.remove();
    lift.style.transform = '';
    if (this.handBusy) { this.handBusy = false; this.hand.leave(); }
  }
  pinchHand(el, spot, w, h, box) {
    // local point (uv, y up) -> page, through this bake's translate/rotate/scale
    const m = new DOMMatrixReadOnly(getComputedStyle(el).transform);
    const lx = (box - w) / 2 + spot[0] * w, ly = (box - h) / 2 + (1 - spot[1]) * h;
    const p = m.transformPoint(new DOMPoint(lx - box / 2 + box / 2, ly));
    const bx = el.offsetParent ? el.offsetParent.getBoundingClientRect() : { left: 0, top: 0 };
    const px = p.x + bx.left, py = p.y + bx.top;
    const cx = this.cx, cy = this.cy;
    const ang = Math.atan2(py - cy, px - cx) * 180 / Math.PI;
    this.hand.pose('pinch');
    this.hand.el.classList.add('on');
    // fingertips on the spot, wrist pointing away from the middle
    this.hand.place({ x: px, y: py, a: ang - 90 + 180 + (Math.random() - .5) * 8, s: this.hand.size * .9 });
  }
  show() { this.active = true; this.lastInput = 0; this.prev = performance.now(); this.layout(true); this.sculpted = -1; }
  hide() { this.active = false; this.cancelSculpt(); }
}
