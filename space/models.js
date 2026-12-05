import * as THREE from 'three';

// Procedural hardware: satellites, rocket bodies and debris, built from primitives.

function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function makeMaterials() {
  // Crumpled foil: blotchy bump for the satellite buses.
  const foil = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 900; k++) {
      const x = Math.random() * w, y = Math.random() * h, r = 4 + Math.random() * 22;
      g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${0.05 + Math.random() * 0.12})`;
      g.beginPath();
      g.moveTo(x, y);
      for (let s = 0; s < 5; s++) g.lineTo(x + (Math.random() - 0.5) * r * 2, y + (Math.random() - 0.5) * r * 2);
      g.fill();
    }
  }, false);
  // Rocket hull: panel seams, a black roll band, rivets, an invented marking.
  const hull = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d9d9d4'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(0,0,0,.18)';
    for (let y = 0; y < h; y += 64) g.fillRect(0, y, w, 2);
    for (let x = 0; x < w; x += 128) g.fillRect(x, 0, 2, h);
    g.fillStyle = '#111';
    g.fillRect(0, 300, w, 46);
    g.fillRect(0, 360, w / 4, 18);
    g.fillRect(w / 2, 360, w / 4, 18);
    g.fillStyle = 'rgba(0,0,0,.35)';
    for (let y = 8; y < h; y += 64) for (let x = 6; x < w; x += 16) g.fillRect(x, y, 2, 2);
    g.fillStyle = '#121212';
    g.font = '700 64px Archivo, sans-serif';
    g.save(); g.translate(60, 230); g.fillText('FX R2', 0, 0); g.restore();
  });
  const env = { envMapIntensity: 0.5 };
  return {
    metal: new THREE.MeshStandardMaterial({ color: 0xdededa, metalness: 0.92, roughness: 0.28, ...env }),
    satin: new THREE.MeshStandardMaterial({ color: 0xb8b8b4, metalness: 0.6, roughness: 0.5, ...env }),
    dark: new THREE.MeshStandardMaterial({ color: 0x1a1a1c, metalness: 0.7, roughness: 0.45, ...env }),
    foil: new THREE.MeshStandardMaterial({ color: 0xe9e9e4, metalness: 1, roughness: 0.22, bumpMap: foil, bumpScale: 2.2, ...env }),
    hull: new THREE.MeshStandardMaterial({ map: hull, metalness: 0.45, roughness: 0.42, ...env }),
    rock: new THREE.MeshStandardMaterial({ color: 0x86868a, metalness: 0.85, roughness: 0.38, flatShading: true, ...env }),
  };
}

function imageryMaterial(tex) {
  return new THREE.MeshStandardMaterial({
    map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.42,
    metalness: 0.25, roughness: 0.38,
  });
}

const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
const cyl = (rt, rb, h, m, seg = 32, open = false) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg, 1, open), m);

function wingPair(g, M, tex, span, chord, gap, tilt = 0) {
  const front = imageryMaterial(tex);
  for (const side of [-1, 1]) {
    const arm = cyl(0.04, 0.04, gap, M.metal, 8);
    arm.rotation.z = Math.PI / 2;
    arm.position.x = side * (0.5 + gap / 2);
    g.add(arm);
    const wing = new THREE.Group();
    const face = new THREE.Mesh(new THREE.PlaneGeometry(span, chord), front);
    face.position.z = 0.016;
    const back = box(span, chord, 0.03, M.dark);
    wing.add(back, face);
    // flip the texture on one side so the two wings read as one strip
    if (side < 0) face.rotation.z = Math.PI;
    wing.position.x = side * (0.5 + gap + span / 2);
    wing.rotation.x = tilt;
    g.add(wing);
  }
}

function satellite(model, M, tex) {
  const g = new THREE.Group();
  if (model === 'dish') {
    g.add(box(1.3, 1.5, 1.3, M.foil));
    const dish = new THREE.Mesh(new THREE.SphereGeometry(1.25, 40, 16, 0, Math.PI * 2, 0, 0.62), M.metal);
    dish.material = M.metal.clone(); dish.material.side = THREE.DoubleSide;
    dish.rotation.x = -Math.PI / 2; dish.position.z = 1.9;
    g.add(dish);
    const feed = cyl(0.03, 0.03, 1.3, M.metal, 6); feed.rotation.x = Math.PI / 2; feed.position.z = 1.5; g.add(feed);
    wingPair(g, M, tex, 3.4, 1.4, 0.5);
    // the imaging disc on the nadir face shows the full-disc picture
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.55, 40), imageryMaterial(tex));
    disc.position.set(0, 0, -0.66); disc.rotation.y = Math.PI; g.add(disc);
  } else if (model === 'panel') {
    g.add(box(1.0, 1.0, 1.6, M.foil));
    const scope = cyl(0.42, 0.42, 0.9, M.dark, 28); scope.rotation.x = Math.PI / 2; scope.position.z = 1.2; g.add(scope);
    const ring = cyl(0.46, 0.46, 0.08, M.metal, 28, true); ring.rotation.x = Math.PI / 2; ring.position.z = 1.66; g.add(ring);
    // one large single-sided sail
    const sail = new THREE.Group();
    const face = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.2), imageryMaterial(tex));
    face.position.z = 0.016;
    sail.add(box(2.6, 3.2, 0.03, M.dark), face);
    sail.position.set(0, 2.25, -0.2);
    sail.rotation.x = -0.35;
    g.add(sail);
    const boom = cyl(0.04, 0.04, 0.8, M.metal, 6); boom.position.y = 0.8; g.add(boom);
  } else {
    g.add(box(1.0, 1.2, 1.0, M.foil));
    const lens = cyl(0.26, 0.3, 0.4, M.dark, 24); lens.rotation.x = Math.PI / 2; lens.position.z = 0.7; g.add(lens);
    const ant = cyl(0.015, 0.015, 1.1, M.metal, 6); ant.position.set(0.3, 1.05, 0); g.add(ant);
    wingPair(g, M, tex, 3.0, 1.15, 0.35, 0.25);
  }
  return g;
}

function stage(M) {
  const g = new THREE.Group();
  const body = cyl(0.8, 0.8, 3.6, M.hull, 40); g.add(body);
  const pts = [];
  for (let k = 0; k <= 16; k++) { const t = k / 16; pts.push(new THREE.Vector2(0.28 + 0.5 * t * t, -t * 1.3)); }
  const noz = new THREE.Mesh(new THREE.LatheGeometry(pts, 36), M.metal.clone());
  noz.material.side = THREE.DoubleSide; noz.position.y = -1.95; g.add(noz);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.8, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.satin);
  dome.position.y = 1.8; g.add(dome);
  const ring = cyl(0.84, 0.84, 0.12, M.dark, 40); ring.position.y = 1.2; g.add(ring);
  return g;
}
function interstage(M) {
  const g = new THREE.Group();
  const shell = cyl(1.0, 1.1, 1.4, M.metal.clone(), 48, true); shell.material.side = THREE.DoubleSide; g.add(shell);
  for (const y of [-0.66, 0.66]) { const r = new THREE.Mesh(new THREE.TorusGeometry(y < 0 ? 1.1 : 1.0, 0.06, 8, 48), M.dark); r.rotation.x = Math.PI / 2; r.position.y = y; g.add(r); }
  for (let k = 0; k < 8; k++) { const s = box(0.06, 1.3, 0.06, M.satin); const a = (k / 8) * Math.PI * 2; s.position.set(Math.cos(a) * 0.96, 0, Math.sin(a) * 0.96); g.add(s); }
  return g;
}
function fairing(M) {
  const g = new THREE.Group();
  const mat = M.hull.clone(); mat.side = THREE.DoubleSide;
  const c = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 2.6, 40, 1, true, 0, Math.PI), mat); g.add(c);
  const pts = [];
  for (let k = 0; k <= 16; k++) { const t = k / 16; pts.push(new THREE.Vector2(Math.cos(t * Math.PI / 2) * 1.0, Math.sin(t * Math.PI / 2) * 1.6)); }
  const nose = new THREE.Mesh(new THREE.LatheGeometry(pts, 40, 0, Math.PI), mat); nose.position.y = 1.3; g.add(nose);
  return g;
}
function nozzle(M) {
  const g = new THREE.Group();
  const pts = [];
  for (let k = 0; k <= 20; k++) { const t = k / 20; pts.push(new THREE.Vector2(0.35 + 0.95 * Math.pow(t, 1.6), -t * 2.6)); }
  const m = M.metal.clone(); m.side = THREE.DoubleSide;
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 48), m));
  for (let k = 1; k < 6; k++) { const t = k / 6; const r = new THREE.Mesh(new THREE.TorusGeometry(0.35 + 0.95 * Math.pow(t, 1.6), 0.025, 6, 48), M.dark); r.rotation.x = Math.PI / 2; r.position.y = -t * 2.6; g.add(r); }
  g.position.y = 1.3;
  const w = new THREE.Group(); w.add(g); return w;
}
function adapter(M) {
  const g = new THREE.Group();
  const c = cyl(0.9, 1.25, 0.9, M.satin.clone(), 8, true); c.material.side = THREE.DoubleSide; g.add(c);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; const p = box(0.32, 0.32, 0.08, M.dark); p.position.set(Math.cos(a) * 1.08, 0, Math.sin(a) * 1.08); p.lookAt(0, 0, 0); g.add(p); }
  const r = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.05, 8, 48), M.metal); r.rotation.x = Math.PI / 2; r.position.y = 0.45; g.add(r);
  return g;
}
function rock(M, seed) {
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const p = geo.attributes.position;
  const rnd = (k) => { const h = Math.sin(k * 12.9898 + seed * 78.233) * 43758.5453; return h - Math.floor(h); };
  // jitter by position so shared vertices move together
  for (let k = 0; k < p.count; k++) {
    const x = p.getX(k), y = p.getY(k), z = p.getZ(k);
    const f = 0.7 + 0.55 * rnd(Math.round(x * 100) + Math.round(y * 100) * 7 + Math.round(z * 100) * 13);
    p.setXYZ(k, x * f * 1.3, y * f * 0.8, z * f);
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, M.rock);
}
function shard(M, seed) {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  const n = 7;
  for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; const r = 0.8 + 0.7 * Math.abs(Math.sin(seed * 3 + k * 1.7)); s[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r * 1.4, Math.sin(a) * r * 0.8); }
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false });
  const p = geo.attributes.position;
  for (let k = 0; k < p.count; k++) p.setZ(k, p.getZ(k) + Math.sin(p.getX(k) * 1.8 + seed) * 0.25);
  geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo, seed % 2 ? M.foil : M.metal));
  return g;
}
function bolts(M) {
  const g = new THREE.Group();
  for (let k = 0; k < 6; k++) {
    const b = new THREE.Group();
    b.add(cyl(0.12, 0.12, 0.9, M.metal, 12));
    const head = cyl(0.24, 0.24, 0.16, M.dark, 6); head.position.y = 0.5; b.add(head);
    b.position.set(Math.sin(k * 2.1) * 0.9, Math.cos(k * 1.3) * 0.7, Math.sin(k * 0.7) * 0.8);
    b.rotation.set(k * 0.9, k * 1.7, k * 0.4);
    g.add(b);
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.09, 10, 36), M.satin); g.add(ring);
  return g;
}

export function buildModel(obj, M, tex, seed) {
  let g;
  switch (obj.model) {
    case 'wing': case 'panel': case 'dish': g = satellite(obj.model, M, tex); break;
    case 'stage': g = stage(M); break;
    case 'interstage': g = interstage(M); break;
    case 'fairing': g = fairing(M); break;
    case 'nozzle': g = nozzle(M); break;
    case 'adapter': g = adapter(M); break;
    case 'rock': g = rock(M, seed); break;
    case 'shard': g = shard(M, seed); break;
    default: g = bolts(M);
  }
  // normalise: every object gets bounding radius 1, the field scales it
  const sphere = new THREE.Box3().setFromObject(g).getBoundingSphere(new THREE.Sphere());
  const inner = new THREE.Group();
  g.position.sub(sphere.center);
  inner.add(g);
  inner.scale.setScalar(1 / sphere.radius);
  const outer = new THREE.Group();
  outer.add(inner);
  return outer;
}
