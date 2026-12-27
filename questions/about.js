/* About: her portrait on the left, facts on the right, tools running underneath.
   Laid out like the About section of her UX/UI portfolio. Facts come
   from that page and from media/Jessi-Sun-Resume.pdf. Change them here. */
const STUDY = [
  ['New York University', 'Aug 2025 – Present', 'B.F.A. in Interactive Media Arts'],
  ['University of Washington', 'Sep 2023 – Jun 2025', 'B.S. in Informatics (transferred)', '3.91'],
];
const TRAITS = [
  ['Core strengths', [
    'Taking a product from zero to one', 'User research and personas', 'Product strategy and metrics', 'Competitive analysis',
    'User flows and interface design', 'LLMs and prompt engineering', 'API integration', 'Sensors, sound and wearables',
  ], true],
  ['AI skills & creative experience', 'I work daily with GPT, Claude, Midjourney and Replicate, and have built several LLM-based agent websites, using natural language to create sites, interactive apps, images and video. I also use p5.js and Three.js for interactive experiences.', true],
  ['Design & visual judgment', 'I have strong visual judgment and design communication skills, with a preference for clean, refined aesthetics. I develop complete UI/UX and visual solutions around brand identity and user experience.'],
  ['Working style & approach', 'I take initiative and move complex projects forward independently. I communicate clearly, collaborate well, think logically, analyse and synthesise data, and bring an active, creative mindset to the work.'],
  ['Where I work best', 'At the start, while the problem is still a question. I have done that inside a large company at Alibaba, with a team of volunteers at Bedrock Project, and on products I took from first idea to working app, like ROAM and Little Bloom.'],
];
const JOBS = [
  ['Alibaba – Tmall', 'Jul – Aug 2026', 'Product Manager Intern, Hangzhou', 'I audited five core sections of the app and compared six competing platforms. From that I designed two concepts for students: an AI monthly budget, and a campus marketplace with seller verification and in-app negotiation.'],
  ['Bedrock Project', 'Oct 2022 – Jun 2024', 'Co-Founder & Chief Product Officer', 'An online education platform for more than 200 underserved students. I led 25 volunteers and designed the learning workflow and the interface. Course completion rose from 62% to 81%.'],
];
const MORE = [
  ['Little Bloom', 'keeps a child’s drawings, quotes and tiny stories. In 10 usability tests, 90% of tasks were completed.'],
  ['ROAM', 'turns screenshots and saved places into a daily travel plan. Itineraries that failed to generate fell from 32% to 7%.'],
  ['Sootheo', 'is a concept for a wearable and an app that show whether a deep breath actually helped.'],
];
const TOOLS = [
  [['🎨', 'Figma', 'Design'], ['🅰️', 'Adobe Suite', 'Design'], ['🖌️', 'Canva', 'Design'], ['🧊', 'Blender', '3D'], ['🎮', 'Unity', '3D'], ['🤖', 'GPT · Claude', 'AI'], ['🖼️', 'Midjourney', 'AI'], ['🔁', 'Replicate', 'AI'], ['🗺️', 'Miro', 'Collab'], ['📓', 'Notion', 'Collab']],
  [['⚡', 'JavaScript', 'Code'], ['🌐', 'HTML', 'Code'], ['🗄️', 'SQL', 'Data'], ['📈', 'R', 'Data'], ['📊', 'Power BI', 'Data'], ['⌨️', 'Cursor', 'Code'], ['🧩', 'VS Code', 'Code'], ['🔌', 'Arduino', 'Hardware'], ['✳️', 'p5.js', 'Creative code'], ['🌀', 'Processing', 'Creative code'], ['🔺', 'Three.js', 'Creative code'], ['📄', 'Office', 'Tools']],
];

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const root = document.querySelector('#about'), $ = (s) => root.querySelector(s);
const amp = (s) => s.replace(/&/g, '&amp;');
const chips = (row, copy) => `<ul${copy ? ' aria-hidden="true"' : ''}>${row.map(([i, n, k]) => `<li><i aria-hidden="true">${i}</i>${n}<small>${k}</small></li>`).join('')}</ul>`;

$('.about-body').innerHTML = `
  <h1 tabindex="-1">Designing with AI, <br>code and care</h1>
  <div class="about-grid">
    <figure class="photo rise"><div class="photo-in"><img src="media/jessi.jpg" width="960" height="1280" alt="Jessi Sun holding a small dog"></div><figcaption><b>Jessi Sun</b>NYU Interactive Media Arts</figcaption></figure>
    <div>
      <section class="intro rise">
        <h2>Hi, I’m Jessi.</h2>
        <p>I came to Interactive Media Arts from Informatics. I design AI products, and I build things you can wear and play: a globe that lights up when you talk, a heartbeat that makes music, a choir of blind box dolls. Each one starts with a question.</p>
      </section>
      <section class="cards" aria-label="Education">
        ${STUDY.map(([n, d, t, gpa]) => `<div class="card rise"><h3>${n}</h3><span>${d}</span><p>${t}</p>${gpa ? `<p class="gpa"><b data-to="${gpa}">${gpa}</b> / 4.0 GPA</p>` : ''}</div>`).join('')}
      </section>
      <div class="traits rise">
        ${TRAITS.map(([n, t, open], i) => `<section class="trait"><h3><button type="button" aria-expanded="${!!open}" aria-controls="trait-${i}">${amp(n)}<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3.500v9M3.500 8h9"/></svg></button></h3><div class="trait-body" id="trait-${i}"><div>${Array.isArray(t) ? `<ul>${t.map((x) => `<li>${x}</li>`).join('')}</ul>` : `<p>${t}</p>`}</div></div></section>`).join('')}
      </div>
      <section class="cards">
        <h2 class="rise">Experience</h2>
        ${JOBS.map(([n, d, r, t]) => `<div class="card rise"><h3>${n}</h3><span>${d}</span><p>${amp(r)}</p><p class="did">${t}</p></div>`).join('')}
      </section>
      <section class="more">
        <h2 class="rise">Also made</h2>
        ${MORE.map(([n, t]) => `<p class="rise"><b>${n}</b> ${t}</p>`).join('')}
      </section>
    </div>
  </div>
  <section class="tools-row">
    <h2 class="rise">Tools</h2>
    <div class="lanes">
    ${TOOLS.map((row) => `<div class="lane"><div class="track">${chips(row)}${chips(row, true)}</div></div>`).join('')}
    </div>
  </section>`;
// The three links are written once, on the stage.
$('.about-top').append(document.querySelector('.stage .ways').cloneNode(true));

root.addEventListener('click', (e) => {
  const b = e.target.closest('.trait button');
  if (b) b.setAttribute('aria-expanded', b.getAttribute('aria-expanded') !== 'true');
});

/* things rise as they come into view; the grade counts up once */
function count(el) {
  const to = +el.dataset.to, t0 = performance.now();
  const f = (t) => {
    const k = Math.min(1, Math.max(0, (t - t0) / 1200));
    el.textContent = (to * (1 - (1 - k) ** 4)).toFixed(2);
    if (k < 1) requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
}
const eye = new IntersectionObserver((all) => all.forEach((x, i) => {
  if (!x.isIntersecting) return;
  eye.unobserve(x.target);
  x.target.style.setProperty('--d', `${Math.min(i, 5) * 70}ms`);
  x.target.classList.add('in');
  const n = x.target.querySelector('[data-to]');
  if (n) count(n);
}), { root, rootMargin: '0px 0px -6% 0px' });
export function begin() {
  root.scrollTop = 0;
  if (calm.matches) return;
  root.querySelectorAll('.rise').forEach((el) => { el.classList.remove('in'); el.classList.add('wait'); eye.observe(el); });
}

/* the photo leans toward the pointer */
const photo = $('.photo');
photo.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || calm.matches) return;
  const b = photo.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - .5, y = (e.clientY - b.top) / b.height - .5;
  photo.style.setProperty('--ry', `${(x * 9).toFixed(2)}deg`);
  photo.style.setProperty('--rx', `${(-y * 9).toFixed(2)}deg`);
});
photo.addEventListener('pointerleave', () => { photo.style.removeProperty('--rx'); photo.style.removeProperty('--ry'); });

/* the bar at the top steps aside like the Back button on a project page */
let was = 0;
root.addEventListener('scroll', () => {
  const y = root.scrollTop;
  if (Math.abs(y - was) < 6) return;
  $('.about-top').classList.toggle('low', y > 40);
  was = y;
}, { passive: true });
