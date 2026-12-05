// Two-body Kepler propagation. The objects are fictional; the maths is not.
export const MU = 398600.4418;          // Earth gravitational parameter, km³/s²
export const RE = 6378.137;             // Earth equatorial radius, km
export const EPOCH = Date.UTC(2026, 11, 1, 0, 0, 0);
const D = Math.PI / 180;
const TAU = Math.PI * 2;

export function gmst(t) {
  const jd = t / 86400000 + 2440587.5;
  const g = (280.46061837 + 360.98564736629 * (jd - 2451545)) % 360;
  return g * D;
}

// Position, speed and ground point for elements `el` at time `t` (ms since 1970).
export function propagate(el, t) {
  const { a, e } = el;
  const i = el.i * D, O = el.raan * D, w = el.argp * D;
  const n = Math.sqrt(MU / (a * a * a));
  const dt = (t - EPOCH) / 1000;
  let M = (el.M0 * D + n * dt) % TAU;
  if (M < 0) M += TAU;
  let E = e < 0.8 ? M : Math.PI;
  for (let k = 0; k < 14; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2));
  const r = a * (1 - e * Math.cos(E));
  const u = w + nu;
  const cu = Math.cos(u), su = Math.sin(u), cO = Math.cos(O), sO = Math.sin(O), ci = Math.cos(i), si = Math.sin(i);
  const x = r * (cO * cu - sO * su * ci);
  const y = r * (sO * cu + cO * su * ci);
  const z = r * su * si;
  const th = gmst(t), ct = Math.cos(th), st = Math.sin(th);
  const xe = x * ct + y * st, ye = -x * st + y * ct, ze = z;
  const lat = Math.atan2(ze, Math.hypot(xe, ye)) / D;
  const lon = Math.atan2(ye, xe) / D;
  return {
    r, alt: r - RE,
    v: Math.sqrt(MU * (2 / r - 1 / a)),
    lat, lon, nu, M,
    T: TAU / n,
    toPeri: (TAU - M) / n,
    apo: a * (1 + e) - RE,
    peri: a * (1 - e) - RE,
    ecef: [xe, ye, ze],
  };
}

// Slant range, azimuth and elevation from a ground station (spherical Earth).
export function lookAngles(ecef, st) {
  const p = st.lat * D, l = st.lon * D;
  const cp = Math.cos(p), sp = Math.sin(p), cl = Math.cos(l), sl = Math.sin(l);
  const s = [RE * cp * cl, RE * cp * sl, RE * sp];
  const d = [ecef[0] - s[0], ecef[1] - s[1], ecef[2] - s[2]];
  const range = Math.hypot(d[0], d[1], d[2]);
  const up = d[0] * cp * cl + d[1] * cp * sl + d[2] * sp;
  const east = -d[0] * sl + d[1] * cl;
  const north = -d[0] * sp * cl - d[1] * sp * sl + d[2] * cp;
  let az = Math.atan2(east, north) / D;
  if (az < 0) az += 360;
  return { range, el: Math.asin(up / range) / D, az };
}

// Sub-satellite points over `span` seconds from `t`.
export function groundTrack(el, t, span, steps = 160) {
  const pts = [];
  for (let k = 0; k <= steps; k++) {
    const p = propagate(el, t + (span * k / steps) * 1000);
    pts.push([p.lon, p.lat]);
  }
  return pts;
}

// ── formatting ──
const nf = (d) => new Intl.NumberFormat('en-GB', { minimumFractionDigits: d, maximumFractionDigits: d });
const f0 = nf(0), f1 = nf(1), f2 = nf(2), f3 = nf(3);
export const fmt = {
  km: (v) => `${(v >= 10000 ? f0 : f1).format(v)} km`,
  kms: (v) => `${f3.format(v)} km/s`,
  lat: (v) => `${f2.format(Math.abs(v))}° ${v >= 0 ? 'N' : 'S'}`,
  lon: (v) => `${f2.format(Math.abs(v))}° ${v >= 0 ? 'E' : 'W'}`,
  deg: (v) => `${f2.format(v)}°`,
  ecc: (v) => v.toFixed(4),
  dur(s) {
    s = Math.max(0, Math.round(s));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
    return h ? `${h} h ${String(m).padStart(2, '0')} min` : `${m} min ${String(r).padStart(2, '0')} s`;
  },
};
