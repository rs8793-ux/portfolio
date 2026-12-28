# Questions: design notes

An experimental portfolio. Every project opens with the question it started from, and the block that shows them all rises straight out of the opening.

References: [beaukelsey.com](https://beaukelsey.com/) for the first screen, [errormade.tech](https://errormade.tech/) for the turning block. Both were studied in a browser (screenshots and measured sizes and timings). No code, text, image, font or logo was taken from either.

| | Kept | Changed | Not copied |
| --- | --- | --- | --- |
| beaukelsey.com | Centred column, sizes and spacing, shapes that turn into the greeting, a project looking in under the sentence | The project card became the turning block. Circles, squares and triangles became one drawn shape per project. Off-white ground, Funnel typefaces | Orange, Geist, handwriting, quotes, portraits |
| errormade.tech | Four-sided block that turns one project per scroll, titles on a vertical axis, numbers on a horizontal axis, counter while loading | Seven projects on four faces. The background takes each project's pale tints. A portrait coin and a heartbeat line move with the block. The picture grows into the project page | Dial, logo, dark theme, language switch, its projects |

## 1. Visual Theme & Atmosphere
Off-white and calm. Soft colour, far out of focus, sits in the corners and drifts slowly. Type and buttons are near black, cards are white. The pictures and films carry the strong colour.

## 2. Color
Base `#f4f1eb`, paper `#fffefc`, ink `#17161a`, second ink `#4b4750`. Each project has three pale tints (`mist` in `data.js`) for the background and one deeper tone (`color`) for its letters in the greeting. Never fill a screen with a saturated colour.

## 3. Typography
Funnel Display 500 for names and questions, Funnel Sans for everything else. The PetAir page uses Sansita, the typeface of that project.

## 4. Spacing & Grid
First screen is one centred column, 733px at its widest. Project pages use a 7/5 split and rows of pictures that share one height.

## 5. Layout & Composition
First screen, then block, then project. One idea per screen.

## 6. Components
Opening, block, title reel, ruler, heartbeat line, project page, next-question band. Trace has a walk-through (`walk`): nine silent videos, each beside its question; the one on screen plays. Blind Box Choir (`choir.js`) is its five portfolio pages rebuilt on clean plates in `media/choir/`, with live words, pink ground and two scrolling code boxes; a phone reads the mind map as a list. Social Ostrich opens with its real recording (`recording`), then shows the portfolio slides (`front`, `sheets`): each slide keeps its own layout, with the printed words replaced by live text. Never split a slide into loose pictures. PetAir is a dense portfolio, so its sections are rebuilt with live text in `petair.js` (`board`), in the same order and grouping as the slides. Little Bloom has a feature player (`features`) and a process list (`process`); any project can use them from `data.js`.

Tmall Campus (`tmall.js`): her eleven slides in their own order, as rounded panels in the project's palette: campus red `#d7193e`, deep red, blush and light gray. Slides that were red from edge to edge sit on blush, so red stays in single panels. The phones are clean screens in `media/tmall/s-*.webp` inside one drawn frame. All its styles start with `.tmc`.

Echo Heart (`echo.js`): plain sections on the off-white ground. Its code and its instrument table sit on dark panels, `#100d1c`, in the violet and red of the piece. The signal chart is live SVG, drawn wide from 1100px and tall below.

## 7. Motion & Interaction
Greeting: 48ms between letters, 400ms shape, 880ms letter. Cards: 700ms, every 5s, pause on hover. Entrance: 720ms circle from the button. Block: spring, stiffness 92, damping 14. Picture to page: 760ms. With reduced motion, everything appears without movement.

Trace, Tmall Campus, Social Ostrich and PetAir covers: films of 23, 10, 15 and 26 seconds, muted and looping. One hidden player is drawn into every copy of the cover, so nothing jumps when the block opens into the page. It starts over when its side turns into view and has a pause button on the project page. The block is 16:9 so films show whole.

Little Bloom cover: five columns loop without a seam, odd ones up and even ones down, about 17px a second on the block. The cards are drawn in `art/little-bloom/wall.html` and exported at 2.55x to `media/bloom-col-1..5.webp`.

Big headings (`emoji.js`), brought over from her UX/UI portfolio: letters near the pointer shrink away and small emoji pop up, then turn back. Each project has its own set. The opening sentence stops rolling while someone plays with it; a finger gets a short burst; reduced motion turns it off.

About (`about.js`, `#about`): opens as a 720ms circle out of the portrait that was pressed, on the first screen or beside the block, and closes back into it. Laid out like the About section of her UX/UI portfolio: portrait that stays on the left, study cards, notes with round plus buttons that open on their own, two rows of tools running in opposite directions (they stop under the pointer, and stand still with reduced motion). Core strengths, where I work best, experience and "also made" were added. Facts come from that page and from the resume; keep the two in step.

The opening (`intro.js`), times from the first frame: portrait pops with eight small bits (0.1s), the name jumps out of the project shapes, seven project buttons follow (0.4s), all fly to the top edge (1.3s), the sentence arrives the same way while eleven cut-out things from the projects burst out and circle it (1.6s), they drop (3.6s), the second line rolls to the next topic (4s, then every 2.2s), the block tumbles up and rests under the sentence (4.7s), the note card comes down (5.6s). It plays once per visit. A click on the name or portrait plays it again, scrolling or a key skips to the drop, and reduced motion shows the finished screen. One scroll, swipe or click glides the same block (0.9s) to its place among the projects; going up from the first project brings it back. The round buttons glide and turn it to their project. Contact and credits sit at the end of every project page. Sentence topics and things are two short lists at the top of the file; the cut-outs are in `media/things/`.

## 8. Voice & Brand
First person, short, no claims that were not tested. Project text comes from my earlier portfolios.

## 9. Anti-patterns
No hard-edged or saturated gradients, no glow, badges, decorative icons or small all-caps labels. No photos of other artists' work without credit.

## Editing
All text, links and pictures are in `data.js`. To preview, serve the folder with any static server (opening `index.html` directly will not work).
