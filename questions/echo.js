// Echo Heart, from the project page: the three ways to play it, then the signal behind them.
const pic = (n, w, h, alt, cap = '') => `<figure style="flex:${(w / h).toFixed(3)} 1 0"><img src="media/echo/${n}.webp" width="${w}" height="${h}" alt="${alt}" loading="lazy" decoding="async">${cap ? `<figcaption>${cap}</figcaption>` : ''}</figure>`;

const code = `if (checkForBeat(irValue) == true)
{
  //We sensed a beat!
  long delta = millis() - lastBeat;
  lastBeat = millis();

  beatsPerMinute = 60 / (delta / 1000.0);

  if (beatsPerMinute < 255 && beatsPerMinute > 20)
  {
    rates[rateSpot++] = (byte)beatsPerMinute;
    rateSpot %= RATE_SIZE;

    //Take average of readings
    beatAvg = 0;
    for (byte x = 0 ; x < RATE_SIZE ; x++)
      beatAvg += rates[x];
    beatAvg /= RATE_SIZE;
  }
}

Serial.write(beatAvg);
if (irValue < 50000){
  Serial.write(1);
}`;

/* ---- which instruments can play: one row each, one column per heart rate */
const wave = (k) => `<svg viewBox="0 0 120 28" preserveAspectRatio="none" aria-hidden="true">${Array.from({ length: 24 }, (_, i) => {
  const h = 3 + 20 * Math.abs(Math.sin(i * .42 + k) * Math.sin(i * .19 + k * 2));
  return `<rect x="${i * 5 + 1}" y="${(14 - h / 2).toFixed(1)}" width="2.4" height="${h.toFixed(1)}" rx="1.2"/>`;
}).join('')}</svg>`;
const cell = (on, k) => `<td class="${on ? 'on' : ''}">${on ? wave(k) : '<i aria-hidden="true"></i>'}<span class="sr">${on ? 'can play' : 'stays silent'}</span></td>`;
const inst = (cls, name, text, on, k) => `<tr class="${cls}"><th scope="row"><b>${name}</b><span>${text}</span></th>${on.map((o) => cell(o, k)).join('')}</tr>`;

/* ---- the signal, drawn once wide and once tall */
const box = (kind, cx, cy, w, h, a, b) => `<g class="n ${kind}"><rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" rx="${kind === 'q' ? h / 2 : 10}"/>${b ? `<text x="${cx}" y="${cy - 6}" class="t">${a}</text><text x="${cx}" y="${cy + 13}">${b}</text>` : `<text x="${cx}" y="${cy + 5}">${a}</text>`}</g>`;
const line = (d) => `<path d="${d}" marker-end="url(#tip)"/>`;
const note = (x, y, t, a = 'start') => `<text class="l" x="${x}" y="${y}" text-anchor="${a}">${t}</text>`;
const tip = '<defs><marker id="tip" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 8 4 0 8z"/></marker></defs>';
const label = 'How the signal moves. The camera tracks the face and turns it into music. If the sensor is connected, its heart rate is cleaned, each valid beat plays a sound and moves the line, the heart rate sets how many layers can play, and hands add them. Without the sensor, the face still plays the piano.';
const FACE = [['a', 'Start'], ['s', 'Open webcam'], ['s', 'Load FaceMesh'], ['s', 'Track the face'], ['s', 'Map face to music'], ['q', 'Arduino connected?']];
const BEAT = [['p', 'BPM from sensor'], ['p', 'Clean and smooth'], ['q', 'Valid heartbeat?'], ['r', 'Heartbeat sound'], ['r', 'ECG line spikes'], ['p', 'Check BPM range']];
const LEVEL = [['60 to 70', 'Piano only'], ['70 to 100', 'Up to 2 layers'], ['Over 100', 'Up to 3 layers']];
const HANDS = [['No hand', 'Base layer'], ['One hand', 'Add 2nd layer'], ['Two hands', 'Add 3rd layer']];
function wide() {
  const W = 160, H = 52, x = (c) => 81 + c * 198, r1 = 27, r2 = 157, ys = [298, 366, 434];
  const run = (y, a, b) => line(`M${x(a) + W / 2} ${y}H${x(b) - W / 2 - 1}`);
  const fan = (x0, x1, y1) => line(`M${x0} ${ys[1]}C${x0 + 34} ${ys[1]} ${x1 - 40} ${y1} ${x1 - 1} ${y1}`);
  const join = (x0, y0, x1) => line(`M${x0} ${y0}C${x0 + 40} ${y0} ${x1 - 34} ${ys[1]} ${x1 - 1} ${ys[1]}`);
  return `<svg class="flow wide" viewBox="0 0 1350 462" role="img" aria-label="${label}">${tip}<g class="e">
    ${[0, 1, 2, 3, 4, 5].map((i) => run(r1, i, i + 1)).join('')}${[0, 1, 2, 3, 4].map((i) => run(r2, i, i + 1)).join('')}
    ${line(`M${x(6)} ${r1 + 26}V${r2 - 27}`)}
    ${line(`M${x(5)} ${r1 + 26}V92H${x(0)}V${r2 - 27}`)}
    ${line(`M${x(2)} ${r2 + 26}V206H${x(1)}V${r2 + 27}`)}
    ${line(`M${x(5)} ${r2 + 26}V234H${x(0)}V${ys[1] - 27}`)}
    ${ys.map((y) => fan(161, 262, y) + join(442, y, 530) + fan(690, 790, y) + join(970, y, 1110)).join('')}</g>
    ${FACE.map(([k, t], i) => box(k, x(i), r1, W, H, t)).join('')}${box('o', x(6), r1, W, H, 'Simulated BPM')}${box('o', x(6), r2, W, H, 'Face plays piano')}
    ${BEAT.map(([k, t], i) => box(k, x(i), r2, W, H, t)).join('')}
    ${box('q', 81, ys[1], W, H, 'BPM level?')}${LEVEL.map(([a, b], i) => box('s', 352, ys[i], 180, 56, a, b)).join('')}
    ${box('q', 610, ys[1], W, H, 'Hands?')}${HANDS.map(([a, b], i) => box('o', 880, ys[i], 180, 56, a, b)).join('')}${box('a', 1190, ys[1], W, H, 'Final output')}
    ${note(x(5) + 99, r1 - 9, 'No', 'middle')}${note(x(5) + 10, 78, 'Yes')}${note(x(2) + 99, r2 - 9, 'Yes', 'middle')}${note((x(1) + x(2)) / 2, 200, 'No', 'middle')}</svg>`;
}
function tall() {
  const S = 66, y = (i) => 24 + i * S, H = 42, down = (x, i) => line(`M${x} ${y(i) + H / 2}V${y(i + 1) - H / 2 - 1}`), xs = [62, 190, 318], L = 80, R = 278, y0 = y(5) + H / 2;
  const split = (x, i) => line(`M190 ${y(i) + H / 2}C190 ${y(i) + 38} ${x} ${y(i) + 22} ${x} ${y(i + 1) - 25}`), merge = (x, i) => line(`M${x} ${y(i) + 24}C${x} ${y(i) + 40} 190 ${y(i) + 26} 190 ${y(i + 1) - 22}`);
  return `<svg class="flow tall" viewBox="0 0 380 ${y(16) + 24}" role="img" aria-label="${label}">${tip}<g class="e">
    ${[0, 1, 2, 3, 4].map((i) => down(190, i)).join('')}${split(L, 5)}${split(R, 5)}${down(L, 6)}${[6, 7, 8, 9, 10].map((i) => down(R, i)).join('')}
    ${line(`M${R + 78} ${y(8)}H372V${y(7)}H${R + 79}`)}${line(`M${R} ${y(11) + 21}C${R} ${y(11) + 40} 190 ${y(11) + 24} 190 ${y(12) - 22}`)}
    ${xs.map((x) => split(x, 12) + merge(x, 13) + split(x, 14) + merge(x, 15)).join('')}</g>
    ${FACE.map(([k, t], i) => box(k, 190, y(i), 176, H, t)).join('')}${box('o', L, y(6), 150, H, 'Simulated BPM')}${box('o', L, y(7), 150, H, 'Face plays piano')}
    ${BEAT.map(([k, t], i) => box(k, R, y(6 + i), 156, H, t)).join('')}${box('q', 190, y(12), 140, H, 'BPM level?')}${LEVEL.map(([a, b], i) => box('s', xs[i], y(13), 120, 48, a, b)).join('')}
    ${box('q', 190, y(14), 140, H, 'Hands?')}${HANDS.map(([a, b], i) => box('o', xs[i], y(15), 120, 48, a, b)).join('')}${box('a', 190, y(16), 176, H, 'Final output')}
    ${note(92, y0 + 12, 'No', 'end')}${note(276, y0 + 12, 'Yes')}${note(R + 10, y(8) + 37, 'Yes')}${note(366, y(7) + 37, 'No', 'end')}</svg>`;
}

export const board = `<div class="echo">
<section class="wrap solo">${pic('final', 1206, 853, 'A laptop shows Echo Heart with a glowing mask on the player’s face, while a gloved hand rests on the keyboard', 'The final demo. The glove reads the pulse and the laptop camera reads the face.')}</section>
<section class="wrap"><h2>The face plays the notes</h2>
  <p class="lead">The webcam follows the face, and each movement changes one part of the sound.</p>
  <dl class="maps"><div><dt>Eyebrows</dt><dd><b>Pitch</b>Raise them and the note goes up.</dd></div><div><dt>Smile</dt><dd><b>Reverb</b>A bigger smile adds space and echo.</dd></div><div><dt>Head tilt</dt><dd><b>Energy</b>Tilting changes the energy of the music.</dd></div><div><dt>Eyes</dt><dd><b>Volume</b>Open eyes are loud, closed eyes are quiet.</dd></div></dl>
  <div class="row">${pic('before', 1400, 835, 'The first version in the p5.js editor: a flat pink mask over a webcam picture', 'Before. Heartbeat Mask, a flat mask over the webcam picture. <a href="https://youtu.be/yUl5MgxIJlE" target="_blank" rel="noopener">Watch the mask demo</a>')}${pic('after', 2000, 1335, 'The Echo Heart screen: a dark webcam view with a glowing face outline, music layers on the left and four face controls on the right', 'After. The heartbeat runs along the top. Heart rate and instruments are on the left, the four face controls on the right. The mask glows more as the pulse rises.')}</div></section>
<section class="wrap"><h2>The pulse keeps the beat</h2>
  <p class="lead">Arduino reads the sensor and sends the heart rate to the browser. Every beat plays a heartbeat sound. With no sensor connected there is no heartbeat sound, so it is never faked.</p>
  <div class="row trio">${pic('breadboard', 1000, 1333, 'The pulse sensor and an Arduino board wired on a breadboard', 'The first circuit.')}${pic('glove', 1000, 1333, 'The pulse sensor fixed to a black finger glove, wired to the breadboard', 'The sensor moves onto a glove.')}<figure class="src"><pre tabindex="0" aria-label="Arduino code">${code.replace(/</g, '&lt;')}</pre><figcaption>The Arduino loop. It averages four readings, and sends 1 when no finger is on the sensor.</figcaption></figure></div>
  <p class="lead after">Pulse sensors are noisy. The browser drops readings outside a safe range, ignores sudden jumps and smooths the rest.</p></section>
<section class="wrap"><h2>Hands bring in more instruments</h2>
  <p class="lead">The heart rate decides how many can play. If the body is calm, raising a hand adds nothing.</p>
  <div class="mix"><table><thead><tr><td></td><th scope="col">Calm<span>60 to 70 BPM</span></th><th scope="col">Active<span>70 to 100 BPM</span></th><th scope="col">Intense<span>Over 100 BPM</span></th></tr></thead><tbody>
  ${inst('piano', 'Piano', 'Played by the face', [1, 1, 1], .4)}${inst('strings', 'Strings', 'Show one hand', [0, 1, 1], 1.3)}${inst('pad', 'Soft pad', 'Show two hands', [0, 0, 1], 2.2)}</tbody></table></div></section>
<section class="wrap"><h2>How the signal moves</h2><div class="paper">${wide()}${tall()}</div></section>
</div>`;
