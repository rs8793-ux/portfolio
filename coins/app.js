import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { COINS, faceSVG } from './coins.js';

history.scrollRestoration = 'manual';
/* ================= helpers ================= */
const $ = (s, r = document) => r.querySelector(s);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const pad = n => String(n).padStart(2, '0');
const PI = Math.PI, D = PI / 180;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const n = COINS.length;

function bezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = t => ((ax * t + bx) * t + cx) * t, sy = t => ((ay * t + by) * t + cy) * t, dx = t => (3 * ax * t + 2 * bx) * t + cx;
  return x => {
    if (x <= 0) return 0; if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) { const e = sx(t) - x, d = dx(t); if (Math.abs(e) < 1e-5 || Math.abs(d) < 1e-6) break; t -= e / d; }
    return sy(clamp(t, 0, 1));
  };
}
const E = {
  lin: t => t,
  p2in: t => t * t,
  p3out: t => 1 - Math.pow(1 - t, 3),
  p3inout: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  glide: bezier(.32, .72, 0, 1)
};

const tweens = new Set();
function tween({ d = .6, delay = 0, ease = E.p3out, update, done }) {
  if (RM) { d = Math.min(d, .2); delay = 0; }
  return new Promise(res => tweens.add({ t: -delay, d, ease, update, done, res }));
}
function stepTweens(dt) {
  for (const tw of tweens) {
    tw.t += dt; if (tw.t < 0) continue;
    const p = Math.min(1, tw.t / tw.d);
    tw.update?.(tw.ease(p), p);
    if (p >= 1) { tweens.delete(tw); tw.done?.(); tw.res(); }
  }
}
const sleep = s => new Promise(r => setTimeout(r, s * 1000));

/* ================= rolling digits ================= */
class Roller {
  constructor(el, tpl, dur = .6) {
    this.dur = RM ? .01 : dur; this.slots = [];
    el.textContent = ''; el.classList.add('roller');
    for (const ch of tpl) {
      if (ch === '0') {
        const d = document.createElement('span'); d.className = 'drum';
        const col = document.createElement('span'); col.className = 'col';
        col.innerHTML = Array.from({ length: 30 }, (_, k) => `<span>${k % 10}</span>`).join('');
        d.append(col); el.append(d); this.slots.push({ d, col, v: 0 });
      } else { const s = document.createElement('span'); s.className = 'sep'; s.textContent = ch; el.append(s); }
    }
  }
  set(str, { lead = 0, delay = 0 } = {}) {
    const digits = [...str].filter(c => /\d/.test(c)).map(Number);
    const m = this.slots.length;
    let leading = true;
    this.slots.forEach((s, k) => {
      const d = digits[k] ?? 0;
      if (leading && d === 0 && k < lead) s.d.classList.add('lead'); else { leading = false; s.d.classList.remove('lead'); }
      const base = s.v % 10;
      const t = s.v - base + (d >= base ? d : d + 10);
      if (t === s.v) return;
      const dl = delay + (m - 1 - k) * .05;
      s.col.style.transition = `transform ${this.dur}s cubic-bezier(.215,.61,.355,1) ${dl}s`;
      s.col.style.transform = `translateY(${-t * 100 / 30}%)`;
      s.v = t;
      clearTimeout(s.tm);
      s.tm = setTimeout(() => {
        if (s.v >= 10) {
          s.v %= 10; s.col.style.transition = 'none';
          s.col.style.transform = `translateY(${-s.v * 100 / 30}%)`; void s.col.offsetHeight;
        }
      }, (this.dur + dl) * 1000 + 60);
    });
  }
}

/* ================= grain ================= */
{
  const c = document.createElement('canvas'); c.width = c.height = 180;
  const x = c.getContext('2d'); const id = x.createImageData(180, 180);
  for (let i = 0; i < id.data.length; i += 4) { const v = 150 + Math.random() * 105; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
  x.putImageData(id, 0, 0);
  document.body.style.setProperty('--noise', `url(${c.toDataURL()})`);
}

/* ================= three setup ================= */
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0x000000, 0);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, .1, 100);
camera.position.set(0, 0, 4.4);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
scene.environmentIntensity = .85;

scene.add(new THREE.AmbientLight(0xffffff, .25));
const key = new THREE.DirectionalLight(0xfff9e8, 1.5); key.position.set(-3.5, 6, 6); scene.add(key);
const fill = new THREE.DirectionalLight(0xffffff, .3); fill.position.set(5, -2, 4); scene.add(fill);
const rim = new THREE.DirectionalLight(0x499ff5, .75); rim.position.set(0, 3, -6); scene.add(rim);

const root = new THREE.Group(); scene.add(root);
const detailRoot = new THREE.Group(); detailRoot.visible = false; scene.add(detailRoot);

let W = innerWidth, H = innerHeight, mob = W <= 991;
function resize() {
  W = innerWidth; H = innerHeight; mob = W <= 991;
  renderer.setSize(W, H, false);
  camera.aspect = W / H; camera.updateProjectionMatrix();
  rootPose = mob ? { x: -12 * D, y: 0, s: 1, si: 1.05 } : { x: -30 * D, y: -30 * D, s: 1.08, si: 1.45 };
  applyRoot();
}
let rootPose, introMix = 0;
function applyRoot() {
  const m = E.p3inout(introMix);
  root.rotation.set(lerp(rootPose.x, 0, m), lerp(rootPose.y, 0, m), 0);
  root.scale.setScalar(lerp(rootPose.s, rootPose.si, m));
}
addEventListener('resize', resize); resize();
const unitsPerPx = () => 2 * camera.position.z * Math.tan(camera.fov / 2 * D) / H;

/* ================= face textures ================= */
const N = 768, NR = 256;
const METALS = {
  silver: { base: [214, 211, 204], dark: [92, 88, 82], edge: 0xcfcac0, r: [.46, .2] },
  gold:   { base: [232, 184, 92], dark: [128, 86, 30], edge: 0xe0b45a, r: [.38, .16] },
  bronze: { base: [156, 108, 68], dark: [58, 40, 28], patina: [84, 128, 104], edge: 0x8a5e3a, r: [.66, .4] },
  nickel: { base: [202, 204, 202], dark: [104, 106, 106], edge: 0xc4c6c4, r: [.4, .18] }
};

function valueNoise(cell, seed) {
  const g = Math.ceil(N / cell) + 2, grid = new Float32Array(g * g);
  let s = seed;
  for (let i = 0; i < grid.length; i++) { s = (s * 16807) % 2147483647; grid[i] = s / 2147483647; }
  const out = new Float32Array(N * N);
  for (let y = 0; y < N; y++) {
    const gy = y / cell, y0 = gy | 0, fy = gy - y0, sy = fy * fy * (3 - 2 * fy);
    for (let x = 0; x < N; x++) {
      const gx = x / cell, x0 = gx | 0, fx = gx - x0, sx = fx * fx * (3 - 2 * fx);
      const a = grid[y0 * g + x0], b = grid[y0 * g + x0 + 1], c = grid[(y0 + 1) * g + x0], d = grid[(y0 + 1) * g + x0 + 1];
      out[y * N + x] = lerp(lerp(a, b, sx), lerp(c, d, sx), sy);
    }
  }
  return out;
}
function blurPass(a, b, r, stride, step) {
  const w = 2 * r + 1;
  for (let line = 0; line < N; line++) {
    const o = line * stride;
    let s = 0;
    for (let k = -r; k <= r; k++) s += a[o + clamp(k, 0, N - 1) * step];
    for (let x = 0; x < N; x++) {
      b[o + x * step] = s / w;
      s += a[o + Math.min(N - 1, x + r + 1) * step] - a[o + Math.max(0, x - r) * step];
    }
  }
}
function blur(src, r, passes = 2) {
  const a = Float32Array.from(src), b = new Float32Array(N * N);
  for (let p = 0; p < passes; p++) { blurPass(a, b, r, N, 1); blurPass(b, a, r, 1, N); }
  return a;
}
async function svgImage(svg) {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  const img = new Image(); img.src = url;
  await img.decode(); URL.revokeObjectURL(url);
  return img;
}
let NOISE;
async function buildFace(key, look, ancient) {
  const img = await svgImage(faceSVG(key));
  const cv = document.createElement('canvas'); cv.width = cv.height = N;
  const x = cv.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#000'; x.fillRect(0, 0, N, N); x.drawImage(img, 0, 0, N, N);
  const src = x.getImageData(0, 0, N, N).data;
  const raw = new Float32Array(N * N);
  for (let i = 0; i < raw.length; i++) raw[i] = src[i * 4] / 255;
  const hs = blur(raw, ancient ? 3 : 2), hl = blur(raw, 12);
  const Hh = new Float32Array(N * N);
  const g = ancient ? 1.8 : 1;
  for (let i = 0; i < Hh.length; i++) Hh[i] = .72 * hs[i] + .28 * hl[i] + (NOISE[0][i] - .5) * .025 * g + (NOISE[1][i] - .5) * .05 * g;

  const M = METALS[look];
  const ncv = document.createElement('canvas'); ncv.width = ncv.height = N;
  const ccv = document.createElement('canvas'); ccv.width = ccv.height = N;
  const nd = new ImageData(N, N), cd = new ImageData(N, N);
  const S = 5.5;
  for (let y = 0; y < N; y++) for (let xx = 0; xx < N; xx++) {
    const i = y * N + xx;
    const hx = Hh[y * N + Math.min(N - 1, xx + 1)] - Hh[y * N + Math.max(0, xx - 1)];
    const hy = Hh[Math.min(N - 1, y + 1) * N + xx] - Hh[Math.max(0, y - 1) * N + xx];
    let nx = -hx * S, ny = hy * S, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    nd.data[i * 4] = (nx * .5 + .5) * 255; nd.data[i * 4 + 1] = (ny * .5 + .5) * 255; nd.data[i * 4 + 2] = (nz * .5 + .5) * 255; nd.data[i * 4 + 3] = 255;
    const cav = clamp((hl[i] - hs[i]) * 2.6, 0, 1);
    const n1 = NOISE[0][i], n2 = NOISE[2][i];
    let shade = clamp(.8 + .2 * hs[i] - cav * 1.1 + (n1 - .5) * .1, 0, 1.08);
    let r = lerp(M.dark[0], M.base[0], shade), gg = lerp(M.dark[1], M.base[1], shade), b = lerp(M.dark[2], M.base[2], shade);
    if (M.patina) {
      const p = clamp(cav * 2.4 + (n2 - .55) * 1.6 + (1 - hs[i]) * .25 - .15, 0, 1) * .85;
      r = lerp(r, M.patina[0], p); gg = lerp(gg, M.patina[1], p); b = lerp(b, M.patina[2], p);
    } else if (ancient) {
      const t = clamp(cav * 1.6 + (n2 - .6), 0, 1) * .5; r *= 1 - t * .45; gg *= 1 - t * .5; b *= 1 - t * .55;
    }
    cd.data[i * 4] = r; cd.data[i * 4 + 1] = gg; cd.data[i * 4 + 2] = b; cd.data[i * 4 + 3] = 255;
  }
  ncv.getContext('2d').putImageData(nd, 0, 0);
  ccv.getContext('2d').putImageData(cd, 0, 0);
  // roughness, low resolution
  const rcv = document.createElement('canvas'); rcv.width = rcv.height = NR;
  const rd = new ImageData(NR, NR), f = N / NR;
  for (let y = 0; y < NR; y++) for (let xx = 0; xx < NR; xx++) {
    const i = (y * f | 0) * N + (xx * f | 0);
    const v = clamp(lerp(M.r[0], M.r[1], clamp(hs[i] * 1.2, 0, 1)) + (NOISE[2][i] - .5) * .18 + clamp((hl[i] - hs[i]) * 2, 0, 1) * .3, .08, 1) * 255;
    const o = (y * NR + xx) * 4; rd.data[o] = rd.data[o + 1] = rd.data[o + 2] = v; rd.data[o + 3] = 255;
  }
  rcv.getContext('2d').putImageData(rd, 0, 0);

  const map = new THREE.CanvasTexture(ccv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(ncv); normalMap.anisotropy = 8;
  const roughnessMap = new THREE.CanvasTexture(rcv);
  return { map, normalMap, roughnessMap, color: ccv, normal: ncv, lit: null };
}
/* a raking-light rendering of a face for the macro band */
function litImage(face) {
  if (face.lit) return face.lit;
  const nd = face.normal.getContext('2d').getImageData(0, 0, N, N).data;
  const cd = face.color.getContext('2d').getImageData(0, 0, N, N).data;
  const cv = document.createElement('canvas'); cv.width = cv.height = N;
  const x = cv.getContext('2d'); const out = x.createImageData(N, N);
  let lx = -.7, ly = .55, lz = .45; const ll = Math.hypot(lx, ly, lz); lx /= ll; ly /= ll; lz /= ll;
  let hx = lx, hy = ly, hz = lz + 1; const hl = Math.hypot(hx, hy, hz); hx /= hl; hy /= hl; hz /= hl;
  for (let i = 0; i < N * N; i++) {
    const nx = nd[i * 4] / 127.5 - 1, ny = nd[i * 4 + 1] / 127.5 - 1, nz = nd[i * 4 + 2] / 127.5 - 1;
    const df = Math.max(0, nx * lx + ny * ly + nz * lz), sp = Math.pow(Math.max(0, nx * hx + ny * hy + nz * hz), 30);
    const k = .18 + 1.15 * df;
    for (let c = 0; c < 3; c++) out.data[i * 4 + c] = cd[i * 4 + c] * k + 255 * .4 * sp;
    out.data[i * 4 + 3] = 255;
  }
  x.putImageData(out, 0, 0);
  return (face.lit = cv.toDataURL('image/jpeg', .84));
}

/* ================= coin meshes ================= */
const R_BASE = .62;
const radiusOf = c => R_BASE * (.84 + .16 * clamp((c.diameter - 18) / 21, 0, 1));
const thickOf = c => clamp(c.weight / (c.diameter * c.diameter) * 8, .1, .24);
const ANCIENT = new Set(['athenian-owl', 'ban-liang', 'caesar-elephant']);
const HOLE = { 'ban-liang': .19, 'kaiyuan-tongbao': .155 };
const hidden = new THREE.MeshBasicMaterial({ visible: false });

function coinShape(c) {
  const s = new THREE.Shape(); s.absarc(0, 0, 1, 0, PI * 2, false);
  const h = HOLE[c.slug];
  if (h) { const p = new THREE.Path(); p.moveTo(-h, -h); p.lineTo(-h, h); p.lineTo(h, h); p.lineTo(h, -h); p.closePath(); s.holes.push(p); }
  return s;
}
function buildParts(c, faces) {
  const t = thickOf(c), bt = .018;
  const shape = coinShape(c);
  const edge = new THREE.ExtrudeGeometry(shape, { depth: t - 2 * bt, bevelEnabled: true, bevelThickness: bt, bevelSize: bt, bevelSegments: 3, curveSegments: 96 });
  edge.translate(0, 0, -(t - 2 * bt) / 2);
  const face = new THREE.ShapeGeometry(shape, 96);
  const uv = face.attributes.uv, pos = face.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) * .5 + .5, pos.getY(i) * .5 + .5);
  const front = face.clone().translate(0, 0, t / 2 + .0006);
  const back = face.clone().rotateY(PI).translate(0, 0, -t / 2 - .0006);
  const M = METALS[c.look];
  const edgeMat = new THREE.MeshPhysicalMaterial({ color: M.edge, metalness: 1, roughness: M.r[0] - .06 });
  const fm = f => new THREE.MeshPhysicalMaterial({ map: f.map, normalMap: f.normalMap, roughnessMap: f.roughnessMap, roughness: 1, metalness: 1 });
  return { edge, front, back, mats: [[hidden, edgeMat], fm(faces[0]), fm(faces[1])] };
}
function coinMesh(parts, i) {
  const g = new THREE.Group();
  const e = new THREE.Mesh(parts.edge, parts.mats[0]);
  const f = new THREE.Mesh(parts.front, parts.mats[1]);
  const b = new THREE.Mesh(parts.back, parts.mats[2]);
  e.userData.i = f.userData.i = b.userData.i = i;
  g.add(e, f, b);
  return g;
}

/* ================= state ================= */
const G = []; // gallery coins
const FACES = [];
const DM = []; // detail meshes
let L = 0, T = 0, vel = 0, cev = 0, prevL = 0;
let state = 'loading', busy = false, pendingRoute = false, ready = false, snap = false;
let shown = -1;
const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

/* ================= overlay ================= */
const nav = $('#nav');
const yearR = new Roller($('#cYear'), '0000');
const wR = new Roller($('#cW'), '00.0');
const dR = new Roller($('#cD'), '00.0');
const WORDS = ['Striking', 'Annealing', 'Milling', 'Engraving', 'Weighing', 'Polishing'];
let statusAt = 0;
function statusOn() { $('#statusWord').textContent = WORDS[(Math.random() * WORDS.length) | 0]; nav.classList.add('loading'); statusAt = performance.now(); }
async function statusOff() { await sleep(Math.max(0, 1600 - (performance.now() - statusAt)) / 1000); nav.classList.remove('loading'); }

function updateInfo(i, force) {
  if (i === shown && !force) return;
  shown = i; const c = COINS[i];
  $('#gIndex').textContent = `Coin ${pad(i + 1)} of ${pad(n)}`;
  const a = $('#gTitle'); a.href = `#/${c.slug}`;
  const s = document.createElement('span'); s.className = 't-in'; s.textContent = c.name; a.replaceChildren(s);
  $('#gSub').textContent = c.sub; $('#gBy').textContent = c.authority; $('#gDate').textContent = c.date; $('#gMetal').textContent = c.metal;
  yearR.set(String(c.year).padStart(4, '0'), { lead: 3 });
  const era = $('#cEra'); if (era.textContent !== c.era) { const e = document.createElement('span'); e.textContent = c.era; era.replaceChildren(e); }
  wR.set(c.weight.toFixed(1).padStart(4, '0'), { lead: 1 });
  dR.set(c.diameter.toFixed(1).padStart(4, '0'), { lead: 1 });
  document.querySelectorAll('#idxList button').forEach((b, k) => b.setAttribute('aria-current', k === i));
}

/* index dropdown */
$('#idxCount').textContent = `(${n})`;
$('#idxList').innerHTML = COINS.map((c, k) => `<li><button data-k="${k}"><span class="no">${pad(k + 1)}</span><span class="nm">${c.name}</span><span class="yr">${c.year} ${c.era}</span></button></li>`).join('');
const idxBtn = $('#idxBtn'), idx = $('#index');
function toggleIndex(open = !idx.classList.contains('open')) { idx.classList.toggle('open', open); idxBtn.setAttribute('aria-expanded', open); }
idxBtn.addEventListener('click', () => toggleIndex());
$('#idxList').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; toggleIndex(false); location.hash = `#/${COINS[+b.dataset.k].slug}`; });
addEventListener('keydown', e => { if (e.key === 'Escape' && idx.classList.contains('open')) { toggleIndex(false); idxBtn.focus(); } });
addEventListener('pointerdown', e => { if (idx.classList.contains('open') && !e.target.closest('#index,#idxBtn')) toggleIndex(false); });

/* ================= gallery layout ================= */
const tmpV = new THREE.Vector3();
function layoutGallery(dt, time) {
  applyRoot();
  if (state === 'intro') {
    introVel = lerp(introVel, Math.sign(introVel || 1) * .6, 1 - Math.exp(-1.1 * dt)); // fast spin eases back to a slow idle turn
    if (Math.abs(introVel) > 3 && !idrag) { introTravel += Math.abs(introVel) * dt; checkIntro(); }
  }
  if (!drag || drag.mode !== 'scrub') {
    if (!drag) { vel += (T - L) * 90.25 * dt; vel *= Math.exp(-12 * dt); L += vel * dt; }
  }
  // rubber band at the ends
  const Ce = clamp((L - prevL) / Math.max(dt, 1e-4), -40, 40); prevL = L;
  cev = lerp(cev, Ce, 1 - Math.exp(-(Math.abs(Ce) > Math.abs(cev) ? 14 : 6) * dt));
  const lean = clamp(Math.sign(cev) * Math.sqrt(Math.abs(cev)) * .055, -.3, .3);
  const bank = -lean * .32, dip = Math.min(.09, Math.abs(cev) * .014);
  pointer.x = lerp(pointer.x, pointer.tx, 1 - Math.exp(-6 * dt)); pointer.y = lerp(pointer.y, pointer.ty, 1 - Math.exp(-6 * dt));
  const visW = 2 * camera.position.z * Math.tan(20 * D) * camera.aspect;
  const mobK = Math.min(1, .72 * visW / (2 * R_BASE * 1.5));

  for (const c of G) {
    const m = c.i - L, am = Math.abs(m), w = Math.max(0, 1 - am);
    let tx, ty, tz, ry, rz, s;
    if (mob) {
      const k = Math.min(am, 2.5);
      tx = m * 1.15 * mobK; ty = -k * .5 * mobK + .1 - dip; tz = -k * .5; ry = -m * .3 + lean; rz = bank;
      s = lerp(1.5, .6, Math.min(1, am)) * mobK;
    } else {
      const th = .35 * m;
      tx = Math.sin(th) * 2.3 * 2.4; tz = (1 - Math.cos(th)) * 2.4; ty = .06 * w - dip;
      ry = -th + lean; rz = bank; s = Math.max(.8, 1 - am * .12);
    }
    const fo = c.o * (2 - c.o);
    tz -= (1 - fo) * 2.2;
    const k = snap ? 1 : Math.min(1, dt * clamp(11 - am * 1.15, 6.5, 15));
    c.pivot.position.lerp(tmpV.set(tx, ty, tz), k);
    c.pivot.rotation.y = lerp(c.pivot.rotation.y, ry, k);
    c.pivot.rotation.z = lerp(c.pivot.rotation.z, rz, k);
    const sc = c.R * s * fo * c.k;
    c.pivot.scale.setScalar(snap ? sc : lerp(c.pivot.scale.x, sc, k));
    c.pivot.visible = c.o > .02 && c.k > .003;

    // flip spring
    if (state === 'intro' && c === introC) { if (!idrag) c.spin += introVel * dt; }
    else if (!(drag && drag.mode === 'spin' && drag.c === c)) { c.sv += (c.st - c.spin) * 70 * dt; c.sv *= Math.exp(-11 * dt); c.spin += c.sv * dt; }
    const sway = RM ? 0 : Math.sin(time * .7 + c.i) * .045;
    c.spinG.rotation.set(-pointer.y * .21 * w, c.spin + c.edge + (pointer.x * .21 + sway) * w, 0);
  }
  snap = false;
  if (state === 'gallery') updateInfo(clamp(Math.round(drag && drag.mode === 'scrub' ? L : T), 0, n - 1));
}
const step = d => { T = clamp(T + d, 0, n - 1); };
const active = () => G[clamp(Math.round(T), 0, n - 1)];
const flipActive = (dir = 1) => { const c = active(); if (c) c.st += PI * dir; };

/* ================= gallery input ================= */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick(e) {
  ndc.set(e.clientX / W * 2 - 1, -(e.clientY / H) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hits = ray.intersectObjects(G.filter(c => c.pivot.visible).map(c => c.pivot), true);
  return hits.length ? hits[0].object.userData.i : -1;
}
let drag = null;
const interactive = t => t.closest('a,button,#index,.nav');
addEventListener('pointerdown', e => {
  pointer.tx = e.clientX / W * 2 - 1; pointer.ty = e.clientY / H * 2 - 1;
  if (state === 'intro' && e.button === 0 && !interactive(e.target)) { idrag = { id: e.pointerId, lx: e.clientX, ly: e.clientY, lt: performance.now(), v: 0 }; return; }
  if (state !== 'gallery' || busy || e.button !== 0 || interactive(e.target)) return;
  const hit = pick(e);
  const a = active();
  drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, lx: e.clientX, lt: performance.now(), v: 0, moved: false, hit,
    mode: hit === a.i && Math.abs(T - L) < .35 ? 'spin' : 'scrub', L0: L, c: a, s0: a.spin };
  document.body.style.cursor = 'grabbing';
});
addEventListener('pointermove', e => {
  pointer.tx = e.clientX / W * 2 - 1; pointer.ty = e.clientY / H * 2 - 1;
  if (state === 'gallery' && !drag && ready) document.body.style.cursor = interactive(e.target) ? '' : pick(e) >= 0 ? 'pointer' : 'grab';
  if (idrag && e.pointerId === idrag.id) {
    const now = performance.now(), d = (e.clientX - idrag.lx) - (e.clientY - idrag.ly);
    introC.spin += d * .012; idrag.v = lerp(idrag.v, d * .012 / Math.max(.001, (now - idrag.lt) / 1000), .5);
    introTravel += Math.abs(d * .012);
    idrag.lx = e.clientX; idrag.ly = e.clientY; idrag.lt = now; return;
  }
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x0;
  if (!drag.moved && Math.hypot(dx, e.clientY - drag.y0) > 6) drag.moved = true;
  const now = performance.now(), dtt = Math.max(1, now - drag.lt);
  drag.v = lerp(drag.v, (e.clientX - drag.lx) / dtt * 1000, .5); drag.lx = e.clientX; drag.lt = now;
  if (!drag.moved) return;
  if (drag.mode === 'scrub') {
    let l = drag.L0 - dx / W * 5.7;
    if (l < 0) l = -Math.pow(-l, .7) * .5; if (l > n - 1) l = n - 1 + Math.pow(l - n + 1, .7) * .5;
    L = l; T = clamp(Math.round(L), 0, n - 1); vel = 0;
  } else {
    drag.c.spin = drag.s0 + dx * .0075; drag.c.sv = 0;
  }
});
function endDrag(e) {
  if (idrag && (!e || e.pointerId === idrag.id)) { introVel = clamp(idrag.v * 1.4, -55, 55); idrag = null; checkIntro(); return; }
  if (!drag || (e && e.pointerId !== drag.id)) return;
  const d = drag; drag = null; document.body.style.cursor = '';
  if (!d.moved) {
    if (d.hit >= 0) {
      if (d.hit === Math.round(T) && Math.abs(T - L) < .35) location.hash = `#/${COINS[d.hit].slug}`;
      else T = d.hit;
    }
    return;
  }
  if (d.mode === 'scrub') {
    const v = -d.v / W * 5.7; // index / s
    T = clamp(Math.round(L + v * .22), 0, n - 1); vel = v * .6;
  } else {
    const vs = d.v * .0075;
    d.c.st = Math.round((d.c.spin + vs * .16) / PI) * PI; d.c.sv = vs * .5;
  }
}
addEventListener('pointerup', endDrag);
addEventListener('pointercancel', endDrag);

let wheelLock = false, wheelTimer = 0, wheelAt = 0, wheelMag = 0;
addEventListener('wheel', e => {
  if (state === 'detail') return onDetailWheel(e);
  e.preventDefault();
  if (state === 'intro') { introKick(Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY); return; }
  if (state !== 'gallery' || busy) return;
  const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
  const mag = Math.abs(d), now = performance.now();
  if (wheelLock && now - wheelAt > 510 && mag > wheelMag * 1.6 && mag > 8) wheelLock = false; // a fresh push mid-gesture
  wheelMag = mag;
  clearTimeout(wheelTimer); wheelTimer = setTimeout(() => { wheelLock = false; wheelMag = 0; }, 170);
  if (wheelLock || mag < 2) return;
  wheelLock = true; wheelAt = now; step(Math.sign(d));
}, { passive: false });

addEventListener('keydown', e => {
  if (state === 'intro' && [' ', 'Enter', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(e.key) && !e.target.closest('button,a')) { e.preventDefault(); introKick(['ArrowLeft', 'ArrowUp'].includes(e.key) ? -120 : 120); return; }
  if (state !== 'gallery' || busy || e.target.closest('input,textarea')) return;
  if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(e.key)) { e.preventDefault(); step(1); }
  else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); step(-1); }
  else if (e.key === 'Home') step(-n); else if (e.key === 'End') step(n);
  else if (e.key === ' ' && !e.target.closest('button,a')) { e.preventDefault(); flipActive(); }
  else if (e.key === 'Enter' && !e.target.closest('button,a')) location.hash = `#/${COINS[Math.round(T)].slug}`;
});
$('#prevBtn').addEventListener('click', () => step(-1));
$('#nextBtn').addEventListener('click', () => step(1));

/* ================= detail ================= */
const detail = $('#detail');
let heroI = 0, heroSpin = 0, heroSt = 0, heroSv = 0, heroK = 0, heroEdge = PI / 2, heroFace = -1;
let nextSpin = 0, nextSv = 0, push = 0, pushIdle = 0, lastScroll = 0;
const hero = { holder: new THREE.Group(), spinG: new THREE.Group() };
const nxt = { holder: new THREE.Group(), spinG: new THREE.Group() };
hero.holder.add(hero.spinG); nxt.holder.add(nxt.spinG); detailRoot.add(hero.holder, nxt.holder);
let hdrag = null;
const PUSH = 900;
let openedAt = 0;

function renderDetail(i) {
  const c = COINS[i], nx = COINS[(i + 1) % n];
  const rows = [['Date', c.date], ['Struck by', `${c.authority}, ${c.place}`], ['Metal', c.metal], ['Denomination', c.denom], ['Weight', `${c.weight} g`], ['Diameter', `${c.diameter} mm`]];
  const words = c.motto;
  const lines = Array.from({ length: 5 }, (_, li) => {
    const ws = words.map((w, k) => ({ w, k })).filter(o => Math.min(4, Math.floor(o.k * 5 / Math.max(words.length, 1)) + (words.length < 3 ? 2 : 0)) === li);
    return `<div>${ws.map(o => `<span class="word" style="left:${(6 + (o.k * 31 + li * 9) % 52)}%">${o.w}</span>`).join('')}</div>`;
  }).join('');
  detail.innerHTML = `
  <header class="d-head">
    <p class="label">Coin ${pad(i + 1)} of ${pad(n)}</p>
    <h1 class="d-title">${c.name}</h1>
    <p class="d-credit">${c.sub}. Struck by ${c.authority}, ${c.place}.</p>
  </header>
  <div class="d-plate">
    <span class="cross a" aria-hidden="true">+</span><span class="cross b" aria-hidden="true">+</span><span class="cross c" aria-hidden="true">+</span><span class="cross d" aria-hidden="true">+</span>
    <div class="anchor" id="plate" role="img" aria-label="${c.name}. Drag sideways to turn it over."></div>
  </div>
  <p class="plate-cap" aria-live="polite"><span class="label" id="sideLabel">Obverse</span><span id="sideText">${c.sides[0]}</span></p>
  <dl class="rows d-rows">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
  <div class="d-ctas"><button class="cta" id="flipBtn">Turn it over</button><a class="cta" href="#/">Back to the cabinet</a></div>
  <section class="d-macro" aria-label="Close-up of the obverse">
    <div class="macro-img" style="background-image:url(${litImage(FACES[i][0])})"></div>
    <div class="macro-lines" aria-hidden="true">${lines}</div>
    <p class="macro-cap label">Obverse, close up</p>
  </section>
  <section class="d-story">
    <p class="lead-p">${c.story[0]}</p>
    <div class="story-r">
      ${c.story.slice(1).map(p => `<p>${p}</p>`).join('')}
      <dl class="rows sides"><div><dt>Obverse</dt><dd>${c.sides[0]}</dd></div><div><dt>Reverse</dt><dd>${c.sides[1]}</dd></div></dl>
    </div>
  </section>
  <section class="d-next">
    <p class="label">Next coin</p>
    <a class="next-title" href="#/${nx.slug}">${nx.name}</a>
    <p class="d-credit">${nx.date}</p>
    <div class="anchor next-anchor" id="nextAnchor" aria-hidden="true"></div>
    <p class="push label"><span>Keep scrolling to open it</span><span class="bar"><i></i></span></p>
  </section>`;
  heroI = i; heroSpin = heroSt = heroSv = 0; heroFace = 0; push = 0; nextSpin = 0; nextSv = 0;
  hero.spinG.clear(); hero.spinG.add(DM[i]);
  nxt.spinG.clear(); nxt.spinG.add(DM[(i + 1) % n].clone());
  $('#flipBtn').addEventListener('click', () => { heroSt += PI; });
  $('#nextAnchor').addEventListener('click', () => { location.hash = `#/${nx.slug}`; });
  const plate = $('#plate');
  plate.addEventListener('pointerdown', e => { hdrag = { id: e.pointerId, x0: e.clientX, s0: heroSpin, lx: e.clientX, lt: performance.now(), v: 0 }; plate.setPointerCapture(e.pointerId); });
  plate.addEventListener('pointermove', e => {
    if (!hdrag || e.pointerId !== hdrag.id) return;
    const now = performance.now(); hdrag.v = lerp(hdrag.v, (e.clientX - hdrag.lx) / Math.max(1, now - hdrag.lt) * 1000, .5); hdrag.lx = e.clientX; hdrag.lt = now;
    heroSpin = hdrag.s0 + (e.clientX - hdrag.x0) * .0075; heroSv = 0;
  });
  const up = e => { if (!hdrag || e.pointerId !== hdrag.id) return; const vs = hdrag.v * .0075; heroSt = Math.round((heroSpin + vs * .16) / PI) * PI; heroSv = vs * .5; hdrag = null; };
  plate.addEventListener('pointerup', up); plate.addEventListener('pointercancel', up);
  document.title = `${c.name}: Numisma`;
  lastScroll = scrollY; openedAt = performance.now();
}

function place(holder, el, k) {
  const r = el.getBoundingClientRect();
  if (r.bottom < -r.height || r.top > H + r.height) { holder.visible = false; return r; }
  holder.visible = k > .003;
  const u = unitsPerPx();
  holder.position.set((r.left + r.width / 2 - W / 2) * u, -(r.top + r.height / 2 - H / 2) * u, 0);
  holder.scale.setScalar(r.width / 2 * u * .9 * k);
  return r;
}
function layoutDetail(dt, time) {
  pointer.x = lerp(pointer.x, pointer.tx, 1 - Math.exp(-6 * dt)); pointer.y = lerp(pointer.y, pointer.ty, 1 - Math.exp(-6 * dt));
  const plate = $('#plate'), na = $('#nextAnchor');
  if (!plate) return;
  if (!hdrag) { heroSv += (heroSt - heroSpin) * 70 * dt; heroSv *= Math.exp(-11 * dt); heroSpin += heroSv * dt; }
  place(hero.holder, plate, heroK);
  const sway = RM ? 0 : Math.sin(time * .6) * .05;
  hero.spinG.rotation.set(-pointer.y * .18, heroSpin + heroEdge + pointer.x * .22 + sway, 0);
  const face = ((Math.round(heroSpin / PI) % 2) + 2) % 2;
  if (face !== heroFace) {
    heroFace = face; const c = COINS[heroI];
    $('#sideLabel').textContent = face ? 'Reverse' : 'Obverse'; $('#sideText').textContent = c.sides[face];
  }
  // next coin: spins with scroll velocity, rises with the push
  const sy = scrollY, ds = sy - lastScroll; lastScroll = sy;
  nextSv += ds * .02; nextSv *= Math.exp(-2.2 * dt); nextSpin += (nextSv + .25) * dt;
  pushIdle += dt; if (pushIdle > .25) push = Math.max(0, push - PUSH * 1.4 * dt);
  detail.style.setProperty('--push', (push / PUSH).toFixed(3));
  place(nxt.holder, na, 1);
  nxt.spinG.rotation.set(-.35, nextSpin, 0);
  const mi = detail.querySelector('.macro-img');
  const mr = mi?.parentElement.getBoundingClientRect();
  nav.classList.toggle('on-dark', !!mr && mr.top < 50 && mr.bottom > 50);
  if (mi) { const r = mr; mi.style.setProperty('--py', `${(r.top + r.height / 2 - H / 2) * -.18}px`); }
}
function atBottom() { return scrollY + innerHeight >= document.documentElement.scrollHeight - 4; }
function addPush(d) {
  if (busy || performance.now() - openedAt < 1200) return;
  pushIdle = 0; push = clamp(push + d, 0, PUSH);
  if (push >= PUSH) { push = 0; location.hash = `#/${COINS[(heroI + 1) % n].slug}`; }
}
function onDetailWheel(e) { if (e.deltaY > 0 && atBottom()) addPush(e.deltaY); }
let ty0 = 0;
addEventListener('touchstart', e => { ty0 = e.touches[0].clientY; }, { passive: true });
addEventListener('touchmove', e => {
  if (state !== 'detail') return;
  const y = e.touches[0].clientY, d = ty0 - y; ty0 = y;
  if (d > 0 && atBottom()) addPush(d * 2.2);
}, { passive: true });
addEventListener('keydown', e => { if (state === 'detail' && e.key === 'Escape' && !idx.classList.contains('open')) location.hash = '#/'; });

/* ================= transitions ================= */
async function openCoin(i) {
  busy = true; state = 'leaving'; statusOn(); toggleIndex(false);
  document.body.classList.add('is-leaving');
  const a = G[i];
  G.forEach(c => { if (c !== a) { const m = Math.abs(c.i - i); tween({ d: .55, delay: Math.min(m, 4) / 4 * .45, ease: E.p2in, update: e => { c.o = 1 - e; } }); } });
  await tween({ d: .8, ease: E.p2in, update: e => { a.k = 1 - e * .999; a.edge = E.p3inout(e) * PI / 2; } });
  await sleep(Math.max(0, 1250 - (performance.now() - statusAt)) / 1000);
  renderDetail(i);
  root.visible = false; detailRoot.visible = true;
  document.body.classList.remove('is-gallery', 'is-leaving'); document.body.classList.add('is-detail');
  detail.hidden = false; scrollTo({ top: 0, behavior: 'instant' });
  heroK = .001; heroEdge = PI / 2;
  requestAnimationFrame(() => detail.classList.add('on'));
  state = 'detail';
  tween({ d: 1.05, ease: E.p3out, update: e => { heroK = Math.max(.001, e); heroEdge = (1 - e) * PI / 2; } });
  await statusOff();
  $('.d-title')?.focus?.();
  done();
}
async function swapDetail(i) {
  busy = true; statusOn();
  detail.classList.remove('on');
  await tween({ d: .45, ease: E.p2in, update: e => { heroK = 1 - e * .999; heroEdge = e * PI / 2; } });
  await sleep(Math.max(0, 900 - (performance.now() - statusAt)) / 1000);
  renderDetail(i); scrollTo({ top: 0, behavior: 'instant' }); lastScroll = 0;
  heroK = .001; heroEdge = PI / 2;
  requestAnimationFrame(() => detail.classList.add('on'));
  tween({ d: 1.05, ease: E.p3out, update: e => { heroK = Math.max(.001, e); heroEdge = (1 - e) * PI / 2; } });
  await statusOff();
  done();
}
async function closeDetail() {
  busy = true; statusOn();
  detail.classList.remove('on');
  await tween({ d: .4, ease: E.p2in, update: e => { heroK = 1 - e * .999; heroEdge = e * PI / 2; } });
  detail.hidden = true; detail.innerHTML = ''; nav.classList.remove('on-dark'); detailRoot.visible = false;
  document.body.classList.remove('is-detail'); document.body.classList.add('is-gallery');
  scrollTo({ top: 0, behavior: 'instant' });
  document.title = 'Numisma: a cabinet of coins';
  const i = heroI; L = T = prevL = i; vel = 0; cev = 0;
  G.forEach(c => { c.o = c === G[i] ? 1 : 0; c.k = 1; c.edge = 0; c.spin = c.st = Math.round(c.spin / PI) * PI; c.sv = 0; });
  const a = G[i]; a.k = .001; a.edge = PI / 2;
  snap = true; root.visible = true; state = 'gallery'; updateInfo(i, true);
  G.forEach(c => { if (c !== a) { const m = Math.abs(c.i - i); tween({ d: .7, delay: .15 + Math.min(m, 4) / 4 * .45, ease: E.p3out, update: e => { c.o = e; } }); } });
  tween({ d: 1.05, ease: E.p3out, update: e => { a.k = Math.max(.001, e); a.edge = (1 - e) * PI / 2; } });
  await statusOff();
  done();
}
function done() { busy = false; if (pendingRoute) { pendingRoute = false; route(); } }

function route() {
  if (!ready) return;
  if (state === 'intro') { pendingRoute = true; enterGallery(); return; }
  if (busy) { pendingRoute = true; return; }
  const slug = location.hash.replace(/^#\/?/, '');
  const i = COINS.findIndex(c => c.slug === slug);
  if (i < 0) { if (state === 'detail') closeDetail(); return; }
  if (state === 'gallery') {
    if (Math.round(L) !== i || Math.abs(T - L) > .05) { T = i; busy = true; setTimeout(() => { busy = false; openCoin(i); }, 560); }
    else openCoin(i);
  } else if (state === 'detail' && i !== heroI) swapDetail(i);
}
addEventListener('hashchange', route);


/* ================= loop ================= */
let last = performance.now();
renderer.setAnimationLoop(now => {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  stepTweens(dt);
  if (state === 'gallery' || state === 'leaving' || state === 'loading' || state === 'intro') layoutGallery(dt, now / 1000);
  else if (state === 'detail') layoutDetail(dt, now / 1000);
  renderer.render(scene, camera);
});

/* ================= boot ================= */
/* ================= intro: one coin, scroll spins it ================= */
let introC = null, introVel = 0, introTravel = 0, idrag = null;
const INTRO_TURNS = 6 * 2 * PI;
function introKick(d) {
  if (state !== 'intro') return;
  const kick = clamp(d, -160, 160) * .028;
  introVel = clamp(introVel + kick, -60, 60);
}
function checkIntro() { if (state === 'intro' && introTravel > INTRO_TURNS) enterGallery(); }
async function enterGallery() {
  if (state !== 'intro') return;
  state = 'gallery'; busy = true; idrag = null;
  const a = introC, i = a.i;
  // let the fast spin run out onto the obverse
  a.st = Math.ceil(a.spin / (2 * PI) + .5) * 2 * PI; a.sv = clamp(introVel, -30, 30) * .5;
  document.body.classList.remove('is-intro', 'intro-ready');
  updateInfo(i, true);
  G.forEach(c => { if (c !== a) { const m = Math.abs(c.i - i); tween({ d: .8, delay: .35 + m * .08, ease: E.p3out, update: e => { c.o = e; } }); } });
  await tween({ d: 1.2, ease: E.glide, update: e => { introMix = 1 - e; } });
  done();
}

async function boot() {
  const t0 = performance.now();
  const build = (async () => {
    await document.fonts.ready;
    NOISE = [valueNoise(5, 11), valueNoise(38, 29), valueNoise(150, 7)];
    for (let i = 0; i < n; i++) {
      const c = COINS[i], anc = ANCIENT.has(c.slug);
      const pair = [];
      for (const f of c.faces) { await new Promise(requestAnimationFrame); pair.push(await buildFace(f, c.look, anc)); }
      FACES[i] = pair;
      const parts = buildParts(c, pair);
      const pivot = new THREE.Group(), spinG = new THREE.Group();
      pivot.add(spinG); spinG.add(coinMesh(parts, i)); root.add(pivot);
      pivot.scale.setScalar(.001);
      G.push({ i, pivot, spinG, R: radiusOf(c), o: 0, k: 1, edge: 0, spin: 0, st: 0, sv: 0 });
      DM[i] = coinMesh(parts, i);
    }
    G.forEach(c => renderer.initTexture?.(c.pivot.children[0].children[0].children[1].material.map));
  })();
  await build;
  await sleep(Math.max(0, (RM ? 200 : 900) - (performance.now() - t0)) / 1000);
  $('#loader').classList.add('out');
  setTimeout(() => $('#loader').remove(), 1400);

  const slug = location.hash.replace(/^#\/?/, '');
  const start = Math.max(0, COINS.findIndex(c => c.slug === slug));
  L = T = prevL = start; snap = true;
  const a = G[start]; a.k = .001; a.edge = PI / 2; a.o = 1;
  if (!slug) {
    // intro: just this coin, straight on; scrolling spins it, enough spin opens the cabinet
    introC = a; introMix = 1; introVel = .6; state = 'intro'; document.body.classList.add('is-intro', 'intro-ready');
    ready = true;
    await tween({ d: 1.2, delay: .35, ease: E.p3out, update: e => { a.k = Math.max(.001, e); a.edge = (1 - e) * PI / 2; } });
    return;
  }
  document.body.classList.remove('is-intro');
  updateInfo(start, true);
  state = 'gallery';
  G.forEach(c => { if (c !== a) { const m = Math.abs(c.i - start); tween({ d: .8, delay: .45 + m * .08, ease: E.p3out, update: e => { c.o = e; } }); } });
  await tween({ d: 1.2, delay: .35, ease: E.p3out, update: e => { a.k = Math.max(.001, e); a.edge = (1 - e) * PI / 2; } });
  ready = true;
  if (slug) route();
}
boot();
