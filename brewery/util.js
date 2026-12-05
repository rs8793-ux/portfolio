export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const $ = (s, r = document) => r.querySelector(s);
export const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const expoOut = t => t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
export const p3out = t => 1 - Math.pow(1 - t, 3);

/* the visitor's pass, kept in this browser only */
const KEY = 'lowweir-pass';
const listeners = new Set();
export function getPass() {
  let p = null;
  try { p = JSON.parse(localStorage.getItem(KEY)); } catch { }
  if (!p || typeof p !== 'object') p = {};
  if (!p.no) { p.no = String(1000 + Math.floor(Math.random() * 8999)); }
  if (!['Tour', 'Tasting', 'Brew day'].includes(p.tier)) p.tier = 'Tour';
  if (typeof p.name !== 'string') p.name = '';
  return p;
}
export function setPass(patch) {
  const p = { ...getPass(), ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { }
  listeners.forEach(f => f(p));
  return p;
}
export const onPass = f => { listeners.add(f); f(getPass()); };
