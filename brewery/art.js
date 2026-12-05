/* Letterpress beer labels, drawn on canvas.
   Every label is two inks on kraft: the style ink (its colour says what is in the bottle) and press black.
   Each ink is its own layer, so the print view can lay them down one pass at a time. */
import { BREW, BEERS, STYLES } from './data.js';

export const INK = {
  amber: '#c98a2c', malt: '#8b3122', hop: '#44662a', straw: '#e0b54a', roast: '#3a2417',
  black: '#1c1814', kraft: '#e8d6b3', foam: '#f7f2e7'
};
export const INKNAME = { amber: 'Amber', malt: 'Malt red', hop: 'Hop green', straw: 'Straw', roast: 'Roast', black: 'Press black' };
// on these inks the type is knocked out to the kraft underneath; on the light ones it is printed in black
const DARK = new Set(['malt', 'hop', 'roast']);
const SERIF = "'Fraunces', Georgia, serif";
const MONO = "'Courier Prime', 'Courier New', monospace";

function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
let seed = 1;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function fit(x, text, maxW, size, weight, font) {
  x.font = `${weight} ${size}px ${font}`;
  const w = x.measureText(text).width;
  if (w > maxW) { size *= maxW / w; x.font = `${weight} ${size}px ${font}`; }
  return size;
}
function spaced(x, text, px, py, track) {   // letter-spaced text, left aligned
  let cx = px; for (const ch of text) { x.fillText(ch, cx, py); cx += x.measureText(ch).width + track; }
  return cx - track - px;
}
function regMark(x, px, py, r) {
  x.lineWidth = Math.max(1, r * .12);
  x.beginPath(); x.arc(px, py, r * .55, 0, Math.PI * 2); x.moveTo(px - r, py); x.lineTo(px + r, py); x.moveTo(px, py - r); x.lineTo(px, py + r); x.stroke();
}
/* a label panel with the corners notched inwards, like a cut ticket */
function ticket(x, px, py, w, h, r) {
  x.beginPath();
  x.moveTo(px + r, py); x.lineTo(px + w - r, py); x.arc(px + w, py, r, Math.PI, Math.PI / 2, true);
  x.lineTo(px + w, py + h - r); x.arc(px + w, py + h, r, -Math.PI / 2, Math.PI, true);
  x.lineTo(px + r, py + h); x.arc(px, py + h, r, 0, -Math.PI / 2, true);
  x.lineTo(px, py + r); x.arc(px, py, r, Math.PI / 2, 0, true); x.closePath();
}

/* ---------- the press leaves its marks ---------- */
function inkTexture(c, k = 1) {
  const x = c.getContext('2d'), W = c.width, H = c.height;
  x.save(); x.globalCompositeOperation = 'destination-out';
  // uneven ink: soft thin patches where the roller was starved
  for (let i = 0; i < 46 * k; i++) {
    const px = rnd() * W, py = rnd() * H, r = 30 + rnd() * 130;
    const g = x.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, `rgba(0,0,0,${.08 + rnd() * .16})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2);
  }
  // roller streaks across the sheet
  for (let i = 0; i < 16 * k; i++) { x.fillStyle = `rgba(0,0,0,${.03 + rnd() * .06})`; x.fillRect(0, rnd() * H, W, 1 + rnd() * 3); }
  // specks where the paper's tooth didn't take ink
  const n = W * H / 900 * .6;
  for (let i = 0; i < n; i++) { x.globalAlpha = .25 + rnd() * .6; x.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 2, 1 + rnd() * 2); }
  x.restore();
}
/* the bite: a thin shadow on the top-left wall of every stroke, as if the type were pressed into the board */
function impression(c) {
  const t = cv(c.width, c.height), tx = t.getContext('2d');
  tx.drawImage(c, 0, 0); tx.globalCompositeOperation = 'source-in'; tx.fillStyle = 'rgba(70,45,20,.34)'; tx.fillRect(0, 0, t.width, t.height);
  const x = c.getContext('2d'); x.save(); x.globalCompositeOperation = 'destination-over';
  x.drawImage(t, -1.6, -1.8); x.restore();
}
function finish(c, k) { inkTexture(c, k); impression(c); return c; }

/* ---------- engraved ornaments, inside a round seal ---------- */
function motif(x, kind, cx, cy, R, color) {
  x.save(); x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.clip();
  x.fillStyle = color; x.strokeStyle = color; x.lineCap = 'round'; x.lineJoin = 'round';
  const lw = R * .045; x.lineWidth = lw;
  if (kind === 'sun') {
    x.beginPath(); x.arc(cx, cy + R * .25, R * .38, Math.PI, 0); x.fill();
    for (let i = 0; i <= 12; i++) { const a = Math.PI + i / 12 * Math.PI; x.beginPath(); x.moveTo(cx + Math.cos(a) * R * .48, cy + R * .25 + Math.sin(a) * R * .48); x.lineTo(cx + Math.cos(a) * R * .9, cy + R * .25 + Math.sin(a) * R * .9); x.stroke(); }
    for (let i = 0; i < 4; i++) x.fillRect(cx - R, cy + R * (.36 + i * .14), R * 2, lw * (1.6 - i * .3));
  } else if (kind === 'rays') {
    for (let i = 0; i < 26; i++) { const a = Math.PI + i / 25 * Math.PI; x.beginPath(); x.moveTo(cx, cy + R * .7); x.lineTo(cx + Math.cos(a) * R * 2, cy + R * .7 + Math.sin(a) * R * 2); x.lineWidth = i % 2 ? lw * .7 : lw * 2.2; x.stroke(); }
    x.fillRect(cx - R, cy + R * .7, R * 2, R);
  } else if (kind === 'rings') {
    for (let r = R * .12; r < R; r += R * .13) { x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.lineWidth = lw * (1.6 - r / R); x.stroke(); }
    x.beginPath(); x.arc(cx, cy, R * .08, 0, Math.PI * 2); x.fill();
  } else if (kind === 'bricks') {
    const bh = R * .2, bw = R * .44, g = lw * 1.3;
    for (let row = -6; row < 6; row++) for (let col = -4; col < 4; col++) {
      const ox = (row % 2 ? bw / 2 : 0); x.fillRect(cx + col * bw + ox + g / 2, cy + row * bh + g / 2, bw - g, bh - g);
    }
  } else if (kind === 'waves') {
    x.lineWidth = lw * 1.4;
    for (let k = -6; k <= 6; k++) { x.beginPath(); for (let i = 0; i <= 40; i++) { const u = -R + i / 40 * R * 2; x.lineTo(cx + u, cy + k * R * .16 + Math.sin(u / R * 7 + k) * R * .05); } x.stroke(); }
  } else if (kind === 'zigzag') {
    x.lineWidth = lw * 1.6; x.lineJoin = 'miter';
    for (let k = -6; k <= 6; k++) { x.beginPath(); for (let i = 0; i <= 10; i++) x.lineTo(cx - R + i * R * .2, cy + k * R * .2 + (i % 2) * R * .1); x.stroke(); }
  } else if (kind === 'hop') {
    // a hop cone: overlapping bracts, widest in the middle
    x.beginPath(); x.moveTo(cx, cy - R * .8); x.quadraticCurveTo(cx + R * .12, cy - R * .95, cx + R * .3, cy - R * .9); x.lineWidth = lw * 1.2; x.stroke();
    const rows = 7;
    for (let r = rows - 1; r >= 0; r--) {
      const t = r / (rows - 1), yy = cy - R * .62 + t * R * 1.3, wid = Math.sin(.25 + t * 2.4) * R * .42 + R * .08, n = r % 2 ? 3 : 2;
      for (let k = 0; k < n; k++) {
        const bx = cx + (k - (n - 1) / 2) * wid * .62;
        x.beginPath(); x.moveTo(bx - wid * .34, yy - R * .1); x.quadraticCurveTo(bx - wid * .3, yy + R * .2, bx, yy + R * .24); x.quadraticCurveTo(bx + wid * .3, yy + R * .2, bx + wid * .34, yy - R * .1); x.closePath();
        x.fill(); x.save(); x.globalCompositeOperation = 'destination-out'; x.lineWidth = lw * .8; x.stroke(); x.restore();
      }
    }
  } else if (kind === 'leaf') {
    // a three-lobed hop leaf with its veins cut out
    const lobe = (a, len, w) => { x.save(); x.translate(cx, cy + R * .3); x.rotate(a); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-w, -len * .3, -w * .7, -len * .85, 0, -len); x.bezierCurveTo(w * .7, -len * .85, w, -len * .3, 0, 0); x.fill(); x.restore(); };
    lobe(0, R * 1.05, R * .42); lobe(-1.05, R * .8, R * .34); lobe(1.05, R * .8, R * .34);
    x.save(); x.globalCompositeOperation = 'destination-out'; x.lineWidth = lw;
    [[0, 1], [-1.05, .76], [1.05, .76]].forEach(([a, l]) => { x.beginPath(); x.moveTo(cx, cy + R * .3); x.lineTo(cx + Math.sin(a) * R * l, cy + R * .3 - Math.cos(a) * R * l); x.stroke(); });
    x.restore();
    x.lineWidth = lw * 1.4; x.beginPath(); x.moveTo(cx, cy + R * .3); x.lineTo(cx, cy + R); x.stroke();
  } else if (kind === 'wheat') {
    x.lineWidth = lw * 1.1; x.beginPath(); x.moveTo(cx, cy + R); x.quadraticCurveTo(cx + R * .05, cy, cx, cy - R * .78); x.stroke();
    for (let i = 0; i < 7; i++) {
      const yy = cy - R * .66 + i * R * .19;
      [-1, 1].forEach(s => { x.save(); x.translate(cx + s * R * .02, yy); x.rotate(s * .55); x.beginPath(); x.ellipse(s * R * .1, 0, R * .13, R * .055, 0, 0, Math.PI * 2); x.fill(); x.restore();
        x.beginPath(); x.moveTo(cx + s * R * .2, yy - R * .03); x.lineTo(cx + s * R * .42, yy - R * .2); x.lineWidth = lw * .5; x.stroke(); });
    }
  } else if (kind === 'moon') {
    x.beginPath(); x.arc(cx - R * .08, cy, R * .5, 0, Math.PI * 2); x.fill();
    x.save(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(cx + R * .14, cy - R * .12, R * .44, 0, Math.PI * 2); x.fill(); x.restore();
    const star = (sx, sy, s) => { x.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, r = i % 2 ? s * .32 : s; x.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); } x.closePath(); x.fill(); };
    star(cx + R * .5, cy - R * .45, R * .12); star(cx + R * .62, cy + R * .18, R * .07); star(cx + R * .22, cy + R * .52, R * .09);
    for (let i = 0; i < 3; i++) x.fillRect(cx - R, cy + R * (.72 + i * .1), R * 2, lw);
  }
  x.restore();
  // the seal's double ring
  x.strokeStyle = color; x.lineWidth = lw * 1.6; x.beginPath(); x.arc(cx, cy, R + lw * 3, 0, Math.PI * 2); x.stroke();
  x.lineWidth = lw * .7; x.beginPath(); x.arc(cx, cy, R + lw * 6, 0, Math.PI * 2); x.stroke();
}

/* ---------- labels ---------- */
export function posterLayers(item, W = 1280, H = 720) {
  seed = 7 + (item.i || 0) * 131;
  if (item.lineup) return rangeLayers(W, H);
  const b = item, ink = b.ink, dark = DARK.has(ink);
  const LC = cv(W, H), LK = cv(W, H), xc = LC.getContext('2d'), xk = LK.getContext('2d');
  xk.fillStyle = xk.strokeStyle = INK.black;
  // type that sits on the panel is cut out of the style ink when the ink is dark, printed in black when it's light
  const onPanel = fn => { if (dark) { xc.save(); xc.globalCompositeOperation = 'destination-out'; xc.fillStyle = xc.strokeStyle = '#000'; fn(xc); xc.restore(); } else { xk.save(); fn(xk); xk.restore(); } };

  const px = W * .05, py = H * .1, pw = W * .55, ph = H * .8, nr = H * .055;
  // style ink: the panel and the seal
  xc.fillStyle = INK[ink]; ticket(xc, px, py, pw, ph, nr); xc.fill();
  const sx = W * .8, sy = H * .335, sR = H * .19;
  motif(xc, b.motif, sx, sy, sR, ink === 'straw' ? INK.amber : INK[ink]);

  onPanel(x => {
    x.lineWidth = 2; ticket(x, px + 16, py + 16, pw - 32, ph - 32, nr - 6); x.stroke();
    x.font = `700 ${H * .032}px ${MONO}`; x.textBaseline = 'alphabetic';
    spaced(x, BREW.full.toUpperCase(), px + W * .04, py + H * .11, H * .006);
    // the beer's name, one word to a line, as big as it will go
    const words = b.name.split(' '), maxW = pw - W * .08;
    let size = H * .2; words.forEach(w => { x.font = `900 ${size}px ${SERIF}`; const ww = x.measureText(w).width; if (ww > maxW) size *= maxW / ww; });
    x.font = `900 ${size}px ${SERIF}`;
    let y = py + H * .14 + size * .86;
    words.forEach(w => { x.fillText(w, px + W * .036, y); y += size * .9; });
    x.font = `italic 400 ${H * .062}px ${SERIF}`; x.fillText(b.style, px + W * .04, y + H * .02);
    x.fillRect(px + W * .04, py + ph - H * .125, pw - W * .08, 2);
    x.font = `400 ${H * .03}px ${MONO}`;
    spaced(x, `BATCH No. ${String(b.i).padStart(2, '0')}   BREWED AT ${BREW.place.toUpperCase()}`, px + W * .04, py + ph - H * .07, H * .004);
  });

  // black: the outer rule, the numbers, the marks
  xk.lineWidth = 3; xk.strokeRect(W * .018, H * .03, W * .964, H * .94); xk.lineWidth = 1; xk.strokeRect(W * .026, H * .044, W * .948, H * .912);
  const dx = W * .655, dw = W * .3;
  xk.textBaseline = 'alphabetic';
  xk.font = `700 ${H * .1}px ${MONO}`; xk.fillText(`${b.abv.toFixed(1)}%`, dx, H * .7);
  xk.font = `400 ${H * .032}px ${MONO}`; xk.textAlign = 'right'; xk.fillText('ALC./VOL.', dx + dw, H * .7); xk.textAlign = 'left';
  xk.fillRect(dx, H * .725, dw, 2);
  const row = (k, v, y) => { xk.font = `700 ${H * .028}px ${MONO}`; xk.fillText(k, dx, y); fit(xk, v.toUpperCase(), dw * .7, H * .028, 400, MONO); xk.textAlign = 'right'; xk.fillText(v.toUpperCase(), dx + dw, y); xk.textAlign = 'left'; };
  row('IBU', String(b.ibu), H * .775); row('HOPS', b.hops, H * .82); row('MALT', b.malt, H * .865);
  xk.font = `400 ${H * .028}px ${MONO}`; xk.textAlign = 'right'; xk.fillText('440 ML', dx + dw, H * .92); xk.textAlign = 'left';
  xk.fillText(STYLES[ink].label.toUpperCase(), dx, H * .92);
  regMark(xk, W * .0095, H * .5, H * .016); regMark(xk, W * .9905, H * .5, H * .016);

  finish(LC, 1); finish(LK, .5);
  // the colour plate never lands exactly on the black: a slight misregistration, different on every label
  const off = [(rnd() - .5) * 9, (rnd() - .5) * 6];
  return [{ ink, c: LC, off }, { ink: 'black', c: LK, off: [0, 0] }];
}

/* sheet one: the whole range on a single tap list */
function rangeLayers(W, H) {
  const LC = cv(W, H), LK = cv(W, H), xc = LC.getContext('2d'), xk = LK.getContext('2d');
  xc.fillStyle = INK.malt; xk.fillStyle = xk.strokeStyle = INK.black;
  fit(xc, 'Low Weir', W * .56, H * .25, 900, SERIF); xc.fillText('Low Weir', W * .05, H * .3);
  // a malt red seal, the words cut out of it
  const sx = W * .84, sy = H * .2, sR = H * .13;
  xc.beginPath(); xc.arc(sx, sy, sR, 0, Math.PI * 2); xc.fill();
  xc.save(); xc.globalCompositeOperation = 'destination-out'; xc.textAlign = 'center';
  xc.font = `900 ${H * .075}px ${SERIF}`; xc.fillText('Tap', sx, sy - H * .005); xc.font = `700 ${H * .03}px ${MONO}`; xc.fillText('LIST', sx, sy + H * .05);
  xc.lineWidth = 2; xc.strokeStyle = '#000'; xc.beginPath(); xc.arc(sx, sy, sR - 9, 0, Math.PI * 2); xc.stroke(); xc.restore();
  xk.lineWidth = 3; xk.strokeRect(W * .018, H * .03, W * .964, H * .94); xk.lineWidth = 1; xk.strokeRect(W * .026, H * .044, W * .948, H * .912);
  xk.font = `400 ${H * .03}px ${MONO}`;
  spaced(xk, `BREWING CO.   ${BREW.place.toUpperCase()}   THE FULL RANGE, ${BEERS.length} BEERS`, W * .055, H * .375, H * .004);
  const cols = [['amber', 'hop'], ['malt', 'straw'], ['roast']];
  cols.forEach((grp, k) => {
    const cx = W * (.055 + k * .31), cw = W * .27; let y = H * .48;
    grp.forEach(st => {
      xc.fillRect(cx, y - H * .028, H * .022, H * .022);
      xk.font = `700 ${H * .028}px ${MONO}`; spaced(xk, STYLES[st].label.toUpperCase(), cx + H * .035, y - H * .006, H * .003);
      xk.fillRect(cx, y + H * .012, cw, 1.5); y += H * .07;
      BEERS.filter(b => b.ink === st).forEach(b => {
        xk.font = `600 ${H * .05}px ${SERIF}`; xk.fillText(b.name, cx, y);
        xk.font = `400 ${H * .03}px ${MONO}`; xk.textAlign = 'right'; xk.fillText(`${b.abv.toFixed(1)}%`, cx + cw, y); xk.textAlign = 'left';
        y += H * .066;
      });
      y += H * .04;
    });
  });
  regMark(xk, W * .0095, H * .5, H * .016); regMark(xk, W * .9905, H * .5, H * .016);
  finish(LC, 1); finish(LK, .5);
  return [{ ink: 'malt', c: LC, off: [4, -3] }, { ink: 'black', c: LK, off: [0, 0] }];
}

/* kraft board with a little fibre in it */
function kraft(x, W, H) {
  x.fillStyle = INK.kraft; x.fillRect(0, 0, W, H);
  for (let i = 0; i < W * H / 300; i++) { x.fillStyle = `rgba(90,60,25,${.04 + rnd() * .07})`; x.fillRect(rnd() * W, rnd() * H, 1, 1); }
  for (let i = 0; i < W * H / 2600; i++) {
    x.strokeStyle = rnd() < .5 ? `rgba(110,75,35,${.08 + rnd() * .1})` : `rgba(255,245,225,${.1 + rnd() * .15})`;
    x.lineWidth = .7; const px = rnd() * W, py = rnd() * H, a = rnd() * Math.PI, l = 3 + rnd() * 9;
    x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
  }
}
/* the finished label: both inks pressed into kraft, each at its own offset */
export function flatten(layers, W, H, offsets) {
  const c = cv(W, H), x = c.getContext('2d');
  kraft(x, W, H);
  x.globalCompositeOperation = 'multiply';
  layers.forEach((l, k) => { const o = offsets?.[k] || l.off || [0, 0]; x.drawImage(l.c, o[0], o[1], W, H); });
  x.globalCompositeOperation = 'source-over';
  return c;
}
export function paperTexture(W, H) { const c = cv(W, H); seed = 3; kraft(c.getContext('2d'), W, H); return c; }

/* ---------- beer mats: the right wheel shows each beer poured into its own glass ---------- */
// half-width of each glass at t (0 = rim, 1 = foot), as a fraction of the mat; bowl = where the beer can go
const GLASS = {
  pint: { w: t => .165 - .045 * t, bowl: 1 },
  nonic: { w: t => (t > .08 && t < .2 ? .185 : .17 - .05 * t), bowl: 1 },
  tulip: { w: t => t < .62 ? .15 + Math.sin(t / .62 * Math.PI * .8) * .05 - t * .06 : t < .7 ? .12 - (t - .62) * 1.2 : t < .95 ? .016 : .13, bowl: .68 },
  flute: { w: t => t < .86 ? .105 - .055 * t : t < .95 ? .016 : .1, bowl: .84 },
  weizen: { w: t => .068 + .07 * Math.pow(1 - t, 1.5) - (t < .12 ? (.12 - t) * .12 : 0), bowl: 1 }
};
function glassFor(b) {
  if (b.ink === 'roast') return 'pint';
  if (b.ink === 'malt') return 'nonic';
  if (b.ink === 'straw') return /wheat/i.test(b.style) ? 'weizen' : 'flute';
  return 'tulip';
}
const BEER = { amber: '#cf8424', malt: '#963a20', hop: '#d3a238', straw: '#e6bc4c', roast: '#2a1a10' };
function outline(x, g, cx, top, bot, S, t0, t1, k = 1) {
  const y = t => top + (bot - top) * t, n = 48;
  x.beginPath();
  for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n; x.lineTo(cx - g.w(t) * S * k, y(t)); }
  for (let i = n; i >= 0; i--) { const t = t0 + (t1 - t0) * i / n; x.lineTo(cx + g.w(t) * S * k, y(t)); }
  x.closePath();
}
/* one glass, drawn into three plates: the beer (style colour), the head (foam), the line work (black) */
function pour(L, F, K, kind, beer, cx, top, bot, S, k = 1) {
  const g = GLASS[kind], h = bot - top, head = kind === 'pint' || kind === 'nonic' ? .13 : .16;
  const y = t => top + h * t;
  // the beer, and a few bubbles rising through it
  L.fillStyle = BEER[beer]; outline(L, g, cx, top, bot, S, head, g.bowl, k); L.fill();
  L.save(); L.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 14; i++) { const t = head + .08 + rnd() * (g.bowl - head - .14), r = (1 + rnd() * 2.2) * k; L.beginPath(); L.arc(cx + (rnd() - .5) * g.w(t) * S * k * 1.2, y(t), r, 0, Math.PI * 2); L.fillStyle = 'rgba(0,0,0,.55)'; L.fill(); }
  // a highlight down the left of the glass
  L.lineWidth = 5 * k; L.strokeStyle = 'rgba(0,0,0,.45)'; L.lineCap = 'round';
  L.beginPath(); L.moveTo(cx - g.w(.3) * S * k * .62, y(head + .08)); L.lineTo(cx - g.w(.55) * S * k * .62, y(Math.min(g.bowl - .08, .62))); L.stroke(); L.restore();
  // the head: a band of foam with a soft, bubbly crown
  F.fillStyle = beer === 'roast' ? '#e9d3a8' : INK.foam;
  outline(F, g, cx, top, bot, S, 0, head + .01, k); F.fill();
  const rw = g.w(0) * S * k;
  for (let i = 0; i < 6; i++) { const u = -1 + (i + .5) / 3; F.beginPath(); F.arc(cx + u * rw * .86, top + 2 * k, rw * (.26 + rnd() * .1), Math.PI, 0); F.fill(); }
  // the glass itself
  K.lineWidth = 2.6 * k; K.lineJoin = 'round';
  outline(K, g, cx, top, bot, S, 0, 1, k); K.stroke();
  K.lineWidth = 1.4 * k; K.beginPath(); K.ellipse(cx, top, rw, rw * .1, 0, 0, Math.PI * 2); K.stroke();
  if (g.bowl < 1) { K.lineWidth = 2.6 * k; K.beginPath(); K.ellipse(cx, bot, g.w(1) * S * k, g.w(1) * S * k * .12, 0, 0, Math.PI * 2); K.stroke(); }
}
function hopSprig(x, cx, cy, r) {
  x.fillStyle = INK.hop;
  for (let row = 0; row < 5; row++) {
    const n = row % 2 ? 2 : 3, yy = cy - r * .8 + row * r * .38, w = r * (row === 0 || row === 4 ? .5 : .72);
    for (let i = 0; i < n; i++) { const bx = cx + (i - (n - 1) / 2) * w * .62; x.beginPath(); x.ellipse(bx, yy, w * .34, r * .26, 0, 0, Math.PI * 2); x.fill(); }
  }
  x.strokeStyle = INK.hop; x.lineWidth = r * .08; x.beginPath(); x.moveTo(cx, cy - r); x.quadraticCurveTo(cx + r * .3, cy - r * 1.5, cx + r * .8, cy - r * 1.4); x.stroke();
}
export function plateArt(item, S = 360) {
  seed = 99 + (item.i || 0) * 17;
  const c = cv(S, S), x = c.getContext('2d');
  kraft(x, S, S);
  const Lc = cv(S, S), Fc = cv(S, S), Kc = cv(S, S), L = Lc.getContext('2d'), F = Fc.getContext('2d'), K = Kc.getContext('2d');
  K.strokeStyle = K.fillStyle = INK.black;
  // the mat: a printed double ring and the brewery's name along the rim
  K.lineWidth = S * .012; K.beginPath(); K.arc(S / 2, S / 2, S * .465, 0, Math.PI * 2); K.stroke();
  K.lineWidth = S * .004; K.beginPath(); K.arc(S / 2, S / 2, S * .435, 0, Math.PI * 2); K.stroke();
  const rim = `${BREW.full.toUpperCase()}  ✱  ${item.lineup ? 'TAP LIST' : item.name.toUpperCase()}  ✱  `;
  K.font = `700 ${S * .036}px ${MONO}`; K.textAlign = 'center'; K.textBaseline = 'middle';
  const step = Math.PI * 2 / rim.length;
  [...rim].forEach((ch, i) => { const a = -Math.PI / 2 + i * step; K.save(); K.translate(S / 2 + Math.cos(a) * S * .4, S / 2 + Math.sin(a) * S * .4); K.rotate(a + Math.PI / 2); K.fillText(ch, 0, 0); K.restore(); });
  if (item.lineup) {
    // a tasting paddle with three thirds on it
    L.fillStyle = '#8a5a2e'; L.fillRect(S * .2, S * .64, S * .6, S * .07);
    K.lineWidth = 2; K.strokeRect(S * .2, S * .64, S * .6, S * .07);
    [['tulip', 'amber'], ['nonic', 'malt'], ['pint', 'roast']].forEach(([g, b], i) => pour(L, F, K, g, b, S * (.32 + i * .18), S * .4, S * .64, S, .62));
  } else {
    const kind = glassFor(item);
    pour(L, F, K, kind, item.ink, S / 2 - (item.ink === 'hop' ? S * .05 : 0), S * .24, S * .79, S);
    if (item.ink === 'hop') hopSprig(L, S * .72, S * .66, S * .07);
  }
  finish(Lc, .3); finish(Kc, .25); inkTexture(Fc, .15);
  x.globalCompositeOperation = 'multiply'; x.drawImage(Lc, 0, 0);
  x.globalCompositeOperation = 'source-over'; x.drawImage(Fc, 0, 0);
  x.globalCompositeOperation = 'multiply'; x.drawImage(Kc, S * .004, -S * .003);
  x.globalCompositeOperation = 'source-over';
  return c;
}
