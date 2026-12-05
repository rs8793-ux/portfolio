// Hover read-out: a measuring frame opens around the object under the pointer,
// with orbit ellipses and six panels of live, computed views of that object:
// a tracking-camera crop, its orbit to scale, ground track, elevation from the
// station, altitude over one orbit (or synthetic imagery for satellites) and
// the Earth as seen from it. Everything eases in and out; nothing blinks.
import { propagate, lookAngles, groundTrack, fmt, RE } from './orbit.js';
import { PALETTES } from './imagery.js';

const NS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs, parent) => {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.append(n);
  return n;
};
const ease = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
const D = Math.PI / 180;
const INK = '#ecece7';
const DIM = 'rgba(236,236,231,.32)';

function rng(seed) {
  let s = seed * 9301 + 49297;
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
}

// ── panel drawers ───────────────────────────────────────────
function caption(g, w, h, text) {
  g.font = '600 10px Archivo, sans-serif';
  g.fillStyle = 'rgba(0,0,0,.6)';
  const tw = g.measureText(text).width;
  g.fillRect(4, h - 17, tw + 8, 14);
  g.fillStyle = INK;
  g.fillText(text, 8, h - 6.5);
}
function dotGrid(g, w, h, step = 8) {
  g.fillStyle = 'rgba(236,236,231,.22)';
  for (let y = step / 2; y < h; y += step) for (let x = step / 2; x < w; x += step) g.fillRect(x - 0.6, y - 0.6, 1.2, 1.2);
}
function marker(g, x, y) {
  g.fillStyle = INK;
  g.beginPath(); g.arc(x, y, 3.2, 0, Math.PI * 2); g.fill();
  g.strokeStyle = INK; g.lineWidth = 1;
  g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2); g.stroke();
}
function cross(g, x, y) {
  g.strokeStyle = INK; g.lineWidth = 1;
  g.beginPath(); g.moveTo(x - 4, y); g.lineTo(x + 4, y); g.moveTo(x, y - 4); g.lineTo(x, y + 4); g.stroke();
}

const DRAW = {
  cam(g, w, h, s) {
    if (!s.frame) { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); }
    g.strokeStyle = 'rgba(236,236,231,.7)'; g.lineWidth = 1;
    const cx = w / 2, cy = h / 2;
    g.beginPath();
    g.moveTo(cx - 18, cy); g.lineTo(cx - 6, cy); g.moveTo(cx + 6, cy); g.lineTo(cx + 18, cy);
    g.moveTo(cx, cy - 18); g.lineTo(cx, cy - 6); g.moveTo(cx, cy + 6); g.lineTo(cx, cy + 18);
    g.stroke();
    caption(g, w, h, `Tracking camera, ${fmt.km(s.la.range)}`);
  },
  orbit(g, w, h, s) {
    const { a, e } = s.o.el;
    const A = Math.min(w * 0.4, (h * 0.38) / Math.sqrt(1 - e * e));
    const B = A * Math.sqrt(1 - e * e), cx = w / 2 - A * e * 0.5, cy = h / 2 - 5;
    const fx = cx + A * e;
    g.fillStyle = 'rgba(236,236,231,.14)';
    g.beginPath(); g.arc(fx, cy, A * RE / a, 0, Math.PI * 2); g.fill();
    g.strokeStyle = DIM; g.lineWidth = 1; g.stroke();
    g.setLineDash([3, 3]); g.strokeStyle = s.accent; g.lineWidth = 1.3;
    g.beginPath(); g.ellipse(cx, cy, A, B, 0, 0, Math.PI * 2); g.stroke();
    g.setLineDash([]);
    const nu = s.p.nu, r = A * (1 - e * e) / (1 + e * Math.cos(nu));
    const x = fx + r * Math.cos(nu), y = cy - r * Math.sin(nu);
    g.strokeStyle = DIM; g.beginPath(); g.moveTo(fx, cy); g.lineTo(x, y); g.stroke();
    marker(g, x, y);
    caption(g, w, h, 'Orbit to scale, Earth at the focus');
  },
  track(g, w, h, s) {
    dotGrid(g, w, h, 10);
    g.strokeStyle = DIM; g.lineWidth = 1;
    g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
    const X = (lon) => (lon + 180) / 360 * w, Y = (lat) => (90 - lat) / 180 * h;
    g.strokeStyle = s.accent; g.lineWidth = 1.4;
    g.beginPath();
    let prev = null;
    for (const [lon, lat] of s.trackPts) {
      if (prev === null || Math.abs(lon - prev) > 180) g.moveTo(X(lon), Y(lat)); else g.lineTo(X(lon), Y(lat));
      prev = lon;
    }
    g.stroke();
    cross(g, X(s.station.lon), Y(s.station.lat));
    marker(g, X(s.p.lon), Y(s.p.lat));
    caption(g, w, h, 'Ground track, next orbit');
  },
  elev(g, w, h, s) {
    dotGrid(g, w, h, 10);
    const Y = (el) => h / 2 - (el / 90) * (h / 2 - 8);
    g.fillStyle = 'rgba(236,236,231,.08)';
    g.fillRect(0, 0, w, h / 2);
    g.strokeStyle = DIM; g.lineWidth = 1; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
    g.strokeStyle = s.accent; g.lineWidth = 1.4; g.beginPath();
    s.elev.forEach((el, k) => { const x = k / (s.elev.length - 1) * w; k ? g.lineTo(x, Y(el)) : g.moveTo(x, Y(el)); });
    g.stroke();
    marker(g, 6, Y(s.la.el));
    g.font = '600 10px Archivo, sans-serif'; g.fillStyle = 'rgba(236,236,231,.7)';
    g.fillText('horizon', w - 42, h / 2 - 4);
    caption(g, w, h, `Elevation from ${s.station.name}, next 6 h`);
  },
  alt(g, w, h, s) {
    dotGrid(g, w, h, 10);
    const lo = Math.min(...s.alt), hi = Math.max(...s.alt), span = Math.max(1, hi - lo);
    const Y = (v) => h - 24 - ((v - lo) / span) * (h - 40);
    g.strokeStyle = s.accent; g.lineWidth = 1.4; g.beginPath();
    s.alt.forEach((v, k) => { const x = k / (s.alt.length - 1) * w; k ? g.lineTo(x, Y(v)) : g.moveTo(x, Y(v)); });
    g.stroke();
    marker(g, ((s.p.M / (Math.PI * 2)) % 1) * w, Y(s.p.alt));
    g.font = '600 10px Archivo, sans-serif'; g.fillStyle = 'rgba(236,236,231,.7)';
    g.fillText(fmt.km(hi), 6, 12);
    caption(g, w, h, 'Altitude over one orbit');
  },
  img(g, w, h, s) {
    if (!s.imgBase) {
      g.imageSmoothingEnabled = false;
      const side = 72, ox = ((s.p.lon + 180) / 360) * (256 - side), oy = ((90 - s.p.lat) / 180) * (256 - side * h / w);
      g.drawImage(s.raw, ox, oy, side, side * h / w, 0, 0, w, h);
      s.imgBase = g.getImageData(0, 0, g.canvas.width, g.canvas.height);
    } else g.putImageData(s.imgBase, 0, 0);
    caption(g, w, h, `${PALETTES[s.o.palette].label}, synthetic`);
  },
  globe(g, w, h, s) {
    const R = Math.min(w, h) * 0.4, cx = w / 2, cy = h / 2 - 4;
    const p0 = s.p.lat * D, l0 = s.p.lon * D, sp0 = Math.sin(p0), cp0 = Math.cos(p0);
    const proj = (lat, lon) => {
      const p = lat * D, l = lon * D - l0;
      const cosc = sp0 * Math.sin(p) + cp0 * Math.cos(p) * Math.cos(l);
      return [cx + R * Math.cos(p) * Math.sin(l), cy - R * (cp0 * Math.sin(p) - sp0 * Math.cos(p) * Math.cos(l)), cosc > 0];
    };
    g.fillStyle = 'rgba(236,236,231,.06)';
    g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
    g.strokeStyle = DIM; g.lineWidth = 1; g.stroke();
    g.fillStyle = 'rgba(236,236,231,.42)';
    for (let lat = -75; lat <= 75; lat += 15) for (let lon = -180; lon < 180; lon += 5) { const [x, y, v] = proj(lat, lon); if (v) g.fillRect(x - 0.5, y - 0.5, 1, 1); }
    for (let lon = -180; lon < 180; lon += 30) for (let lat = -84; lat <= 84; lat += 3) { const [x, y, v] = proj(lat, lon); if (v) g.fillRect(x - 0.5, y - 0.5, 1, 1); }
    g.strokeStyle = s.accent; g.lineWidth = 1.3; g.beginPath();
    let pen = false;
    for (const [lon, lat] of s.trackPts) { const [x, y, v] = proj(lat, lon); if (v) { pen ? g.lineTo(x, y) : g.moveTo(x, y); pen = true; } else pen = false; }
    g.stroke();
    // footprint: the patch of Earth the object can see from its altitude
    const lam = Math.acos(RE / s.p.r);
    g.setLineDash([3, 3]); g.strokeStyle = INK;
    g.beginPath(); g.arc(cx, cy, R * Math.sin(lam), 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
    const [sx, sy, sv] = proj(s.station.lat, s.station.lon);
    if (sv) cross(g, sx, sy);
    marker(g, cx, cy);
    caption(g, w, h, 'Earth below it, and its footprint');
  },
};

export function createBurst(svg, layer, { station, reduce }) {
  let cur = null;
  const leaving = [];

  const lines = (e, p, la) => [
    [`range ${fmt.km(la.range)}`, `el ${la.el.toFixed(1)}°  az ${la.az.toFixed(1)}°`],
    [`apogee ${fmt.km(p.apo)}`, `perigee ${fmt.km(p.peri)}`],
    [`lat ${fmt.lat(p.lat)}`, `lon ${fmt.lon(p.lon)}`],
    [`T ${fmt.dur(p.T)}`, `perigee in ${fmt.dur(p.toPeri)}`],
    [`alt ${fmt.km(p.alt)}`, `v ${fmt.kms(p.v)}`],
    [`i ${fmt.deg(e.o.el.i)}  e ${fmt.ecc(e.o.el.e)}`, `footprint ${fmt.km(Math.acos(RE / p.r) * RE * 2)} across`],
  ];

  function spawn(e, simT, rs) {
    const r = rng(e.k + 3);
    const g = svgEl('g', {}, svg);
    const hl = document.createElement('div');
    layer.append(hl);
    const o = e.o.el;
    const p0 = propagate(o, simT);
    const periStart = simT - (p0.M / (Math.PI * 2)) * p0.T * 1000;
    const S = {
      o: e.o, raw: e.raw, accent: e.accent, station,
      trackPts: groundTrack(o, simT, Math.min(p0.T, 86400), 160),
      elev: Array.from({ length: 121 }, (_, k) => lookAngles(propagate(o, simT + k * 180000).ecef, station).el),
      alt: Array.from({ length: 101 }, (_, k) => propagate(o, periStart + (k / 100) * p0.T * 1000).alt),
    };
    const parts = { rays: [], boxes: [] };
    parts.ell = [0, 1].map((k) => svgEl('ellipse', { fill: 'none', stroke: 'rgba(236,236,231,.55)', 'stroke-width': 1, 'stroke-dasharray': k ? '2 6' : '6 5' }, g));
    parts.orbDot = svgEl('circle', { r: 3.5, fill: INK }, g);
    parts.orbSq = svgEl('rect', { width: 6, height: 6, fill: INK }, g);
    for (let k = 0; k < 2; k++) parts.rays.push({ a: r() * Math.PI, n: svgEl('line', { stroke: 'rgba(236,236,231,.4)', 'stroke-width': 1, 'stroke-dasharray': '4 5' }, g) });
    parts.frame = svgEl('rect', { fill: 'none', stroke: 'rgba(236,236,231,.85)', 'stroke-width': 1 }, g);
    parts.handles = [0, 1, 2, 3, 4, 5].map(() => svgEl('rect', { width: 6, height: 6, fill: '#000', stroke: INK, 'stroke-width': 1 }, g));

    const kinds = ['cam', 'orbit', 'track', 'elev', e.raw ? 'img' : 'alt', 'globe'];
    const bw = Math.round(Math.max(150, Math.min(196, rs * 0.9))), bh = Math.round(bw * 0.64);
    kinds.forEach((kind, k) => {
      // two columns of three either side of the object, with a little jitter
      const side = k % 2 ? 1 : -1, row = Math.floor(k / 2) - 1;
      const jx = (r() - 0.5) * 26, jy = (r() - 0.5) * 18;
      const div = document.createElement('div');
      div.className = 'bx';
      div.style.width = `${bw}px`; div.style.height = `${bh}px`;
      const c = document.createElement('canvas');
      c.width = bw * 2; c.height = bh * 2;
      div.append(c);
      hl.append(div);
      const ctx = c.getContext('2d');
      ctx.scale(2, 2);
      const b = {
        kind, div, ctx, w: bw, h: bh, side, row, jx, jy, delay: 90 + k * 75,
        ray: svgEl('line', { stroke: 'rgba(236,236,231,.4)', 'stroke-width': 1, 'stroke-dasharray': '3 4' }, g),
        label: svgEl('text', { class: 'bl' }, g),
        st: { ...S },
      };
      b.t1 = svgEl('tspan', {}, b.label);
      b.t2 = svgEl('tspan', {}, b.label);
      parts.boxes.push(b);
    });
    parts.title = svgEl('text', { class: 'bt' }, g);
    parts.title.textContent = e.o.name;
    parts.role = svgEl('text', { class: 'br' }, g);
    parts.role.textContent = `${e.o.role}   ${e.o.cat}`;
    parts.foot = svgEl('text', { class: 'bl', 'text-anchor': 'end' }, g);
    cur = { e, g, hl, born: performance.now(), parts, dataAt: 0 };
  }

  function dismiss() {
    if (!cur) return;
    leaving.push({ g: cur.g, hl: cur.hl, at: performance.now() });
    cur = null;
  }
  function set(e, simT, rs) {
    if (cur && cur.e === e) return;
    dismiss();
    if (e) spawn(e, simT, rs);
  }

  function update(simT, c, rs, mouse, W, H) {
    const now = performance.now();
    for (let k = leaving.length - 1; k >= 0; k--) {
      const t = (now - leaving[k].at) / 200;
      if (t >= 1 || reduce) { leaving[k].g.remove(); leaving[k].hl.remove(); leaving.splice(k, 1); }
      else { leaving[k].g.setAttribute('opacity', String(1 - t)); leaving[k].hl.style.opacity = String(1 - t); }
    }
    if (!cur || !c) return;
    const { e, parts } = cur;
    const age = reduce ? 1e4 : now - cur.born;
    const o = e.o.el;
    const p = propagate(o, simT);

    const gk = ease(age / 320);
    const fw = rs * 1.9 * (0.35 + 0.65 * gk), fh = rs * 1.25 * (0.35 + 0.65 * gk);
    const fx = c.x - fw / 2, fy = c.y - fh / 2;
    parts.frame.setAttribute('x', fx); parts.frame.setAttribute('y', fy);
    parts.frame.setAttribute('width', fw); parts.frame.setAttribute('height', fh);
    parts.frame.setAttribute('opacity', gk);
    const hp = [[fx, fy], [fx + fw, fy], [fx, fy + fh], [fx + fw, fy + fh], [fx + fw / 2, fy], [fx + fw / 2, fy + fh]];
    parts.handles.forEach((h, k) => { h.setAttribute('x', hp[k][0] - 3); h.setAttribute('y', hp[k][1] - 3); h.setAttribute('opacity', gk); });

    const ek = ease((age - 60) / 600);
    const spin = reduce ? 0 : now * 0.004;
    const tilt = Math.max(0.22, Math.abs(Math.cos(o.i * D)));
    const rot = (o.raan % 180) - 90;
    const ells = [[rs * 1.45, rs * 1.45 * tilt, rot + spin], [rs * 2.2, rs * 2.2 * Math.sqrt(1 - o.e * o.e) * Math.max(0.35, tilt), rot + 35 - spin * 0.6]];
    parts.ell.forEach((n, k) => {
      const [rx, ry, a] = ells[k];
      n.setAttribute('cx', c.x); n.setAttribute('cy', c.y);
      n.setAttribute('rx', rx * (0.6 + 0.4 * ek)); n.setAttribute('ry', ry * (0.6 + 0.4 * ek));
      n.setAttribute('transform', `rotate(${a} ${c.x} ${c.y})`);
      n.setAttribute('opacity', ek);
    });
    {
      const [rx, ry, a] = ells[0];
      const ca = Math.cos(a * D), sa = Math.sin(a * D);
      const px = Math.cos(p.nu) * rx, py = -Math.sin(p.nu) * ry;
      parts.orbDot.setAttribute('cx', c.x + px * ca - py * sa);
      parts.orbDot.setAttribute('cy', c.y + px * sa + py * ca);
      parts.orbDot.setAttribute('opacity', ek);
      const [rx2, ry2, a2] = ells[1];
      const c2 = Math.cos(a2 * D), s2 = Math.sin(a2 * D);
      const qx = -Math.cos(p.nu) * rx2, qy = Math.sin(p.nu) * ry2;
      parts.orbSq.setAttribute('x', c.x + qx * c2 - qy * s2 - 3);
      parts.orbSq.setAttribute('y', c.y + qx * s2 + qy * c2 - 3);
      parts.orbSq.setAttribute('opacity', ek);
    }
    for (const ray of parts.rays) {
      const L = rs * 3 * ek, dx = Math.cos(ray.a) * L, dy = Math.sin(ray.a) * L;
      ray.n.setAttribute('x1', c.x - dx); ray.n.setAttribute('y1', c.y - dy);
      ray.n.setAttribute('x2', c.x + dx); ray.n.setAttribute('y2', c.y + dy);
    }

    const fresh = now - cur.dataAt > 100;
    let L = null, la = null;
    if (fresh) { la = lookAngles(p.ecef, station); L = lines(e, p, la); cur.dataAt = now; }

    parts.boxes.forEach((b, k) => {
      const bk = ease((age - b.delay) / 420);
      const gx = Math.max(rs * 1.05, 70) + 18;
      let bx = (b.side > 0 ? c.x + gx : c.x - gx - b.w) + b.jx;
      let by = c.y + b.row * (b.h + 44) - b.h / 2 + b.jy + (b.side > 0 ? 16 : -16);
      bx = Math.max(10, Math.min(W - b.w - 10, bx));
      by = Math.max(46, Math.min(H - b.h - 10, by));
      b.div.style.transform = `translate(${bx}px,${by}px) scale(${0.9 + 0.1 * bk})`;
      b.div.style.opacity = bk;
      b.t1.setAttribute('x', bx); b.t1.setAttribute('y', by - 20);
      b.t2.setAttribute('x', bx); b.t2.setAttribute('y', by - 6);
      b.label.setAttribute('opacity', bk);
      if (mouse) {
        b.ray.setAttribute('x1', mouse.x); b.ray.setAttribute('y1', mouse.y);
        b.ray.setAttribute('x2', bx + b.w / 2); b.ray.setAttribute('y2', by + b.h / 2);
        b.ray.setAttribute('opacity', bk * 0.9);
      } else b.ray.setAttribute('opacity', 0);
      if (L) {
        const [a, z] = L[k % L.length];
        b.t1.textContent = a; b.t2.textContent = z;
        b.st.p = p; b.st.la = la;
        if (b.kind !== 'cam') {
          b.ctx.clearRect(0, 0, b.w, b.h);
          DRAW[b.kind](b.ctx, b.w, b.h, b.st);
        }
      }
    });

    const tk = ease((age - 40) / 300);
    parts.title.setAttribute('x', fx); parts.title.setAttribute('y', fy - 30);
    parts.role.setAttribute('x', fx); parts.role.setAttribute('y', fy - 12);
    parts.foot.setAttribute('x', fx + fw); parts.foot.setAttribute('y', fy + fh + 18);
    if (L) parts.foot.textContent = `${fmt.lat(p.lat)}  ${fmt.lon(p.lon)}   alt ${fmt.km(p.alt)}`;
    for (const n of [parts.title, parts.role, parts.foot]) n.setAttribute('opacity', tk);
  }

  // Called right after the WebGL frame is drawn, while the canvas still holds it.
  function capture(gl, c, rs, dpr) {
    if (!cur || !c) return;
    const b = cur.parts.boxes.find((x) => x.kind === 'cam');
    if (!b || !b.st.la) return;
    const side = rs * 2.3, sh = side * b.h / b.w;
    const g = b.ctx;
    g.save();
    g.filter = 'grayscale(1) contrast(1.35)';
    g.drawImage(gl, (c.x - side / 2) * dpr, (c.y - sh / 2) * dpr, side * dpr, sh * dpr, 0, 0, b.w, b.h);
    g.restore();
    b.st.frame = true;
    DRAW.cam(g, b.w, b.h, b.st);
  }

  return { set, update, capture };
}
