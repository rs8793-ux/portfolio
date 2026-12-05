import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { OBJECTS, STATION } from './data.js';
import { propagate, lookAngles, groundTrack, fmt, RE } from './orbit.js';
import { makeImagery, PALETTES } from './imagery.js';
import { makeMaterials, buildModel } from './models.js';
import { createBurst } from './burst.js';

const $ = (id) => document.getElementById(id);
const SVGNS = 'http://www.w3.org/2000/svg';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rand = (a, b) => a + Math.random() * (b - a);
const D = Math.PI / 180;

let W = innerWidth, H = innerHeight;
const isNarrow = () => W < 761;

// ── renderer, scene ─────────────────────────────────────────
const canvas = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(W, H, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 400);
camera.position.set(0, 0, 10);

const sun = new THREE.DirectionalLight(0xffffff, 2.8);
sun.position.set(7, 6, 9);
const rim = new THREE.DirectionalLight(0xaab8ff, 0.7);
rim.position.set(-9, -4, -6);
scene.add(sun, rim, new THREE.AmbientLight(0xffffff, 0.08));
const flash = new THREE.PointLight(0xffffff, 0, 9, 1.6);
scene.add(flash);

// Stars: the black is space, so it gets a few thousand faint points.
{
  const n = 2600, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) {
    const v = new THREE.Vector3().randomDirection().multiplyScalar(rand(150, 300));
    pos.set([v.x, v.y, v.z], k * 3);
    const b = Math.pow(Math.random(), 3) * 0.9 + 0.1;
    col.set([b, b, b * 1.04], k * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, fog: false })));
}

// ── post: bloom only (no glitch passes) ──
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.32, 0.4, 0.9);
composer.addPass(bloom);

composer.addPass(new OutputPass());

// ── objects ─────────────────────────────────────────────────
const M = makeMaterials();
// The field is one tightly packed block of objects in front of the camera.
// Scrolling moves it toward you, so you fly through the gaps; objects that
// pass behind the camera re-enter at the far end, hidden by black fog.
const CAMZ = 10;
const dims = () => (isNarrow() ? { X: 2.1, Y: 3.9, L: 15 } : { X: 4.1, Y: 2.7, L: 15 });
const sizeK = () => (isNarrow() ? 0.62 : 1);
const fly = { d: 0 };
const slotV = new THREE.Vector3();
function slot(e) {
  const { L } = dims();
  const rel = (((e.h.z + fly.d) % L) + L) % L;
  return slotV.set(e.h.x, e.h.y, CAMZ + 1.2 - L + rel);
}
function pack() {
  const { X, Y, L } = dims();
  for (const e of entries) {
    e.r = e.base * sizeK();
    e.h = { x: rand(-X, X), y: rand(-Y, Y), z: rand(0, L) };
  }
  const gap = 0.12;
  for (let it = 0; it < 260; it++) {
    for (let i = 0; i < entries.length; i++) {
      const a = entries[i].h, ra = entries[i].r;
      for (let j = i + 1; j < entries.length; j++) {
        const b = entries[j].h, rb = entries[j].r;
        let dz = b.z - a.z; dz -= Math.round(dz / L) * L;
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy, dz) || 1e-3, m = ra + rb + gap;
        if (d < m) {
          const f = (m - d) / 2 / d;
          a.x -= dx * f; a.y -= dy * f; a.z -= dz * f;
          b.x += dx * f; b.y += dy * f; b.z += dz * f;
        }
      }
    }
    for (const e of entries) {
      const h = e.h;
      h.x = Math.max(-X, Math.min(X, h.x));
      h.y = Math.max(-Y, Math.min(Y, h.y));
      h.z = ((h.z % L) + L) % L;
      // keep a narrow lane open along the line of sight so the camera never hits anything
      const q = Math.hypot(h.x, h.y), need = e.r + 0.25;
      if (q < need) {
        const ang = q < 1e-3 ? rand(0, 6.28) : Math.atan2(h.y, h.x);
        h.x = Math.cos(ang) * need; h.y = Math.sin(ang) * need;
      }
    }
  }
}
const pickables = [];
const entries = OBJECTS.map((o, k) => {
  let raw = null, tex = null;
  if (o.kind === 'sat') {
    raw = makeImagery(o.palette, k * 7 + 3, 256);
    const wc = document.createElement('canvas');
    wc.width = wc.height = 256;
    const g = wc.getContext('2d');
    g.drawImage(raw, 0, 0);
    g.fillStyle = 'rgba(0,0,0,.55)';
    for (let s = 0; s <= 8; s++) { g.fillRect(s * 32 - 1, 0, 2, 256); g.fillRect(0, s * 32 - 1, 256, 2); }
    tex = new THREE.CanvasTexture(wc);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
  }
  const group = buildModel(o, M, tex, k + 1);
  const e = {
    o, k, raw, group,
    accent: o.palette ? PALETTES[o.palette].accent : '#ecece7',
    spin: new THREE.Vector3(rand(-0.25, 0.25), rand(-0.3, 0.3), rand(-0.18, 0.18)),
    base: 1.55 * o.size * rand(0.92, 1.1),
    h: null, r: 1,
    returning: false,
    screen: { x: 0, y: 0, ok: false },
  };
  group.rotation.set(rand(0, 6), rand(0, 6), rand(0, 6));
  group.scale.setScalar(e.base * sizeK());
  group.traverse((m) => { if (m.isMesh) { m.userData.e = e; pickables.push(m); } });
  scene.add(group);
  return e;
});
pack();
for (const e of entries) e.group.position.copy(slot(e));
scene.fog = new THREE.Fog(0x000000, 7, 17.5);

// ── state ───────────────────────────────────────────────────
const field = { v: reduce ? 0 : 9, target: reduce ? 0 : 0.5, kick: 0 };
const WARPS = [[1, 'Real time'], [60, 'Time ×60'], [600, 'Time ×600']];
let warpI = 0;
let simT = Date.now();
let locked = null, hovered = null;
const mouse = { x: W / 2, y: H / 2, rx: W / 2, ry: H / 2, in: false, ndc: new THREE.Vector2() };
const ray = new THREE.Raycaster();
const tmp = new THREE.Vector3();

function project(v, out) {
  tmp.copy(v).project(camera);
  out.x = (tmp.x + 1) / 2 * W;
  out.y = (1 - tmp.y) / 2 * H;
  out.ok = tmp.z < 1;
  return out;
}
function screenToWorld(sx, sy, z) {
  const v = new THREE.Vector3(sx / W * 2 - 1, -(sy / H) * 2 + 1, 0.5).unproject(camera);
  const dir = v.sub(camera.position).normalize();
  return camera.position.clone().add(dir.multiplyScalar((z - camera.position.z) / dir.z));
}
function pick(x, y) {
  mouse.ndc.set(x / W * 2 - 1, -(y / H) * 2 + 1);
  ray.setFromCamera(mouse.ndc, camera);
  const hit = ray.intersectObjects(pickables, false)[0];
  return hit ? hit.object.userData.e : null;
}

// ── HUD: corners ────────────────────────────────────────────
$('stationLine').textContent = `${STATION.name} station, ${fmt.lat(STATION.lat)} ${fmt.lon(STATION.lon)} (fictional)`;
let lastSec = -1;
function tickClock() {
  const s = Math.floor(simT / 1000);
  if (s === lastSec) return;
  lastSec = s;
  const d = new Date(simT);
  $('clock').textContent = `${d.toISOString().slice(0, 10)}  ${d.toISOString().slice(11, 19)} UTC`;
}
$('warpBtn').addEventListener('click', () => {
  warpI = (warpI + 1) % WARPS.length;
  $('warpBtn').textContent = WARPS[warpI][1];
});

// catalogue
$('catHead').textContent = `${entries.length} tracked objects, all fictional`;
for (const e of entries) {
  const li = document.createElement('li');
  const b = document.createElement('button');
  b.innerHTML = `<b></b><span></span>`;
  b.querySelector('b').textContent = e.o.name;
  b.querySelector('span').textContent = e.o.role;
  if (e.o.kind === 'sat') {
    const sw = document.createElement('i');
    sw.className = 'sw'; sw.style.background = e.accent;
    b.querySelector('b').append(sw);
  }
  b.addEventListener('click', () => { toggleCat(false); lock(e); });
  li.append(b);
  $('catList').append(li);
}
function toggleCat(open) {
  $('cat').hidden = !open;
  $('catBtn').setAttribute('aria-expanded', String(open));
  if (open) $('catList').querySelector('button').focus();
}
$('catBtn').addEventListener('click', () => toggleCat($('cat').hidden));

// ── HUD: reticle + hover readout ────────────────────────────
const ret = $('ret'), retTicks = $('retTicks'), retTxt = $('retTxt'), lead = $('lead'), leadDot = $('leadDot');
function hoverText(e) {
  const p = propagate(e.o.el, simT);
  const la = lookAngles(p.ecef, STATION);
  return `<b>d: ${fmt.km(la.range)}</b><i>from ${STATION.name} station</i>`;
}
let hoverStamp = 0;
function updateReticle(dt, now) {
  const k = 1 - Math.exp(-dt * 22);
  mouse.rx += (mouse.x - mouse.rx) * k;
  mouse.ry += (mouse.y - mouse.ry) * k;
  ret.setAttribute('opacity', mouse.in ? '1' : '0');
  ret.setAttribute('transform', `translate(${mouse.rx},${mouse.ry})`);
  retTicks.setAttribute('transform', `rotate(${reduce ? 0 : (now * 0.04) % 360}) scale(${hovered ? 1.35 : 1})`);
  retTxt.style.opacity = mouse.in ? '1' : '0';
  retTxt.style.transform = `translate(${mouse.rx + 30}px,${mouse.ry - 8}px)`;
  if (hovered && hovered.screen.ok) {
    lead.setAttribute('x1', mouse.rx); lead.setAttribute('y1', mouse.ry);
    lead.setAttribute('x2', hovered.screen.x); lead.setAttribute('y2', hovered.screen.y);
    leadDot.setAttribute('cx', hovered.screen.x); leadDot.setAttribute('cy', hovered.screen.y);
    lead.setAttribute('opacity', '0'); leadDot.setAttribute('opacity', '0');
    if (now - hoverStamp > 90) { retTxt.innerHTML = hoverText(hovered); hoverStamp = now; }
  } else {
    lead.setAttribute('opacity', '0'); leadDot.setAttribute('opacity', '0');
    if (now - hoverStamp > 90) {
      // camera bearing of the pointer ray, so the readout still means something
      mouse.ndc.set(mouse.rx / W * 2 - 1, -(mouse.ry / H) * 2 + 1);
      ray.setFromCamera(mouse.ndc, camera);
      const d = ray.ray.direction;
      const az = (Math.atan2(d.x, -d.z) / D + 360) % 360, el = Math.asin(d.y) / D;
      retTxt.innerHTML = `<b>No target</b><i>Bearing ${az.toFixed(1)}°, ${el >= 0 ? '+' : '−'}${Math.abs(el).toFixed(1)}°</i>`;
      hoverStamp = now;
    }
  }
}

// ── HUD: lock (rings, telemetry, imagery, ground track) ─────
const ringsG = $('rings');
let rig = null;
const TELE = [
  ['Altitude', (p) => fmt.km(p.alt)],
  ['Speed', (p) => fmt.kms(p.v)],
  ['Latitude', (p) => fmt.lat(p.lat)],
  ['Longitude', (p) => fmt.lon(p.lon)],
  ['Inclination', (p, e) => fmt.deg(e.o.el.i)],
  ['Eccentricity', (p, e) => fmt.ecc(e.o.el.e)],
  ['Period', (p) => fmt.dur(p.T)],
  ['Perigee in', (p) => fmt.dur(p.toPeri)],
  ['Station range', (p, e, la) => fmt.km(la.range)],
  ['Elevation', (p, e, la) => `${la.el >= 0 ? '' : '−'}${Math.abs(la.el).toFixed(1)}°${la.el < 0 ? ', set' : ''}`],
];
const svgEl = (tag, attrs, parent) => {
  const n = document.createElementNS(SVGNS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.append(n);
  return n;
};

function buildRig(e) {
  ringsG.textContent = '';
  const p = propagate(e.o.el, simT);
  const R = isNarrow() ? W * 0.34 : Math.min(W, H) * 0.25;
  const rig = { R, e };
  rig.orb = svgEl('g', {}, ringsG);
  rig.inner = svgEl('g', {}, rig.orb);
  const ecc = e.o.el.e, a = e.o.el.a;
  const earthR = R * RE / a;
  svgEl('circle', { cx: 0, cy: 0, r: earthR, fill: 'url(#dots)', stroke: 'rgba(236,236,231,.35)', 'stroke-width': 1 }, rig.inner);
  rig.radius = svgEl('line', { x1: 0, y1: 0, stroke: e.accent, 'stroke-width': 1, opacity: 0.8 }, rig.inner);
  svgEl('ellipse', { cx: -R * ecc, cy: 0, rx: R, ry: R * Math.sqrt(1 - ecc * ecc), fill: 'none', stroke: e.accent, 'stroke-width': 1.4, 'stroke-dasharray': '2 5' }, rig.inner);
  svgEl('line', { x1: R * (1 - ecc) - 7, y1: 0, x2: R * (1 - ecc) + 7, y2: 0, stroke: '#ecece7', 'stroke-width': 1.4 }, rig.inner);
  svgEl('line', { x1: -R * (1 + ecc) - 7, y1: 0, x2: -R * (1 + ecc) + 7, y2: 0, stroke: '#ecece7', 'stroke-width': 1.4 }, rig.inner);
  // scanning rings around the object
  rig.scan = svgEl('g', {}, ringsG);
  svgEl('circle', { r: 46, fill: 'none', stroke: '#ecece7', 'stroke-width': 1, 'stroke-dasharray': '1 6' }, rig.scan);
  svgEl('circle', { r: 64, fill: 'none', stroke: 'rgba(236,236,231,.4)', 'stroke-width': 1, 'stroke-dasharray': '24 10 4 10' }, rig.scan);
  if (!reduce) {
    for (let k = 0; k < 3; k++) {
      const c = svgEl('circle', { r: 10, fill: 'none', stroke: e.accent, 'stroke-width': 1 }, ringsG);
      c.animate([{ r: '10px', opacity: 1 }, { r: `${R * 0.9}px`, opacity: 0 }], { duration: 1400, delay: k * 220, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' });
      rig.pulses = (rig.pulses || []).concat(c);
    }
  }
  rig.labels = svgEl('g', { 'font-family': 'Archivo, sans-serif', 'font-size': 12, fill: '#ecece7', style: 'font-stretch:75%;paint-order:stroke;stroke:#000;stroke-width:3px' }, ringsG);
  rig.lPeri = svgEl('text', {}, rig.labels);
  rig.lApo = svgEl('text', {}, rig.labels);
  rig.lR = svgEl('text', { fill: e.accent }, rig.labels);
  rig.lPeri.textContent = `perigee ${fmt.km(p.peri)}`;
  rig.lApo.textContent = `apogee ${fmt.km(p.apo)}`;
  rig.link = svgEl('polyline', { fill: 'none', stroke: 'rgba(236,236,231,.55)', 'stroke-width': 1 }, ringsG);
  rig.ecc = ecc;
  return rig;
}

function updateRig(now) {
  if (!rig || !locked) return;
  const e = locked, s = e.screen, R = rig.R, ecc = rig.ecc;
  const p = propagate(e.o.el, simT);
  const rr = R * (1 - ecc * ecc) / (1 + ecc * Math.cos(p.nu));
  const sx = rr * Math.cos(p.nu), sy = -rr * Math.sin(p.nu);
  const phi = -(e.o.el.argp + e.o.el.raan * 0.35);
  rig.orb.setAttribute('transform', `translate(${s.x},${s.y}) rotate(${phi})`);
  rig.inner.setAttribute('transform', `translate(${-sx},${-sy})`);
  rig.radius.setAttribute('x2', sx); rig.radius.setAttribute('y2', sy);
  rig.scan.setAttribute('transform', `translate(${s.x},${s.y}) rotate(${reduce ? 0 : (now * 0.02) % 360})`);
  for (const c of rig.pulses || []) { c.setAttribute('cx', s.x); c.setAttribute('cy', s.y); }
  const c = Math.cos(phi * D), sn = Math.sin(phi * D);
  const toScr = (x, y) => [s.x + (x - sx) * c - (y - sy) * sn, s.y + (x - sx) * sn + (y - sy) * c];
  const place = (el, x, y, dx = 10, dy = -8) => { const [X, Y] = toScr(x, y); el.setAttribute('x', X + dx); el.setAttribute('y', Y + dy); };
  place(rig.lPeri, R * (1 - ecc), 0);
  place(rig.lApo, -R * (1 + ecc), 0);
  place(rig.lR, sx * 0.5, sy * 0.5, 8, 14);
  rig.lR.textContent = `r ${fmt.km(p.r)}`;
  // leader from object to the panel title
  if (!isNarrow()) {
    const b = $('lockName').getBoundingClientRect();
    const tx = b.left - 14, ty = b.top + 22;
    rig.link.setAttribute('points', `${s.x + 46},${s.y} ${tx - 40},${ty} ${tx},${ty}`);
  } else rig.link.setAttribute('points', '');
}

function updateTele() {
  if (!locked) return;
  const p = propagate(locked.o.el, simT);
  const la = lookAngles(p.ecef, STATION);
  const dds = $('tele').querySelectorAll('dd');
  TELE.forEach(([, f], k) => { dds[k].textContent = f(p, locked, la); });
}

function drawTrack() {
  const e = locked, svg = $('trackSvg');
  const p = propagate(e.o.el, simT);
  const span = Math.min(p.T, 86400);
  svg.textContent = '';
  svgEl('rect', { width: 360, height: 180, fill: 'url(#mapdots)' }, svg);
  svgEl('line', { x1: 0, y1: 90, x2: 360, y2: 90, stroke: 'rgba(236,236,231,.3)', 'stroke-width': 1 }, svg);
  svgEl('line', { x1: 180, y1: 0, x2: 180, y2: 180, stroke: 'rgba(236,236,231,.18)', 'stroke-width': 1 }, svg);
  const seg = (pts, attrs) => {
    let d = '', prev = null;
    for (const [lon, lat] of pts) {
      const x = lon + 180, y = 90 - lat;
      d += (prev === null || Math.abs(lon - prev) > 180 ? 'M' : 'L') + x.toFixed(1) + ' ' + y.toFixed(1);
      prev = lon;
    }
    svgEl('path', { d, fill: 'none', ...attrs }, svg);
  };
  seg(groundTrack(e.o.el, simT - span * 500, span / 2, 80), { stroke: 'rgba(236,236,231,.35)', 'stroke-width': 1 });
  seg(groundTrack(e.o.el, simT, span, 180), { stroke: e.accent, 'stroke-width': 1.6 });
  const sx = STATION.lon + 180, sy = 90 - STATION.lat;
  svgEl('path', { d: `M${sx - 5} ${sy}h10M${sx} ${sy - 5}v10`, stroke: '#ecece7', 'stroke-width': 1.4 }, svg);
  const dot = svgEl('circle', { cx: p.lon + 180, cy: 90 - p.lat, r: 3.5, fill: '#ecece7' }, svg);
  dot.id = 'trackDot';
  $('trackCap').textContent = `Ground track for the next ${span < p.T ? '24 h' : `orbit (${fmt.dur(p.T)})`}. The cross is ${STATION.name} station.`;
  drawTrack.at = simT;
}
function moveTrackDot() {
  const d = $('trackDot');
  if (!d || !locked) return;
  const p = propagate(locked.o.el, simT);
  d.setAttribute('cx', p.lon + 180); d.setAttribute('cy', 90 - p.lat);
  if (Math.abs(simT - drawTrack.at) > Math.min(p.T, 86400) * 250) drawTrack();
}

function buildMedia(e) {
  const box = $('lockMedia');
  box.textContent = '';
  if (!e.raw) {
    const pEl = document.createElement('p');
    pEl.className = 'inert';
    pEl.textContent = 'No imagery: this is an inert object. The desk tracks it so working satellites can steer clear.';
    box.append(pEl);
    return;
  }
  const wrap = document.createElement('div');
  wrap.className = 'frames';
  const pal = PALETTES[e.o.palette];
  const shots = [0, 3, 6, 9].map((min) => ({ min, p: propagate(e.o.el, simT - min * 60000) }));
  shots.forEach(({ min, p }, k) => {
    const fig = document.createElement('figure');
    const c = document.createElement('canvas');
    c.width = c.height = 96;
    const cap = document.createElement('figcaption');
    cap.innerHTML = `<b>${min ? `−${min} min` : 'Latest'}</b><br>${fmt.lat(p.lat)}<br>${fmt.lon(p.lon)}`;
    fig.append(c, cap);
    wrap.append(fig);
    // crop position follows the ground point, so frames from nearby passes overlap
    const sx = ((p.lon + 180) / 360) * 160, sy = ((90 - p.lat) / 180) * 160;
    decode(c, e.raw, sx, sy, k);
  });
  const note = document.createElement('p');
  note.className = 'inert';
  note.style.margin = '-10px 0 20px';
  note.textContent = `${pal.label}, synthetic. Frames are placed where the satellite was at each time.`;
  box.append(wrap, note);
}
// pixel-block "decode": coarse blocks resolve to full detail
function decode(c, src, sx, sy, k) {
  const g = c.getContext('2d');
  const tmpC = document.createElement('canvas');
  const tg = tmpC.getContext('2d');
  const start = performance.now() + k * 140;
  const step = (now) => {
    const t = reduce ? 1 : Math.min(1, Math.max(0, (now - start) / 650));
    const block = Math.max(1, Math.round(24 * Math.pow(1 - t, 2.2)));
    const n = Math.max(1, Math.round(96 / block));
    tmpC.width = tmpC.height = n;
    tg.drawImage(src, sx, sy, 96, 96, 0, 0, n, n);
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, 96, 96);
    if (now >= start) g.drawImage(tmpC, 0, 0, n, n, 0, 0, 96, 96);
    if (t < 1 && locked) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

let lastFocus = null;
function lock(e) {
  if (locked === e) return;
  if (locked) release(true);
  locked = e;
  lastFocus = document.activeElement;
  document.body.classList.add('locked');
  $('lockName').textContent = e.o.name;
  $('lockRole').textContent = e.o.role;
  $('lockCat').innerHTML = `Catalogue <span></span>, fictional`;
  $('lockCat').querySelector('span').textContent = e.o.cat;
  $('lockCat').querySelector('span').style.color = e.accent;
  $('tele').innerHTML = TELE.map(([k]) => `<div><dt>${k}</dt><dd></dd></div>`).join('');
  $('lock').hidden = false;
  buildMedia(e);
  drawTrack();
  updateTele();
  rig = buildRig(e);
  $('closeBtn').focus({ preventScroll: true });
}
function release(swap = false) {
  if (!locked) return;
  locked.returning = true;
  locked = null;
  rig = null;
  ringsG.textContent = '';
  if (!swap) {
    $('lock').hidden = true;
    document.body.classList.remove('locked');
    if (lastFocus && lastFocus.isConnected && lastFocus !== document.body) lastFocus.focus({ preventScroll: true });
  }
}
$('closeBtn').addEventListener('click', () => release());

// ── hover burst ─────────────────────────────────────────────
const camRight = new THREE.Vector3(), edge = { x: 0, y: 0, ok: false };
const burst = createBurst($('burst'), $('burstBoxes'), { station: STATION, reduce });
let burstRs = 0;

// ── input ───────────────────────────────────────────────────
let down = null;
canvas.addEventListener('pointermove', (ev) => {
  mouse.x = ev.clientX; mouse.y = ev.clientY;
  mouse.in = ev.pointerType !== 'touch';
  if (down && ev.pointerType === 'touch') {
    field.kick += (ev.clientY - down.ly) * -0.06;
    down.ly = ev.clientY;
  }
});
canvas.addEventListener('pointerleave', () => { mouse.in = false; });
canvas.addEventListener('pointerdown', (ev) => { down = { x: ev.clientX, y: ev.clientY, ly: ev.clientY }; });
canvas.addEventListener('pointerup', (ev) => {
  if (!down) return;
  const moved = Math.hypot(ev.clientX - down.x, ev.clientY - down.y);
  down = null;
  if (moved > 8) return;
  const e = pick(ev.clientX, ev.clientY);
  if (e) lock(e);
  else if (locked) release();
  if (!$('cat').hidden) toggleCat(false);
});
addEventListener('wheel', (ev) => {
  if (ev.target.closest && ev.target.closest('#lock, #cat')) return;
  field.kick = Math.max(-14, Math.min(14, field.kick + Math.max(-60, Math.min(60, ev.deltaY)) * 0.035));
}, { passive: true });
addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') {
    if (!$('cat').hidden) { toggleCat(false); $('catBtn').focus(); }
    else release();
  }
});
addEventListener('resize', () => {
  W = innerWidth; H = innerHeight;
  camera.aspect = W / H;
  camera.updateProjectionMatrix();
  renderer.setSize(W, H, false);
  composer.setSize(W, H);
  bloom.resolution.set(W / 2, H / 2);
  if (locked) rig = buildRig(locked);
  const nar = isNarrow();
  if (nar !== lastNarrow) { lastNarrow = nar; pack(); }
});
let lastNarrow = isNarrow();

// ── loop ────────────────────────────────────────────────────
const clock = new THREE.Clock();
let teleAt = 0;
const look = new THREE.Vector3(0, 0, 0);
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const now = performance.now();
  simT += dt * 1000 * WARPS[warpI][0];

  // field speed: eases to cruise; slows almost to a stop while locked
  field.target = reduce ? 0 : locked ? 0.04 : hovered ? 0.1 : 0.5;
  field.kick *= Math.exp(-dt * 2.5);
  field.v += (field.target + field.kick - field.v) * (1 - Math.exp(-dt * 1.6));

  // gentle parallax from the pointer
  if (!reduce) {
    const tx = (mouse.x / W - 0.5) * 1.4, ty = -(mouse.y / H - 0.5) * 0.9;
    camera.position.x += (tx - camera.position.x) * (1 - Math.exp(-dt * 2));
    camera.position.y += (ty - camera.position.y) * (1 - Math.exp(-dt * 2));
  }
  camera.lookAt(look);
  camera.updateMatrixWorld();

  if (!reduce) fly.d += field.v * dt;
  const focus = locked && (isNarrow() ? screenToWorld(W * 0.5, H * 0.22, 3.5) : screenToWorld(W * 0.28, H * 0.5, 3.5));
  for (const e of entries) {
    const g = e.group;
    if (e === locked) {
      const k = 1 - Math.exp(-dt * 3.5);
      g.position.lerp(focus, k);
      const s = (isNarrow() ? 1.0 : 1.7);
      g.scale.setScalar(g.scale.x + (s - g.scale.x) * k);
      g.rotation.y += dt * (reduce ? 0 : 0.25);
    } else {
      const t = slot(e);
      if (e.returning) {
        g.position.lerp(t, 1 - Math.exp(-dt * 4));
        if (g.position.distanceTo(t) < 0.2) e.returning = false;
      } else g.position.copy(t);
      g.scale.setScalar(g.scale.x + (e.base * sizeK() - g.scale.x) * (1 - Math.exp(-dt * 3)));
      if (!reduce) { g.rotation.x += e.spin.x * dt; g.rotation.y += e.spin.y * dt; g.rotation.z += e.spin.z * dt; }
    }
    project(g.position, e.screen);
  }

  // hover
  hovered = mouse.in ? pick(mouse.x, mouse.y) : null;
  const lit = hovered || locked;
  if (lit) {
    tmp.copy(lit.group.position).add(new THREE.Vector3(0.6, 0.8, 2.4));
    flash.position.copy(tmp);
  }
  flash.intensity += ((lit ? (hovered ? 26 : 5) : 0) - flash.intensity) * (1 - Math.exp(-dt * 10));

  // hover read-out
  const bt = hovered && hovered !== locked ? hovered : null;
  if (bt) {
    camRight.setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(bt.group.scale.x).add(bt.group.position);
    project(camRight, edge);
    burstRs = Math.max(50, Math.min(Math.min(W, H) * 0.3, Math.hypot(edge.x - bt.screen.x, edge.y - bt.screen.y)));
  }
  burst.set(bt, simT, burstRs);
  burst.update(simT, bt ? bt.screen : null, burstRs, mouse.in ? { x: mouse.rx, y: mouse.ry } : null, W, H);

  tickClock();
  updateReticle(dt, now);
  updateRig(now);
  if (locked && now - teleAt > 100) { updateTele(); moveTrackDot(); teleAt = now; }

  composer.render(dt);
  if (bt) burst.capture(renderer.domElement, bt.screen, burstRs, renderer.getPixelRatio());
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// small hook for keyboard-free testing and the catalogue: perigee.lock('tern-4')
window.perigee = { lock: (id) => { const e = entries.find((x) => x.o.id === id); if (e) lock(e); }, release: () => release(), where: (id) => ({ ...entries.find((x) => x.o.id === id).screen }),
  hoverable: (kind) => { const e = entries.find((x) => (!kind || x.o.kind === kind) && x.screen.ok && x.screen.x > W * 0.3 && x.screen.x < W * 0.7 && x.screen.y > H * 0.3 && x.screen.y < H * 0.7 && pick(x.screen.x, x.screen.y) === x); return e ? { ...e.screen } : null; } };
