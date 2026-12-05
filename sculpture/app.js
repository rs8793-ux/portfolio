import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { PLYLoader } from 'three/addons/loaders/PLYLoader.js';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createPaint } from './paint.js';
import { createGild } from './gild.js';
import { PARAMS, createField, createScanUniforms, makeMarble, makePointsMaterial } from './scan.js';

const $ = (id) => document.getElementById(id);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const MODELS = 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r170/examples/models/';
const PLASTER = '#dcd7cd';
const FOV = 30;

// ── renderer, scene, camera ────────────────────────────────
const canvas = $('gl');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (e) {
  fail('This browser could not start WebGL, so the casts cannot be drawn. Try a current version of Chrome, Edge, Firefox or Safari.');
  throw e;
}
let W = innerWidth, H = innerHeight;
const dpr = () => Math.min(devicePixelRatio || 1, 1.75);
renderer.setClearColor(0x000000, 0);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.09;

const camera = new THREE.PerspectiveCamera(FOV, W / H, 0.5, 60);

// Gallery lighting: one hard, cool key from high on the left that carves
// the form and casts the cast's own shadows, a thin rim from behind on the
// right to pull the silhouette off the dark, and almost no fill.
const key = new THREE.DirectionalLight('#eef3f7', 3.4);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4.5, bottom: -4.5, near: 1, far: 30 });
key.shadow.bias = -0.0005;
key.shadow.normalBias = 0.035;
const rim = new THREE.DirectionalLight('#dfe8ee', 2.2);
scene.add(key, key.target, rim, rim.target);
scene.add(new THREE.HemisphereLight('#cfd8de', '#141312', 0.16));
// the pointer's lamp: a warm spot that follows the hand over the cast in the dark
const lamp = new THREE.SpotLight('#ffeedd', 0, 18, 0.32, 0.65, 1.2);
lamp.castShadow = true;
lamp.shadow.mapSize.set(1024, 1024);
lamp.shadow.bias = -0.0004;
lamp.shadow.normalBias = 0.03;
scene.add(lamp, lamp.target);
const lampAim = new THREE.Vector3();
const lampRay = new THREE.Ray();
const lampPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
const KEY_OFF = new THREE.Vector3(-7.5, 5, 3.2);
const LAMP_OFF = new THREE.Vector3(-1.6, 2.2, 3.4);
const RIM_OFF = new THREE.Vector3(5.5, 2.5, -5);

// ── scan system ────────────────────────────────────────────
const U = createScanUniforms();
U.uFogDensity.value = 0;
U.uSize.value = 1.2;
const field = createField(renderer);

const QUIET_FIELD = new THREE.DataTexture(new Uint16Array([0, 0, 0, THREE.DataUtils.toHalfFloat(60)]), 1, 1, THREE.RGBAFormat, THREE.HalfFloatType);
QUIET_FIELD.needsUpdate = true;

// ── the casts ──────────────────────────────────────────────
// Each item is one appearance of a cast on the page, tied to a section.
// height is in world units; the camera frames about 3.75 units on desktop.
const SOURCES = {
  david: { url: './models/david.ply', size: 2850131, local: true },
  lucy: { url: 'ply/binary/Lucy100k.ply', size: 1900227 },
  nef: { url: 'gltf/Nefertiti/Nefertiti.glb', size: 1233240 },
};
const NAMES = { david: 'Head of David', lucy: 'Lucy', nef: 'Nefertiti' };
const ITEMS = [
  { sel: '#hero', work: 'david', side: 0, height: 3.3, yaw: 0, points: 100000, hero: true, paint: true },
  { sel: '[data-work="lucy"]', work: 'lucy', side: -1, height: 4.7, yaw: Math.PI + 0.32, points: 110000, lamp: true },
  { sel: '[data-work="nef"]', work: 'nef', side: 1, height: 3.4, yaw: -0.42, points: 80000, gild: true },
  { sel: '[data-work="david2"]', work: 'david', side: -1, height: 3.5, yaw: 1.15, points: 90000 },
];
for (const it of ITEMS) {
  it.el = document.querySelector(it.sel);
  it.y = 0; it.x = 0; it.loaded = false;
  it.asmT = reduce ? 1 : 0;
  it.u = { ...U, uAssemble: { value: reduce ? 0 : 1 } };
  // the painted cast does not come apart: give it a field that is never touched
  // casts with their own interaction do not come apart: give them a field
  // that is never touched
  if (it.paint || it.gild) it.u.uField = { value: QUIET_FIELD };
  it.group = new THREE.Group();
  it.group.visible = false;
  scene.add(it.group);
}
const archived = new Set();
const scanTime = new Map(Object.keys(SOURCES).map((k) => [k, 0]));

function normalise(geo) {
  for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) geo.deleteAttribute(k);
  if (!geo.attributes.normal) geo.computeVertexNormals();
  geo.computeBoundingBox();
  const bb = geo.boundingBox, c = new THREE.Vector3();
  bb.getCenter(c);
  geo.translate(-c.x, -c.y, -c.z);
  const s = 1 / (bb.max.y - bb.min.y);
  geo.scale(s, s, s);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

function samplePoints(geo, n) {
  const sampler = new MeshSurfaceSampler(new THREE.Mesh(geo)).build();
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), rnd = new Float32Array(n * 3), col = new Float32Array(n * 3).fill(1);
  const p = new THREE.Vector3(), q = new THREE.Vector3(), c = new THREE.Color(1, 1, 1);
  const hasColor = !!geo.attributes.color;
  for (let i = 0; i < n; i++) {
    sampler.sample(p, q, hasColor ? c : undefined);
    if (hasColor) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
    nor[i * 3] = q.x; nor[i * 3 + 1] = q.y; nor[i * 3 + 2] = q.z;
    rnd[i * 3] = Math.random(); rnd[i * 3 + 1] = Math.random(); rnd[i * 3 + 2] = Math.random();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aNormal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('aRand', new THREE.BufferAttribute(rnd, 3));
  g.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  g.boundingSphere = geo.boundingSphere.clone();
  return g;
}

// ── loading ────────────────────────────────────────────────
function fail(msg) {
  $('ldMsg').textContent = msg;
  $('bar').hidden = true;
  $('pct').hidden = true;
  const b = document.createElement('button');
  b.textContent = 'Reload';
  b.onclick = () => location.reload();
  $('loader').querySelector('.box').append(b);
}

async function loadSource(id, onProgress) {
  const src = SOURCES[id];
  if (src.local) {
    // the David scan is stored z-up: stand it upright
    const geo = await new PLYLoader().loadAsync(src.url, onProgress);
    geo.rotateX(-Math.PI / 2);
    return { geo: normalise(geo), normalMap: null };
  }
  if (id === 'lucy') {
    return { geo: normalise(await new PLYLoader().loadAsync(MODELS + src.url, onProgress)), normalMap: null };
  }
  const gltf = await new GLTFLoader().loadAsync(MODELS + src.url, onProgress);
  gltf.scene.updateMatrixWorld(true);
  let found = null;
  gltf.scene.traverse((o) => { if (o.isMesh && !found) found = o; });
  const geo = found.geometry.clone().applyMatrix4(found.matrixWorld);
  const normalMap = id === 'nef' ? found.material.normalMap || null : null;
  if (!normalMap && geo.attributes.uv) geo.deleteAttribute('uv');
  return { geo: normalise(geo), normalMap, normalScale: found.material.normalScale };
}

function build(item, src) {
  const vc = !!src.geo.attributes.color;
  if (item.paint) {
    item.painter = createPaint(renderer, src.geo);
    item.paintU = { uPaint: { value: item.painter.texture }, uPaintBump: { value: 0.011 } };
  }
  if (item.lamp) item.lampU = { uLampP: { value: new THREE.Vector2(-9, -9) }, uLampR: { value: 0.22 }, uLampOn: { value: 0 } };
  if (item.gild) {
    item.gilder = createGild(renderer, src.geo);
    item.gildU = { uGild: { value: item.gilder.texture } };
  }
  const mat = makeMarble(item.u, { color: vc ? '#ffffff' : PLASTER, roughness: vc ? 0.72 : 0.56, normalMap: src.normalMap, veins: vc ? 0.25 : 0.6, vertexColors: vc, paint: item.paintU || null, gild: item.gildU || null, lamp: item.lampU || null });
  if (src.normalMap && src.normalScale) mat.normalScale.copy(src.normalScale);
  const mesh = new THREE.Mesh(src.geo, mat);
  mesh.castShadow = mesh.receiveShadow = true;
  const pts = new THREE.Points(samplePoints(src.geo, item.points), makePointsMaterial(item.lamp ? { ...item.u, uField: { value: QUIET_FIELD } } : item.u, '#e9e5dc'));
  pts.frustumCulled = false;
  pts.renderOrder = 2;
  item.mesh = mesh; item.pts = pts;
  item.group.add(mesh, pts);
  item.group.scale.setScalar(item.height);
  item.loaded = true;
}

// ── layout: world positions follow the page sections ───────
let Hw = 3.75, Ww = 6.6, D = 7, kpx = 0.004;
function layout() {
  const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  const aspect = W / H;
  // keep enough width for the head plus the text either side of it;
  // on phones the text stacks, so the head only has to fit itself
  const needW = W <= 820 ? 3.9 : 5.4;
  D = Math.max(7, needW / (aspect * 2 * tan));
  Hw = 2 * D * tan;
  Ww = Hw * aspect;
  kpx = Hw / H;
  const narrow = W <= 820;
  for (const it of ITEMS) {
    const r = it.el.getBoundingClientRect();
    const centre = r.top + scrollY + r.height / 2;
    it.y = -(centre - H / 2) * kpx;
    it.x = narrow ? 0 : it.side * Ww * 0.17;
  }
  // how far points travel scales with how much of the screen a cast fills
  U.uAmp.value = 0.42 * Hw * (narrow ? 0.8 : 1);
}

// ── scroll ─────────────────────────────────────────────────
const scroll = { y: scrollY, s: scrollY };
addEventListener('scroll', () => {
  scroll.y = scrollY;
  if (scrollY > 40) $('cue').classList.add('gone');
}, { passive: true });
$('top').addEventListener('click', () => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));

// ── pointer (mouse, pen and touch) ─────────────────────────
const ptr = {
  inside: false, touch: false,
  raw: new THREE.Vector2(0.5, 0.5),
  smooth: new THREE.Vector2(0.5, 0.5),
  prev: new THREE.Vector2(0.5, 0.5),
  vel: new THREE.Vector2(),
  css: { x: -99, y: -99 }, overLink: false,
};
function place(x, y, snap) {
  ptr.css.x = x; ptr.css.y = y;
  ptr.raw.set(x / W, 1 - y / H);
  if (snap) { ptr.smooth.copy(ptr.raw); ptr.prev.copy(ptr.raw); }
}
addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;
  const was = ptr.inside;
  ptr.touch = false; ptr.inside = true;
  ptr.overLink = !!e.target.closest?.('a,button');
  place(e.clientX, e.clientY, !was);
}, { passive: true });
document.documentElement.addEventListener('pointerleave', () => { ptr.inside = false; });
addEventListener('blur', () => { ptr.inside = false; });
// on touch, a swipe across a cast both scrolls the page and scatters it
addEventListener('touchstart', (e) => { const t = e.touches[0]; ptr.touch = true; ptr.inside = true; place(t.clientX, t.clientY, true); }, { passive: true });
addEventListener('touchmove', (e) => { const t = e.touches[0]; place(t.clientX, t.clientY, false); }, { passive: true });
addEventListener('touchend', () => { ptr.inside = false; }, { passive: true });
addEventListener('touchcancel', () => { ptr.inside = false; }, { passive: true });

// ── HUD: reticle, scan readout, archive count ──────────────
const reticle = $('reticle'), readout = $('readout'), roD = $('roD');
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
let pickFrame = 0, hovered = null;
const box = new THREE.Box3(), hitP = new THREE.Vector3();

function pick() {
  if (!ptr.inside || ptr.touch || ptr.overLink) return null;
  ndc.set(ptr.raw.x * 2 - 1, ptr.raw.y * 2 - 1);
  ray.setFromCamera(ndc, camera);
  let best = null, bestD = Infinity;
  for (const it of ITEMS) {
    if (!it.loaded || !it.group.visible) continue;
    // the stone head is too dense to ray-test every few frames: use its box
    if (it.hero) {
      box.copy(it.mesh.geometry.boundingBox).expandByScalar(-0.06).applyMatrix4(it.mesh.matrixWorld);
      if (ray.ray.intersectBox(box, hitP)) { const d = hitP.distanceTo(ray.ray.origin); if (d < bestD) { bestD = d; best = it; } }
      continue;
    }
    const h = ray.intersectObject(it.mesh, false)[0];
    if (h && h.distance < bestD) { bestD = h.distance; best = it; }
  }
  return best;
}

function updateHud(dt) {
  const show = ptr.inside && !ptr.touch;
  reticle.style.opacity = show ? 1 : 0;
  reticle.style.transform = `translate(${ptr.css.x}px,${ptr.css.y}px)`;
  reticle.classList.toggle('link', ptr.overLink);
  if (pickFrame++ % 3 === 0) hovered = pick();
  reticle.classList.toggle('on', !!hovered);
  if (!hovered) { readout.style.opacity = 0; return; }
  const id = hovered.work;
  if (!archived.has(id)) {
    const t = Math.min(1, scanTime.get(id) + dt / 1.6);
    scanTime.set(id, t);
    if (t >= 1) {
      archived.add(id);
      $('archN').textContent = archived.size;
      $('archive').classList.toggle('full', archived.size === 3);
    }
  }
  roD.innerHTML = archived.has(id)
    ? `${hovered.name || NAMES[id]} <b>in the archive</b>`
    : `Scanning ${hovered.name || NAMES[id]} <b>${Math.round(scanTime.get(id) * 100)}%</b>`;
  const flip = ptr.css.x > W - 260;
  readout.style.opacity = 1;
  readout.style.transform = `translate(${ptr.css.x + (flip ? -36 : 36)}px,${ptr.css.y - 9}px) translateX(${flip ? '-100%' : '0'})`;
}

// ── resize ─────────────────────────────────────────────────
function resize() {
  W = innerWidth; H = innerHeight;
  renderer.setPixelRatio(dpr());
  renderer.setSize(W, H, false);
  camera.aspect = W / H;
  camera.updateProjectionMatrix();
  field.setSize(W, H);
  const v = renderer.getDrawingBufferSize(new THREE.Vector2());
  U.uRes.value.copy(v);
  U.uDpr.value = renderer.getPixelRatio();
  U.uBlock.value = PARAMS.block * renderer.getPixelRatio();
  U.uFieldTexel.value.copy(field.texel);
  layout();
}
addEventListener('resize', resize);
resize();

// ── frame loop ─────────────────────────────────────────────
const clock = new THREE.Clock();
const look = new THREE.Vector2();
const tmp = new THREE.Vector3();
let started = false, spotX = 50, spotY = 46;
const easeOut = (x) => 1 - Math.pow(1 - x, 3);

function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  U.uTime.value = clock.elapsedTime;

  // page scroll, eased so the casts float a beat behind the text
  scroll.s += (scroll.y - scroll.s) * (reduce ? 1 : 1 - Math.exp(-dt * 10));
  const camY = -scroll.s * kpx;

  const lx = ptr.inside && !ptr.touch ? ptr.raw.x - 0.5 : 0;
  const ly = ptr.inside && !ptr.touch ? ptr.raw.y - 0.5 : 0;
  const lk = 1 - Math.exp(-dt * 2.2);
  look.x += (lx - look.x) * lk; look.y += (ly - look.y) * lk;

  camera.position.set(look.x * 0.18, camY + look.y * 0.1, D);
  camera.lookAt(0, camY, 0);
  camera.updateMatrixWorld();
  U.uCamRight.value.setFromMatrixColumn(camera.matrixWorld, 0);
  U.uCamUp.value.setFromMatrixColumn(camera.matrixWorld, 1);

  key.position.set(0, camY, 0).add(KEY_OFF);
  key.target.position.set(0, camY, 0);
  rim.position.set(0, camY, 0).add(RIM_OFF);
  rim.target.position.set(0, camY, 0);
  key.target.updateMatrixWorld(); rim.target.updateMatrixWorld();
  U.uLightDir.value.copy(KEY_OFF).normalize();

  // each cast drifts and turns with scroll, like objects tumbling past
  let nearest = null, nearestD = Infinity;
  for (const it of ITEMS) {
    const rel = (it.y - camY) / Hw;           // 0 when centred, +1 a screen above
    const on = it.loaded && Math.abs(rel) < 1.35;
    it.group.visible = on;
    if (!on) continue;
    if (Math.abs(rel) < nearestD) { nearestD = Math.abs(rel); nearest = it; }

    // assemble from points the first time it comes into view
    if (started && it.asmT < 1 && Math.abs(rel) < 0.7) {
      it.asmT = Math.min(1, it.asmT + dt / (it.hero ? 2.8 : 2.2));
      it.u.uAssemble.value = 1 - easeOut(it.asmT);
    }

    const r = reduce ? 0 : rel;
    const g = it.group;
    const follow = it.hero ? 0.38 : 0.12;
    g.position.set(it.x + it.side * r * 0.25, it.y + r * 0.35, 0);
    g.rotation.set(
      -r * 0.22 - look.y * follow * 0.5,
      it.yaw - r * 0.75 * (it.side || 1) + look.x * follow,
      it.side * r * 0.07,
    );
  }

  // the overhead spot slides to the cast in view
  if (nearest) {
    tmp.set(nearest.group.position.x, nearest.group.position.y + 0.25 * nearest.height, 0).project(camera);
    const sx = (tmp.x * 0.5 + 0.5) * 100, sy = (0.5 - tmp.y * 0.5) * 100;
    spotX += (sx - spotX) * (1 - Math.exp(-dt * 4));
    spotY += (Math.min(70, Math.max(20, sy)) - spotY) * (1 - Math.exp(-dt * 4));
    document.documentElement.style.setProperty('--spot-x', spotX.toFixed(1) + '%');
    document.documentElement.style.setProperty('--spot-y', spotY.toFixed(1) + '%');
  }

  // pointer field: eased position, velocity from the eased motion
  ptr.prev.copy(ptr.smooth);
  ptr.smooth.lerp(ptr.raw, 1 - Math.exp(-60 * dt));
  const dx = ptr.smooth.x - ptr.prev.x, dy = ptr.smooth.y - ptr.prev.y;
  if (dt > 0 && dx * dx + dy * dy > 1e-9) ptr.vel.set((dx / dt) * (W / H), dy / dt).clampLength(0, 2.4);
  else ptr.vel.multiplyScalar(Math.exp(-15 * dt));
  const active = started && ptr.inside && !ptr.overLink && ITEMS[0].u.uAssemble.value < 0.35 ? 1 : 0;
  // the first cast takes paint where the pointer passes
  const hero = ITEMS[0];
  if (hero.painter && hero.group.visible) {
    hero.mesh.updateMatrixWorld();
    hero.painter.update(dt, camera, hero.mesh, ptr.prev, ptr.smooth, !!active, coarse ? 0.06 : 0.052, W / H);
    hero.paintU.uPaint.value = hero.painter.texture;
  }
  lamp.intensity = 0;
  for (const it of ITEMS) {
    if (!it.loaded || !it.group.visible) continue;
    const ready = it.u.uAssemble.value < 0.05;
    if (it.lampU) {
      // the lamp eases after the hand, stays a moment, then dims
      const on = ptr.inside && !ptr.touch ? 1 : ptr.touch && ptr.inside ? 1 : 0;
      it.lampU.uLampOn.value += (on - it.lampU.uLampOn.value) * (1 - Math.exp(-dt * (on ? 6 : 1.5)));
      it.lampU.uLampP.value.copy(ptr.smooth);
      ndc.set(ptr.smooth.x * 2 - 1, ptr.smooth.y * 2 - 1);
      ray.setFromCamera(ndc, camera);
      lampRay.copy(ray.ray);
      lampPlane.constant = -it.group.position.z;
      if (lampRay.intersectPlane(lampPlane, lampAim)) {
        lamp.target.position.lerp(lampAim, 1 - Math.exp(-dt * 10));
        lamp.position.copy(lamp.target.position).add(LAMP_OFF);
        lamp.target.updateMatrixWorld();
      }
      lamp.intensity = 70 * it.lampU.uLampOn.value * (ready ? 1 : 0);
    }
    if (it.gilder) {
      it.mesh.updateMatrixWorld();
      it.gilder.update(dt, camera, it.mesh, ptr.prev, ptr.smooth, !!active && ready, coarse ? 0.055 : 0.045, W / H);
      it.gildU.uGild.value = it.gilder.texture;
    }
  }
  field.update(dt, ptr.prev, ptr.smooth, ptr.vel, active, coarse ? PARAMS.radiusTouch : PARAMS.radius);
  U.uField.value = field.texture;

  if (started) updateHud(dt);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

// David is needed to open the page; the other casts load behind it.
const trackFirst = (e) => {
  const p = Math.min(1, e.loaded / Math.max(e.total || 0, SOURCES.david.size));
  $('barFill').style.transform = `scaleX(${p.toFixed(3)})`;
  $('pct').textContent = `${Math.round(p * 100)}%`;
};
loadSource('david', trackFirst).then((david) => {
  build(ITEMS[0], david);
  build(ITEMS[3], david);
  $('wash').addEventListener('click', () => ITEMS[0].painter.clear());
  renderer.compile(scene, camera);
  $('loader').classList.add('done');
  started = true;
  requestAnimationFrame(frame);
  for (const id of ['lucy', 'nef']) {
    loadSource(id).then((src) => {
      for (const it of ITEMS) if (it.work === id) build(it, src);
    }).catch((e) => console.error(e));
  }
}).catch((e) => {
  console.error(e);
  fail('The first cast could not load. Check your connection and reload.');
});
