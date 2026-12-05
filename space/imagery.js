// Synthetic "Earth imagery": domain-warped noise pushed through band palettes.
// Nothing here is a real photograph or a real place.

function hash(x, y, s) {
  const h = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return h - Math.floor(h);
}
function noise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, s, oct = 5) {
  let t = 0, amp = 0.5, f = 1;
  for (let k = 0; k < oct; k++) { t += amp * noise(x * f, y * f, s + k * 13); f *= 2.03; amp *= 0.5; }
  return t / 0.97;
}
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
function ramp(stops, t) {
  t = Math.min(1, Math.max(0, t)) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(t)), f = t - i;
  const a = stops[i], b = stops[i + 1];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}
const mix = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
const ss = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };

const R = (...h) => h.map(hex);
const SEA = R('#06204f', '#0d4b8a', '#2a8fc4');
const LAND = R('#2f6b2a', '#6d8f3a', '#c9a35e', '#8a6a50', '#ece9e2');
const INFERNO = R('#000004', '#420a68', '#932667', '#dd513a', '#fca50a', '#fcffa4');
const BLOOM = R('#03173d', '#0b4f6c', '#0e8a7a', '#43c97a', '#d9f25a');
const SWIR = R('#2b1350', '#6a2c91', '#d1477a', '#f2a03d', '#f7e3b0');
const STORMSEA = R('#041a4a', '#0a3a7a', '#1b5fa0');
const WHITE = [246, 246, 242];

export const PALETTES = {
  true:    { label: 'True colour',            accent: '#58b8ff' },
  nir:     { label: 'False colour, near infrared', accent: '#ff3d55' },
  thermal: { label: 'Thermal infrared',       accent: '#fca50a' },
  ocean:   { label: 'Ocean colour',           accent: '#47e38c' },
  night:   { label: 'Low light',              accent: '#ffcc55' },
  swir:    { label: 'Shortwave infrared',     accent: '#ea5fa6' },
  storm:   { label: 'Full disc, visible',     accent: '#a8dcff' },
};

function pixel(pal, u, v, s) {
  const qx = fbm(u + 1.7, v + 9.2, s, 4), qy = fbm(u + 8.3, v + 2.8, s, 4);
  const h = fbm(u + 2.2 * qx, v + 2.2 * qy, s + 1);
  const m = fbm(u * 1.4 + 5.1, v * 1.4, s + 2, 4);
  switch (pal) {
    case 'true': {
      let c = h < 0.5 ? ramp(SEA, h / 0.5) : ramp(LAND, (h - 0.5) * 1.5 + (0.5 - m) * 0.5 + 0.12);
      const cl = fbm(u * 2.1 + qy * 3, v * 2.1, s + 3, 4);
      return mix(c, WHITE, ss(0.56, 0.78, cl) * 0.9);
    }
    case 'nir': {
      if (h < 0.48) return mix(hex('#020722'), hex('#0c1c55'), h / 0.48);
      const veg = ss(0.38, 0.6, m);
      return mix(mix(hex('#6fb7c4'), hex('#b9d6d6'), (h - 0.48) * 2), mix(hex('#8f0f22'), hex('#ff3150'), m), veg);
    }
    case 'thermal': return ramp(INFERNO, h * 0.75 + m * 0.45 - 0.1 + ss(0.72, 0.8, fbm(u * 4, v * 4, s + 7, 3)) * 0.4);
    case 'ocean': {
      if (h > 0.66) return mix(hex('#c7a774'), hex('#efe2c2'), (h - 0.66) * 3);
      const sw = fbm(u * 1.6 + qx * 4, v * 1.6 + qy * 4, s + 4);
      return ramp(BLOOM, sw * 1.3 - 0.15);
    }
    case 'night': {
      if (h < 0.5) return mix(hex('#00020a'), hex('#04122e'), ss(0.44, 0.5, h));
      const lights = ss(0.58, 0.74, fbm(u * 7, v * 7, s + 5, 3)) * ss(0.4, 0.6, m);
      const base = hex('#05060c');
      return mix(mix(base, hex('#e08a2a'), lights * 0.7), hex('#fff2b8'), Math.pow(lights, 3));
    }
    case 'swir': return h < 0.42 ? mix(hex('#06061c'), hex('#1a1046'), h / 0.42) : ramp(SWIR, (h - 0.42) * 1.9 + (m - 0.5) * 0.6);
    case 'storm': {
      const cx = u / 3 - 0.5, cy = v / 3 - 0.5, rr = Math.hypot(cx, cy);
      const ang = Math.atan2(cy, cx) + 5.5 * Math.max(0, 0.55 - rr);
      const su = Math.cos(ang) * rr * 3 + 1.5, sv = Math.sin(ang) * rr * 3 + 1.5;
      const cl = fbm(su * 2.4, sv * 2.4, s + 6);
      const sea = ramp(STORMSEA, h);
      const band = ss(0.46, 0.7, cl + 0.25 * (1 - ss(0.02, 0.4, rr)));
      return mix(sea, WHITE, band * (1 - ss(0, 0.035, 0.035 - rr) * 0.9));
    }
  }
  return [0, 0, 0];
}

// Returns a canvas of synthetic imagery. `cells` draws a solar-cell grid over it.
export function makeImagery(pal, seed, size = 256, cells = false) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  const sc = 3 / size;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const p = pixel(pal, x * sc, y * sc, seed);
      const k = (y * size + x) * 4;
      img.data[k] = p[0]; img.data[k + 1] = p[1]; img.data[k + 2] = p[2]; img.data[k + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  if (cells) {
    const n = 8, step = size / n;
    g.fillStyle = 'rgba(0,0,0,.55)';
    for (let k = 0; k <= n; k++) {
      g.fillRect(Math.round(k * step) - 1, 0, 2, size);
      g.fillRect(0, Math.round(k * step) - 1, size, 2);
    }
    g.fillStyle = 'rgba(255,255,255,.08)';
    for (let k = 0; k < n; k++) g.fillRect(0, Math.round(k * step) + 1, size, 1);
  }
  return c;
}
