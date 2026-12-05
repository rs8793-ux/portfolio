/* Coin data + face artwork.
   Every face is an SVG drawn in white on a 1000×1000 board (centre 500,500).
   White = raised relief; the app turns it into a height map and a metal colour map.
   Artwork is a stylised illustration of each design, not a photograph of a real specimen. */

const C = 500;
const deg = d => d * Math.PI / 180;
let uid = 0;

/* legend set on an arc. top=true reads clockwise over the top, false reads left→right under the bottom */
function arc(text, r, size, { top = true, spacing = 6, weight = 600, family = "'Times New Roman',Times,serif" } = {}) {
  const id = 'p' + (uid++);
  const d = top
    ? `M ${C - r} ${C} A ${r} ${r} 0 0 1 ${C + r} ${C}`
    : `M ${C - r} ${C} A ${r} ${r} 0 0 0 ${C + r} ${C}`;
  return `<path id="${id}" d="${d}" fill="none"/>
  <text font-family="${family}" font-size="${size}" font-weight="${weight}" letter-spacing="${spacing}" fill="#fff">
    <textPath href="#${id}" startOffset="50%" text-anchor="middle">${text}</textPath></text>`;
}
const beads = (r, n, s = 7) => Array.from({ length: n }, (_, i) => {
  const a = i / n * Math.PI * 2; return `<circle cx="${C + r * Math.cos(a)}" cy="${C + r * Math.sin(a)}" r="${s}" fill="#fff"/>`;
}).join('');
const ring = (r, w) => `<circle cx="${C}" cy="${C}" r="${r}" fill="none" stroke="#fff" stroke-width="${w}"/>`;
const hanzi = (ch, x, y, size) => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" dominant-baseline="central" font-family="'Kaiti SC','STKaiti','KaiTi','Songti SC','STSong','SimSun',serif" font-weight="700" fill="#fff">${ch}</text>`;

/* a classical profile facing right, in a 100×100 box */
const PROFILE = 'M30 100 C30 85 28 78 26 70 C18 62 14 50 16 38 C18 18 34 6 52 6 C66 6 76 14 79 26 L80 32 C81 36 84 40 88 46 L90 50 C88 52 85 53 82 53 C83 55 84 57 83 58 C85 59 85 61 83 62 C83 65 82 67 80 69 C78 72 72 73 68 74 C66 80 66 90 68 100 Z';
const EYE = 'M68 35 Q73 31 77 35 Q73 38 68 35 Z';
const head = (x, y, s, { flip = false, extra = '', hair = true } = {}) => {
  const tf = `translate(${x} ${y}) scale(${flip ? -s : s} ${s})`;
  return `<g transform="${tf}">
    <path d="${PROFILE}" fill="#fff"/>
    <g fill="none" stroke="#000" stroke-width="1.3" stroke-linecap="round" opacity=".9">
      <path d="${EYE}"/><path d="M44 40 C40 44 41 50 46 52"/><path d="M76 56 L80 57"/>
      ${hair ? '<path d="M24 30 C30 22 40 18 50 18"/><path d="M22 42 C28 32 38 28 48 28"/><path d="M24 54 C30 46 36 42 44 40"/>' : '<path d="M60 14 C66 16 72 20 75 26" opacity=".6"/>'}
      <path d="M40 84 C50 86 58 86 66 84" opacity=".6"/>
    </g>${extra}</g>`;
};

const FACES = {
  athensObv: () => `
    <circle cx="500" cy="500" r="470" fill="#666"/>
    ${head(150, 120, 7.4, { hair: false, extra: `
      <path d="M14 40 C14 16 32 2 54 2 C70 2 80 12 82 26 L86 30 L70 31 C60 31 46 36 34 46 L26 60 L16 56 Z" fill="#fff" stroke="#000" stroke-width="1.2"/>
      <path d="M20 22 C24 4 46 -8 70 -2 C60 -2 46 2 36 12" fill="#fff" stroke="#000" stroke-width="1"/>
      <g fill="#fff" stroke="#000" stroke-width=".9"><ellipse cx="50" cy="16" rx="7" ry="2.6" transform="rotate(-25 50 16)"/><ellipse cx="60" cy="13" rx="7" ry="2.6" transform="rotate(-5 60 13)"/><ellipse cx="68" cy="16" rx="6" ry="2.4" transform="rotate(20 68 16)"/></g>
      <path d="M32 30 C40 24 54 22 66 24" fill="none" stroke="#000" stroke-width="1"/>
      <circle cx="46" cy="50" r="3" fill="#fff" stroke="#000" stroke-width="1"/>` })}`,
  athensRev: () => `
    <circle cx="500" cy="500" r="470" fill="#777"/>
    <rect x="150" y="150" width="700" height="700" rx="40" fill="#2a2a2a"/>
    <g fill="#fff">
      <ellipse cx="540" cy="600" rx="150" ry="200"/>
      <circle cx="540" cy="370" r="125"/>
      <path d="M460 790 l-20 50 M500 800 l0 50 M580 800 l0 50 M620 790 l20 50" stroke="#fff" stroke-width="16" stroke-linecap="round"/>
      <path d="M690 660 C760 700 800 760 820 820 C770 790 720 750 680 720 Z"/>
    </g>
    <g fill="none" stroke="#000" stroke-width="9" stroke-linecap="round">
      <circle cx="495" cy="365" r="44"/><circle cx="585" cy="365" r="44"/>
      <path d="M470 520 l25 22 l25 -22 M545 520 l25 22 l25 -22 M490 600 l25 22 l25 -22 M560 600 l25 22 l25 -22 M500 680 l25 22 l25 -22 M565 680 l25 22 l25 -22"/>
    </g>
    <g fill="#000"><circle cx="495" cy="365" r="16"/><circle cx="585" cy="365" r="16"/><path d="M540 400 l-14 34 l28 0 z"/></g>
    <g fill="#fff"><path d="M330 230 C300 300 300 380 320 440" stroke="#fff" stroke-width="12" fill="none"/>
      <ellipse cx="280" cy="300" rx="22" ry="62" transform="rotate(-30 280 300)"/><ellipse cx="365" cy="290" rx="22" ry="62" transform="rotate(30 365 290)"/>
      <circle cx="322" cy="225" r="18"/>
      <path d="M270 560 A70 70 0 1 0 330 470 A55 55 0 1 1 270 560 Z"/></g>
    <text x="760" y="420" font-size="120" font-family="'Times New Roman',serif" font-weight="700" fill="#fff" writing-mode="tb" letter-spacing="18">ΑΘΕ</text>`,

  banliangObv: () => `
    <circle cx="500" cy="500" r="470" fill="#555"/>
    ${hanzi('半', 735, 505, 250)}${hanzi('兩', 268, 505, 250)}`,
  banliangRev: () => `<circle cx="500" cy="500" r="470" fill="#4a4a4a"/>`,

  caesarObv: () => `
    ${beads(455, 70, 8)}
    <g fill="#fff">
      <path d="M240 520 C230 410 330 350 450 350 C560 350 640 380 690 430 C720 400 770 400 790 440 C810 480 800 540 770 560 C780 610 790 660 770 700 C760 720 735 715 735 690 C745 650 740 610 720 580 L710 600 L700 690 L655 690 L650 610 C600 625 520 628 460 620 L455 690 L410 690 L405 610 C370 600 350 590 330 580 L322 690 L280 690 L282 590 C255 570 242 550 240 520 Z"/>
      <path d="M240 500 C220 520 214 560 222 600" stroke="#fff" stroke-width="10" fill="none" stroke-linecap="round"/>
      <path d="M200 735 C260 700 300 770 360 735 C420 700 460 770 520 735 C560 712 600 730 620 745" stroke="#fff" stroke-width="22" fill="none" stroke-linecap="round"/>
      <rect x="180" y="770" width="640" height="10"/>
    </g>
    <g fill="none" stroke="#000" stroke-width="7" stroke-linecap="round"><path d="M640 400 C660 440 660 500 630 530"/><circle cx="725" cy="455" r="8" fill="#000"/><path d="M760 560 C745 575 725 575 715 565"/></g>
    <text x="500" y="890" font-size="120" text-anchor="middle" font-family="'Times New Roman',serif" font-weight="700" letter-spacing="14" fill="#fff">CAESAR</text>`,
  caesarRev: () => `
    ${beads(455, 70, 8)}
    <g fill="#fff">
      <path d="M210 470 C210 560 330 560 330 470 Z"/><rect x="262" y="550" width="16" height="70"/><rect x="225" y="615" width="90" height="16" rx="6"/>
      <path d="M330 480 C360 460 360 420 330 410" stroke="#fff" stroke-width="12" fill="none"/>
      <rect x="415" y="300" width="18" height="400" rx="8"/><ellipse cx="424" cy="280" rx="38" ry="55"/>
      <rect x="560" y="300" width="18" height="400" rx="8"/><path d="M578 320 C650 320 680 360 680 420 C640 410 600 400 578 400 Z"/>
      <path d="M715 610 C715 520 770 470 790 470 C810 470 865 520 865 610 Z"/><rect x="782" y="300" width="16" height="180"/><circle cx="790" cy="300" r="18"/>
    </g>`,

  kaiyuanObv: () => `
    <circle cx="500" cy="500" r="470" fill="#555"/>${ring(452, 40)}
    <rect x="405" y="405" width="190" height="190" fill="none" stroke="#fff" stroke-width="34"/>
    ${hanzi('開', 500, 258, 190)}${hanzi('元', 500, 748, 190)}${hanzi('通', 752, 505, 190)}${hanzi('寶', 250, 505, 190)}`,
  kaiyuanRev: () => `
    <circle cx="500" cy="500" r="470" fill="#4d4d4d"/>${ring(452, 40)}
    <rect x="405" y="405" width="190" height="190" fill="none" stroke="#fff" stroke-width="34"/>
    <path d="M410 310 Q500 250 590 310 Q500 285 410 310 Z" fill="#fff"/>`,

  florinObv: () => `
    ${beads(455, 64, 7)}${ring(400, 10)}
    ${arc('FLOR', 425, 82, { spacing: 10 }).replace('startOffset="50%"', 'startOffset="22%"')}
    ${arc('ENTIA', 425, 82, { spacing: 10 }).replace('startOffset="50%"', 'startOffset="78%"')}
    <g fill="#fff">
      <path d="M500 170 C540 250 545 330 520 420 L480 420 C455 330 460 250 500 170 Z"/>
      <path d="M470 450 C380 420 300 360 300 280 C300 240 330 220 360 240 C330 260 340 330 470 410 Z"/>
      <path d="M530 450 C620 420 700 360 700 280 C700 240 670 220 640 240 C670 260 660 330 530 410 Z"/>
      <rect x="360" y="420" width="280" height="44" rx="14"/>
      <path d="M480 464 L520 464 L540 690 L460 690 Z"/>
      <path d="M470 690 C380 690 320 760 300 820 C360 790 420 770 470 760 Z"/><path d="M530 690 C620 690 680 760 700 820 C640 790 580 770 530 760 Z"/>
      <path d="M420 400 C400 360 395 320 405 280" stroke="#fff" stroke-width="12" fill="none"/><path d="M580 400 C600 360 605 320 595 280" stroke="#fff" stroke-width="12" fill="none"/>
      <circle cx="405" cy="270" r="20"/><circle cx="595" cy="270" r="20"/>
    </g>`,
  florinRev: () => `
    ${beads(455, 64, 7)}
    ${arc('S·IOHA NNES·B', 420, 74, { spacing: 8 })}
    <g fill="#fff">
      ${ring(0, 0)}<circle cx="500" cy="290" r="88" fill="none" stroke="#fff" stroke-width="14"/>
      <circle cx="500" cy="300" r="62"/>
      <path d="M440 380 C430 500 410 650 380 830 L620 830 C590 650 570 500 560 380 Z"/>
      <path d="M440 400 C390 420 360 380 340 330" stroke="#fff" stroke-width="28" fill="none" stroke-linecap="round"/>
      <rect x="650" y="230" width="16" height="600"/><rect x="620" y="270" width="76" height="16"/>
      <path d="M560 420 C600 440 630 440 655 430" stroke="#fff" stroke-width="28" fill="none" stroke-linecap="round"/>
    </g>
    <g fill="none" stroke="#000" stroke-width="6"><path d="M470 460 L455 820 M530 460 L545 820 M500 470 L500 820" opacity=".7"/></g>`,

  pillarObv: () => `
    ${ring(470, 18)}${beads(440, 90, 6)}
    ${arc('PHILIP·V·D·G·HISPAN·ET·IND·REX', 382, 54, { spacing: 4 })}
    <g fill="#fff" stroke="#000" stroke-width="6">
      <path d="M330 380 L670 380 L670 600 C670 700 590 760 500 780 C410 760 330 700 330 600 Z"/>
      <path d="M500 380 L500 780 M330 560 L670 560" fill="none"/>
      <path d="M350 300 L650 300 L630 380 L370 380 Z"/>
      <path d="M360 300 C380 230 450 220 500 250 C550 220 620 230 640 300" fill="none" stroke="#fff" stroke-width="26"/>
      <circle cx="500" cy="215" r="20"/><rect x="492" y="160" width="16" height="50"/><rect x="474" y="175" width="52" height="14"/>
    </g>
    <g fill="#000">
      <path d="M370 530 L370 450 L385 450 L385 470 L400 470 L400 450 L415 450 L415 470 L430 470 L430 450 L445 450 L445 530 Z"/>
      <path d="M555 750 L555 670 L570 670 L570 690 L585 690 L585 670 L600 670 L600 690 L615 690 L615 670 L630 670 L630 750 Z" transform="translate(0 -60)"/>
      <path d="M560 520 C560 470 590 440 620 450 C640 455 640 480 620 490 C640 500 640 530 615 530 Z"/>
      <path d="M375 700 C375 650 405 620 435 630 C455 635 455 660 435 670 C455 680 455 710 430 710 Z"/>
    </g>`,
  pillarRev: () => `
    ${ring(470, 18)}${beads(440, 90, 6)}
    ${arc('VTRAQUE·VNUM', 382, 62, { spacing: 8 })}
    ${arc('M·1732·M', 395, 62, { top: false, spacing: 10 })}
    <g fill="#fff">
      <circle cx="430" cy="470" r="92"/><circle cx="570" cy="470" r="92"/>
      <path d="M380 340 L620 340 L605 375 L395 375 Z"/><path d="M390 340 C410 290 470 285 500 310 C530 285 590 290 610 340" fill="none" stroke="#fff" stroke-width="20"/>
      <path d="M300 640 C360 610 420 670 500 640 C580 610 640 670 700 640" stroke="#fff" stroke-width="22" fill="none"/>
      <path d="M300 690 C360 660 420 720 500 690 C580 660 640 720 700 690" stroke="#fff" stroke-width="22" fill="none"/>
      <rect x="220" y="300" width="56" height="420"/><rect x="205" y="290" width="86" height="22"/><rect x="205" y="710" width="86" height="22"/>
      <rect x="724" y="300" width="56" height="420"/><rect x="709" y="290" width="86" height="22"/><rect x="709" y="710" width="86" height="22"/>
      <path d="M210 260 L290 260 L282 290 L218 290 Z"/><path d="M714 260 L794 260 L786 290 L722 290 Z"/>
    </g>
    <g fill="none" stroke="#000" stroke-width="6"><path d="M338 470 L522 470 M430 378 L430 562 M478 470 L662 470 M570 378 L570 562"/><ellipse cx="430" cy="470" rx="45" ry="92"/><ellipse cx="570" cy="470" rx="45" ry="92"/></g>
    <g fill="#fff" stroke="#000" stroke-width="5">
      <path d="M170 420 C210 400 300 440 330 420 L330 480 C300 500 210 460 170 480 Z"/><path d="M670 520 C700 500 790 540 830 520 L830 580 C790 600 700 560 670 580 Z"/>
    </g>
    <text x="250" y="462" font-size="38" text-anchor="middle" font-family="'Times New Roman',serif" font-weight="700" fill="#000">PLVS</text>
    <text x="750" y="562" font-size="38" text-anchor="middle" font-family="'Times New Roman',serif" font-weight="700" fill="#000">VLTRA</text>`,

  ikeObv: () => `
    ${ring(470, 26)}
    ${arc('LIBERTY', 400, 110, { spacing: 22 })}
    ${head(760, 230, 5.6, { flip: true, hair: false })}
    <text x="250" y="640" font-size="44" font-family="'Times New Roman',serif" font-weight="700" fill="#fff" text-anchor="middle">IN GOD</text>
    <text x="250" y="690" font-size="44" font-family="'Times New Roman',serif" font-weight="700" fill="#fff" text-anchor="middle">WE TRUST</text>
    <text x="500" y="880" font-size="96" text-anchor="middle" font-family="'Times New Roman',serif" font-weight="700" letter-spacing="10" fill="#fff">1971</text>`,
  ikeRev: () => `
    ${ring(470, 26)}
    ${arc('UNITED STATES OF AMERICA', 408, 62, { spacing: 6 })}
    ${arc('ONE DOLLAR', 410, 62, { top: false, spacing: 10 })}
    <text x="500" y="250" font-size="42" text-anchor="middle" font-family="'Times New Roman',serif" font-weight="700" letter-spacing="6" fill="#fff">E PLURIBUS UNUM</text>
    <g fill="#fff">
      <path d="M150 700 C300 610 700 610 850 700 L850 760 C700 740 300 740 150 760 Z"/>
      <circle cx="300" cy="380" r="62"/>
      <path d="M470 560 C430 470 330 400 250 420 C320 440 380 480 410 540 C360 500 300 490 260 500 C330 520 380 560 420 600 Z"/>
      <path d="M560 560 C600 470 700 400 790 420 C720 440 660 480 630 540 C680 500 740 490 780 500 C710 520 660 560 620 600 Z"/>
      <path d="M470 600 C470 520 560 520 560 600 C560 660 520 690 515 700 L500 700 C495 690 470 660 470 600 Z"/>
      <circle cx="515" cy="500" r="40"/><path d="M548 500 L590 516 L548 524 Z"/>
      <path d="M480 700 L465 640 M545 700 L560 640" stroke="#fff" stroke-width="12"/>
      <path d="M470 690 C430 700 400 690 380 670" stroke="#fff" stroke-width="10" fill="none"/>
    </g>
    <g fill="#000"><circle cx="300" cy="360" r="18" opacity=".6"/><circle cx="330" cy="400" r="12" opacity=".6"/>
      <ellipse cx="300" cy="700" rx="40" ry="8"/><ellipse cx="650" cy="690" rx="30" ry="6"/><ellipse cx="760" cy="720" rx="22" ry="5"/><circle cx="525" cy="492" r="7"/></g>`
};

export const COINS = [
  {
    slug: 'athenian-owl', name: 'Athenian Owl', sub: 'Silver tetradrachm',
    place: 'Athens', authority: 'City of Athens', date: 'c. 454–404 BC', year: 454, era: 'BC',
    metal: 'Silver', denom: 'Tetradrachm (4 drachmae)', weight: 17.2, diameter: 24, shape: 'round', look: 'silver',
    faces: ['athensObv', 'athensRev'],
    sides: ['Head of Athena in a crested helmet decorated with olive leaves', 'Owl with an olive sprig and crescent; ΑΘΕ, short for “of the Athenians”'],
    motto: ['Of', 'the', 'Athenians'],
    story: [
      'Athens paid for its fleet, its temples and its soldiers in these coins. The silver came from the state mines at Laurion, south of the city.',
      'The design barely changed for generations, which made the “owls” trusted far outside Greece. Traders recognised the goddess on one side and her bird on the other without needing to read a word.'
    ]
  },
  {
    slug: 'ban-liang', name: 'Ban Liang', sub: 'Qin bronze cash · 半兩',
    place: 'Qin', authority: 'Qin dynasty', date: '221–206 BC', year: 221, era: 'BC',
    metal: 'Bronze', denom: 'Half liang (12 zhu)', weight: 8, diameter: 32, shape: 'square-hole', look: 'bronze',
    faces: ['banliangObv', 'banliangRev'],
    sides: ['半兩 “half liang”, read right to left', 'Plain'],
    motto: ['Round', 'like', 'heaven,', 'square', 'like', 'earth'],
    story: [
      'When Qin unified China it also unified money: one round coin with a square hole, cast in bronze and named for its weight, half a liang.',
      'The shape lasted for more than two thousand years. A square hole let coins be strung on a cord, and later writers read the round outline and square centre as heaven and earth.',
      'Cast pieces vary widely in size and weight; the figures here are typical rather than exact.'
    ]
  },
  {
    slug: 'caesar-elephant', name: 'Caesar Elephant', sub: 'Roman silver denarius',
    place: 'Rome', authority: 'Julius Caesar', date: '49–48 BC', year: 49, era: 'BC',
    metal: 'Silver', denom: 'Denarius', weight: 3.9, diameter: 18, shape: 'round', look: 'silver',
    faces: ['caesarObv', 'caesarRev'],
    sides: ['Elephant trampling a serpent; CAESAR below', 'Priestly tools: cup, sprinkler, axe and cap'],
    motto: ['Caesar'],
    story: [
      'Struck in huge numbers as Caesar fought the civil war, this coin paid his legions. It is one of the most common coins carrying his name.',
      'The reverse shows the tools of the chief priest of Rome, an office Caesar held. The elephant is usually read as a symbol of strength crushing evil.'
    ]
  },
  {
    slug: 'kaiyuan-tongbao', name: 'Kaiyuan Tongbao', sub: 'Tang bronze cash · 開元通寶',
    place: 'Chang’an', authority: 'Tang dynasty', date: 'First cast 621 AD', year: 621, era: 'AD',
    metal: 'Bronze', denom: '1 qian', weight: 4, diameter: 25, shape: 'square-hole', look: 'bronze',
    faces: ['kaiyuanObv', 'kaiyuanRev'],
    sides: ['開元通寶, read top, bottom, right, left', 'Often plain; many carry a crescent mark'],
    motto: ['Inaugurating', 'a', 'new', 'era'],
    story: [
      'The Tang founder replaced the old weight-named coins with one called Kaiyuan Tongbao, “currency of the new beginning”. Its calligraphy is traditionally credited to Ouyang Xun.',
      'Ten coins weighed one liang, so a single coin gave its name to a unit of weight, the qian. The coin was cast for the whole Tang dynasty and set the pattern for Chinese cash afterwards.'
    ]
  },
  {
    slug: 'florin', name: 'Florin', sub: 'Florentine gold fiorino d’oro',
    place: 'Florence', authority: 'Republic of Florence', date: '1252 AD', year: 1252, era: 'AD',
    metal: 'Gold', denom: 'Florin', weight: 3.5, diameter: 20, shape: 'round', look: 'gold',
    faces: ['florinObv', 'florinRev'],
    sides: ['The lily of Florence; FLOR ENTIA', 'Saint John the Baptist; S IOHANNES B'],
    motto: ['Florentia'],
    story: [
      'Florence first struck the gold florin in 1252, and its weight and purity stayed steady for centuries.',
      'Bankers across Europe kept accounts in florins, and other states copied the coin. The city’s lily on one side and its patron saint on the other made it easy to recognise.'
    ]
  },
  {
    slug: 'pillar-dollar', name: 'Pillar Dollar', sub: 'Spanish 8 reales, Mexico City',
    place: 'Mexico City', authority: 'Spanish Crown', date: '1732–1772 AD', year: 1732, era: 'AD',
    metal: 'Silver (.917)', denom: '8 reales', weight: 27.1, diameter: 39, shape: 'round', look: 'silver',
    faces: ['pillarObv', 'pillarRev'],
    sides: ['Crowned arms of Spain; PHILIP V D G HISPAN ET IND REX', 'Two worlds between the Pillars of Hercules; VTRAQUE VNUM, PLVS VLTRA'],
    motto: ['Plus', 'ultra'],
    story: [
      'The first machine-struck coins of the Mexico City mint, the “columnarios” crossed oceans and became a world trade coin, spent from Manila to Boston.',
      'Spanish dollars remained legal tender in the United States until 1857. One popular theory traces the dollar sign to the pillars wrapped in their banners.'
    ]
  },
  {
    slug: 'apollo-dollar', name: 'Moon Landing Dollar', sub: 'Eisenhower dollar',
    place: 'United States', authority: 'United States Mint', date: '1971 AD', year: 1971, era: 'AD',
    metal: 'Copper-nickel clad', denom: 'One dollar', weight: 22.7, diameter: 38.1, shape: 'round', look: 'nickel',
    faces: ['ikeObv', 'ikeRev'],
    sides: ['Dwight D. Eisenhower; LIBERTY, IN GOD WE TRUST', 'Eagle landing on the Moon, adapted from the Apollo 11 mission insignia'],
    motto: ['The', 'eagle', 'has', 'landed'],
    story: [
      'Designed by Frank Gasparro, the dollar honoured President Eisenhower on one side and the 1969 Moon landing on the other.',
      'Its reverse adapts the Apollo 11 mission insignia: an eagle with an olive branch settling onto the lunar surface, with the Earth behind it. The coin was struck from 1971 to 1978.'
    ]
  }
];

export function faceSVG(key) {
  const body = FACES[key]();
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 1000 1000" width="1000" height="1000">${body}</svg>`;
}
