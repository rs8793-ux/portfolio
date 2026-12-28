// All project content lives here. Edit text, links and images in this file only.
// `rows`: each inner array is one row of images. w and h are the picture's own size.
import { board as petair } from './petair.js';
import { board as echo } from './echo.js';
import { pages } from './choir.js';
import { board as tmall } from './tmall.js';
const im = (src, w, h, cap, extra) => ({ src: 'media/' + src, w, h, cap, ...extra });

export const PROJECTS = [
  {
    id: 'trace',
    name: 'Trace',
    shape: 'ring',
    color: '#e8a552',
    mist: ['#f8dc9c', '#f5cba2', '#d8cdf5'],
    question: 'What is this made of, and could I build one?',
    line: 'A workbench that takes interactive installations apart.',
    cover: { src: 'media/trace-motion.jpg', first: 'media/trace-motion-first.jpg', film: 'media/trace-motion.mp4', alt: 'A film of Trace taking a robot arm apart, sorting its parts into print or buy, and turning it into a new piece' },
    text: [
      'I saw two robot arms playing a cello and had no idea what was inside them. I wondered what sensors they used, and whether a student like me could recreate them.',
      'Trace helps interaction design and new media art students study an installation, test how it works, and use the same principle in a piece of their own.',
    ],
    facts: [
      ['Kind', 'Web app, 3D, learning tool'],
      ['Made with', 'React, Three.js, Node, Claude, OpenAI, Tripo'],
      ['When', 'November to December 2026'],
      ['Credits', 'My concept and direction. My teacher rebuilt the workbench in December. Code written with AI tools.'],
    ],
    links: [['Open the live version', 'https://rs8793-ux.github.io/trace/']],
    // One silent video beside each step. A video plays while it is on screen.
    walk: {
      title: 'What it does',
      items: [
        { name: 'Analyze a Work', question: 'What can a photo tell us?', text: 'A student uploads a photo of a wooden mirror. Trace marks the tiles and frame it can see, then suggests a camera and motors that may be hidden behind them. Solid dots show observations. Hollow dots mark guesses.', video: 'media/trace/01.mp4', poster: 'media/trace/01.jpg' },
        { name: 'Photo · Exploded · 3D', question: 'What sits behind the tiles?', text: 'Switch from the photo to an exploded view to see where the motors sit. Generate a 3D model on demand, then drag to rotate it and inspect the gaps between layers.', video: 'media/trace/02.mp4', poster: 'media/trace/02.jpg' },
        { name: 'Understand', question: 'What happens if the camera stops?', text: 'The mentor walks through the installation in four steps. Unplug the virtual depth camera and the glowing silhouette disappears. Restore the feed, then ask how the camera separates a visitor from the room.', video: 'media/trace/03.mp4', poster: 'media/trace/03.jpg' },
        { name: 'Test a Hypothesis', question: 'Would a visitor cast a shadow?', text: 'Trace initially suggests a projector for Unsupervised at MoMA. In the simulated test, a visitor steps closer without blocking the image. Trace revises its explanation to an LED wall. Green dots mark parts verified during the walkthrough.', video: 'media/trace/04.mp4', poster: 'media/trace/04.jpg' },
        { name: 'See It Work', question: 'How does wood reflect a gesture?', text: 'Follow the blue signal from the camera. Trace reduces each patch of the image to one brightness value. A motor tilts a tile to catch more or less light. Across the grid, those small changes form a moving portrait.', video: 'media/trace/05.mp4', poster: 'media/trace/05.jpg' },
        { name: 'Look Inside', question: 'Which parts can I make?', text: 'Rotate the exploded robot arm to follow the belt from the motor to the joint. Switch to Build to see which housings you can 3D print and which motors, belts, and bearings you need to buy.', video: 'media/trace/06.mp4', poster: 'media/trace/06.jpg' },
        { name: 'Make Your Own', question: 'Can a mirror express loneliness?', text: 'The student wants to keep the motion without a screen. They have a weekend, an Arduino, and a budget under $50. Trace proposes three directions. In One Tile Turns Away, the tiles turn away as you approach.', video: 'media/trace/07.mp4', poster: 'media/trace/07.jpg' },
        { name: 'Project Plan', question: 'How do I build the first unit?', text: 'Preview the idea, review the $39 estimate, and trace each wire to its pin. Open the Arduino code and test one sensor and servo. Before building the other columns, check that the servo turns a quarter turn as your hand moves closer.', video: 'media/trace/08.mp4', poster: 'media/trace/08.jpg' },
        { name: 'Works', question: 'Where did I leave off?', text: 'Search for a work, star it for later, or restore an entry you removed. The project card keeps One Tile Turns Away connected to the wooden mirror that inspired it.', video: 'media/trace/09.mp4', poster: 'media/trace/09.jpg' },
      ],
      note: 'These concept animations combine Trace project assets, recorded model demonstrations and reconstructed interface interactions. Processing times are condensed. PAROL6 robot arm by <a href="https://github.com/Source-Robotics/robot_descriptions" target="_blank" rel="noopener">Source Robotics</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>, recolored and animated.',
    },
    rows: [],
  },
  {
    id: 'little-bloom',
    name: 'Little Bloom',
    shape: 'flower',
    color: '#ec8f78',
    mist: ['#f9c3ac', '#f5bcd2', '#fbe2b8'],
    question: 'Where do a child’s small moments go?',
    line: 'A gentle place for drawings, funny quotes and tiny stories.',
    cover: {
      src: 'media/bloom-col-3.webp',
      alt: 'Screens from Little Bloom scrolling past: story chat, memory book, polished drawings and a family gallery',
      // Moving cover. Each image is one endless column; h is its height when it is 314 wide.
      wall: {
        title: 'Preserving childhood memories',
        ground: '#fbe6e6',
        cols: [
          { src: 'media/bloom-col-1.webp', h: 1271 },
          { src: 'media/bloom-col-2.webp', h: 1186 },
          { src: 'media/bloom-col-3.webp', h: 1292 },
          { src: 'media/bloom-col-4.webp', h: 1237 },
          { src: 'media/bloom-col-5.webp', h: 1245 },
        ],
      },
    },
    text: [
      'Children’s drawings, funny sentences and small stories are easy to lose, and a full diary is hard to keep up.',
      'I made Little Bloom so parents can keep them with a short chat or a photo. Every scribble has meaning. Every moment is worth keeping.',
    ],
    facts: [
      ['When', 'January 2026'],
      ['My role', 'Solo project. Product direction, design, development and testing. Code written with AI tools.'],
      ['Made with', 'JavaScript, Node.js, Firebase, Netlify, and Meta and Black Forest Labs models through Replicate'],
      ['Status', 'Live on the web. The community is a preview, and memories stay in the browser.'],
    ],
    links: [['Open Little Bloom', 'https://little-bloom-jessi.netlify.app']],
    // One short silent video per feature. They play one after another.
    features: {
      title: 'What it does',
      poster: 'media/bloom/poster.jpg',
      items: [
        ['My Space', 'A profile for each child, and one place for chats, memories and artwork.', '01-my-space'],
        ['Polish Drawing', 'Upload a photo of a drawing. Remove the background, brighten it, frame it or prepare it for print.', '02-polish-drawing'],
        ['Clean Extract', 'AI separates the drawing from its surroundings. Compare it with the photo and keep both.', '03-clean-extract'],
        ['My Gallery', 'Save each drawing with a title, the child’s age and what it was drawn on.', '04-my-gallery'],
        ['Community Preview', 'A prototype for sharing a drawing and leaving a heart or a comment.', '05-community-preview'],
        ['Voice Chat', 'Type or talk to Bloom. Your words appear as you speak, and you can pause anytime.', '06-voice-chat'],
        ['Bloom Conversation', 'Bloom asks follow-up questions that bring out the details of a moment.', '07-bloom-conversation'],
        ['Memory Book', 'The chat becomes dated entries with titles and tags. Edit them or add a photo.', '08-memory-book'],
        ['Turn into Story', 'One memory becomes a short bedtime story to read together.', '09-turn-into-story'],
        ['Export Backup', 'Download a copy of every profile, chat, memory and drawing.', '10-export-backup'],
      ].map(([name, text, file]) => ({ name, text, video: `media/bloom/${file}.mp4` })),
    },
    process: {
      title: 'How I made it',
      steps: [
        ['From idea to app', 'I started in January 2026 and built it in Cursor. Meta language models turn a conversation into a finished story. Black Forest Labs image models clear the clutter from a photo and lift out the drawing. Both run through Replicate.', [['Web demo', 'https://youtu.be/o7lOBUqgWNw'], ['Chat demo', 'https://youtu.be/qsnhDu6sonI']]],
        ['AI helps, parents decide', 'The parent’s own voice and the child’s drawing stay as they are. Parents review, refine and save everything the AI makes. Bloom used to keep only the first thing a parent said. Now one memory grows with the conversation.'],
        ['Testing', 'I ran 30 test cases, and 98% of generations worked. In 10 usability tests, 90% of tasks were completed. I brought the app to 30 users.'],
        ['What I learned', 'It was my first time using several AI models in one site. I learned to make them serve one idea, and to change tools when one doesn’t work.'],
      ],
    },
    rows: [[im('bloom-cover.jpg', 2000, 1113, 'The home page.')]],
  },
  {
    id: 'tmall-campus',
    name: 'Tmall Campus',
    shape: 'tag',
    color: '#d9788a',
    mist: ['#f3bcc6', '#cfd6f6', '#f7e2dc'],
    question: 'Can a month’s allowance go further?',
    line: 'An AI allowance assistant and a campus marketplace.',
    cover: { src: 'media/tmall-film.jpg', first: 'media/tmall-film-first.jpg', film: 'media/tmall-film.mp4', alt: 'A film of the Tmall Campus design: a monthly budget, four ways to get one textbook, then the campus marketplace, with the words Make a student budget go further' },
    text: [
      'A design proposal for students, from my internship at Tmall Campus.',
      'The assistant plans a monthly allowance and shows what is left to spend today. The marketplace lets students buy and sell used items on campus, then arrange the pickup in chat.',
    ],
    facts: [
      ['Kind', 'App design, internship project'],
      ['When', 'July to August 2026'],
      ['My role', 'Product audit, competitive review, user flows and UX/UI design'],
      ['Status', 'Design proposal. The people, prices and listings on the screens are examples.'],
    ],
    links: [],
    // The slides, rebuilt in tmall.js.
    board: tmall,
    rows: [],
  },
  {
    id: 'social-ostrich',
    name: 'Social Ostrich',
    shape: 'helmet',
    color: '#8794e6',
    mist: ['#b0baf4', '#c9b8ef', '#b0d2f5'],
    question: 'Is the internet safe, or can I just not see the danger?',
    line: 'A wearable globe that lights up when you talk.',
    cover: { src: 'media/ostrich-motion.jpg', first: 'media/ostrich-motion.jpg', film: 'media/ostrich-motion.mp4', alt: 'A film of two lit globes: you speak, your voice lights the sphere, you lose sight of them, they can still see you' },
    text: [
      'Like an ostrich with its head in the sand, we feel hidden when we speak online. I built that feeling as a globe you wear. The soft material inside stands for the comfort of the network.',
      'A microphone hears you talk and switches on a bulb, the way a phone lights up again and again. With the light on, you can’t see out, but everyone outside can see you clearly.',
    ],
    facts: [
      ['Kind', 'Interactive installation, wearable'],
      ['When', '2024'],
      ['My role', 'Solo project'],
      ['Made with', 'Acrylic globes, cotton, cord, Arduino, microphone, relay, light bulb'],
    ],
    links: [],
    // The first thing on the page: the real installation, filmed.
    recording: { src: 'media/ostrich/recording.mp4', first: 'media/ostrich/recording-first.jpg', still: 'media/ostrich/recording.jpg', label: 'Recording of Social Ostrich: two people in globes talk in the dark, and each voice lights its own globe' },
    // The portfolio slides, rebuilt. A sheet is one slide, made of panels that stay
    // whole. x, y, w and s (type size) are in the slide's own pixels, 2880 x 1620.
    // [text] in <mark> is the amber. `pics` stand in for the plate on a phone.
    // `front` follows the recording; `sheets` follow the introduction.
    front: [
      [
          { plate: 'map', w: 1510, alt: 'Mind map in purple and green bubbles with collaged phones, televisions and crowds', items: [
            { tag: 'h2', x: 70, y: 66, w: 800, s: 72, text: ['Mind Map'] },
            { tag: 'p', x: 592, y: 1296, w: 850, s: 42, text: ['By exploring how electronics developed, I look at <mark>how people are trapped in the age of the internet</mark>, and how social phobia changes the way we communicate.'], pics: [['map', 2830, 2006]], link: ['media/ostrich/map.webp', 55, 265, 1415, 1003, 'Open the mind map to read the notes'] },
          ] },
          { plate: 'inspiration', w: 1370, alt: 'Three photos: passengers on phones, hands tied with a charging cable, a phone behind a book', items: [
            { tag: 'h2', x: 72, y: 66, w: 800, s: 72, text: ['Inspiration'] },
            { tag: 'p', x: 652, y: 338, w: 650, s: 34, text: ['Now, if I see someone on the street without a phone in their hand, I think it must be out of power. That thought is constantly eating into our minds. The phone has become as important as breathing, and without noticing, a drug you can’t get rid of.'], pics: [['commute', 1130, 684]] },
            { tag: 'p', x: 86, y: 752, w: 520, s: 34, text: ['You may forget everything when you go out, but you must <mark>not forget to bring your phone</mark>. Without it you feel insecure, even for a minute.'], pics: [['tether', 1160, 746]] },
            { tag: 'p', x: 708, y: 1208, w: 620, s: 34, text: ['Read a book for a long time, look at your watch, and time seems slow. Stop to check a question on your phone, and when you go back to reading, a lot of time has passed. You may not even feel it.'], pics: [['book', 1180, 824]] },
          ] },
      ],
    ],
    sheets: [
      [
          { plate: 'cover', w: 2880, alt: 'Collage: a wearer inside a lit globe, and a cut-out figure with a red ball over the eyes', items: [
            { tag: 'h2', x: 190, y: 1100, w: 900, s: 104, text: ['Social Ostrich'], pics: [['portrait', 3150, 2110]] },
            { tag: 'p', x: 190, y: 1258, w: 1340, s: 44, text: ['The internet feels like a safe place to express yourself because it is hard to see how other people react. You cannot truly see the environment around you, and that deceives your perception.'] },
            { tag: 'h3', x: 1953, y: 122, w: 860, s: 68, text: ['<mark>Interactive Installation</mark>'], pics: [['cutout', 1294, 1530]] },
          ] },
      ],
      [
          { plate: 'research', w: 1250, alt: 'Three drawings: social media, a group talking, and people in masks', items: [
            { tag: 'h2', x: 76, y: 56, w: 800, s: 72, text: ['Research'] },
            { tag: 'h3', x: 500, y: 236, w: 700, s: 42, text: ['Social Media'], pics: [['social', 604, 556]] },
            { tag: 'p', x: 500, y: 310, w: 690, s: 34, text: ['The internet has developed so far that <mark>everything can be done</mark> on a phone. People with social phobia may also <mark>need to face social situations on their phones</mark>. When they have to meet face to face, <mark>the phobia is greatly amplified</mark>.'] },
            { tag: 'h3', x: 500, y: 672, w: 700, s: 42, text: ['Social Phobia'], pics: [['anxiety', 700, 530]] },
            { tag: 'p', x: 500, y: 746, w: 690, s: 34, text: ['According to the DSM-5, <mark>social phobia</mark> is an <mark>anxiety disorder</mark>. <mark>People fear, avoid or endure situations</mark> that involve <mark>possible scrutiny</mark>, such as meeting unfamiliar people, eating or drinking in public, or performing in front of others. The fear is of being <mark>negatively evaluated, embarrassed, humiliated or rejected</mark>.'] },
            { tag: 'h3', x: 500, y: 1226, w: 700, s: 42, text: ['Historical Evolution'], pics: [['history', 600, 494]] },
            { tag: 'p', x: 500, y: 1300, w: 600, s: 34, text: ['<mark>Social anxiety</mark> is talked about more in recent years. Before the internet, people could only socialize offline. <mark>The fear existed</mark>, but <mark>there was no way to escape</mark>.'] },
          ] },
          { plate: 'analysis', w: 1630, alt: 'Drawings of social phobia offline and online, joined by arrows', items: [
            { tag: 'h2', x: 55, y: 56, w: 800, s: 72, text: ['Analysis'] },
            { tag: 'h3', x: 70, y: 146, w: 600, s: 40, text: ['Offline Social Phobia'] },
            { tag: 'p', x: 164, y: 448, w: 520, s: 29, text: ['People with <mark>social phobia</mark> are too shy to express themselves in a new environment.'], pics: [['introvert', 770, 460]] },
            { tag: 'p', x: 894, y: 414, w: 330, s: 30, text: ['They feel <mark>cramped outside</mark> but <mark>comfortable at home</mark>.'], pics: [['crowd', 670, 700]] },
            { tag: 'p', x: 967, y: 834, w: 600, s: 30, text: ['They show low self-confidence at parties.'], pics: [['party', 730, 580]] },
            { tag: 'p', x: 142, y: 798, w: 640, s: 29, text: ['In a group activity, they <mark>dare not express</mark> their opinions, <mark>afraid of not being recognized</mark> by others.'], pics: [['group', 1140, 476]] },
            { tag: 'h3', x: 70, y: 916, w: 600, s: 40, text: ['Online Social Phobia'] },
            { tag: 'p', x: 466, y: 1068, w: 420, s: 33, text: ['In the <mark>online world</mark>, they can be recognized by more people, which <mark>makes it easier</mark> to grow self-esteem.'], pics: [['network', 794, 596]] },
            { tag: 'p', x: 1159, y: 1062, w: 420, s: 33, text: ['They <mark>feel easier</mark> in the online world than in real life. The internet creates an <mark>invisible shelter</mark>.'], pics: [['shelter', 434, 570]] },
            { tag: 'p', x: 133, y: 1380, w: 640, s: 33, text: ['The <mark>devices they carry around</mark> help them <mark>avoid social situations</mark> and build an invisible protective ball, <mark>isolating</mark> them from the outside world.'], pics: [['isolation', 1530, 704]] },
          ] },
      ],
      [
          { plate: 'concept', w: 1690, alt: 'Two mesh heads inside globes over a collage, and a four-step storyboard', items: [
            { tag: 'h2', x: 86, y: 66, w: 700, s: 72, text: ['Concept'] },
            { tag: 'p', x: 108, y: 228, w: 665, s: 31, text: ['This installation uses <mark>acrylic balls</mark> and <mark>soft material</mark> to create the comfort of the network.', '<mark>When someone talks, the light goes on, like a phone lighting up again and again.</mark>', 'When the <mark>light is on</mark>, the inside is bright and the outside is dark. The <mark>inside can’t see out</mark>, while the <mark>outside can clearly see in</mark>. The <mark>cyberspace you think is safe</mark> is only your own idea.', 'Like an ostrich, when the enemy comes, it buries its head in the sand and <mark>thinks an enemy it can’t see is gone</mark>. But the danger is <mark>still there, you just can’t see it</mark>.'], pics: [['lining', 1480, 1066]] },
            { tag: 'h2', x: 880, y: 66, w: 800, s: 72, text: ['Storyboard'] },
            { tag: 'h3', x: 1332, y: 276, w: 350, s: 32, text: ['Wearing installation'], pics: [['wear', 744, 520]], cap: 1 },
            { tag: 'h3', x: 858, y: 654, w: 232, s: 32, text: ['Talking'], pics: [['talk', 776, 540]], cap: 1, end: 1 },
            { tag: 'h3', x: 1390, y: 1006, w: 296, s: 32, text: ['Varied lighting'], pics: [['light', 784, 550]], cap: 1 },
            { tag: 'h3', x: 780, y: 1354, w: 432, s: 32, text: ['Overall lighting changes'], pics: [['inside', 790, 556]], cap: 1, end: 1 },
          ] },
          { plate: 'hardware', w: 1190, alt: 'Circuit diagram, three photos of the wiring, and four globes with different linings', items: [
            { tag: 'h2', x: 80, y: 66, w: 800, s: 72, text: ['Hardware'] },
            { tag: 'h3', x: 107, y: 186, w: 500, s: 38, text: ['Circuit Diagram'], pics: [['circuit', 1256, 1046], ['board', 774, 546], ['relay', 730, 546], ['bulb', 736, 546], ['globe-1', 626, 634], ['globe-2', 544, 644], ['globe-3', 446, 680], ['globe-4', 530, 544]] },
            { tag: 'h3', x: 761, y: 186, w: 420, s: 38, text: ['Core Code'] },
            { tag: 'pre', x: 775, y: 238, w: 410, s: 25, text: `#define MIC 5
#define RELAY 4
int mic;

void setup() {
  pinMode(MIC, INPUT);
  pinMode(RELAY, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  mic = digitalRead(MIC);
  Serial.println(mic);
  if (mic == 1) {
    digitalWrite(RELAY, HIGH);
    delay(100);
  } else if (mic == 0) {
    digitalWrite(RELAY, LOW);
    delay(100);
  }
}` },
          ] },
      ],
      [
          { plate: 'outcome', w: 2880, alt: 'The wearer in a lit globe, and four moments of two people talking as their globes light up', items: [
            { tag: 'h2', x: 86, y: 98, w: 800, s: 72, text: ['Outcome'], pics: [['portrait', 3150, 2110]] },
            { tag: 'p', x: 115, y: 1384, w: 1420, s: 42, text: ['Your belief that cyberspace is safe is just a subjective assumption. In fact, the internet can’t really give you a sense of security. You just can’t see the danger.'], pics: [['blue', 1420, 684], ['dim', 1386, 700], ['exchange', 1454, 670], ['lit', 1634, 704]] },
          ] },
      ],
    ],
    rows: [],
  },
  {
    id: 'petair',
    name: 'PetAir',
    shape: 'paw',
    color: '#a586e0',
    mist: ['#cfb9f5', '#f6dc9b', '#dcecb9'],
    question: 'Who looks after my dog when I can’t be there?',
    line: 'A pet care app and a smart collar.',
    cover: { src: 'media/petair-studio.jpg', first: 'media/petair-studio.jpg', film: 'media/petair-studio.mp4', alt: 'A film of PetAir: meet Milo the dog, pick a time and a walker, see the smart collar, then follow the walk on a live map' },
    text: [
      'I studied abroad and couldn’t take my dog with me. After one busy semester I came home for the holidays and learned that he had passed away.',
      'PetAir is for owners who can’t always be there. It connects them with walkers and sitters, follows a pet’s health through a smart collar, and keeps its memory alive in AR and VR.',
    ],
    facts: [
      ['Kind', 'App design, UI design, smart collar concept'],
      ['When', '2024'],
      ['My role', 'Solo project. Research, personas, scenarios, user flow, low-fi and hi-fi prototypes, visual design, collar renders'],
    ],
    links: [],
    // The slides, rebuilt in petair.js.
    board: petair,
    rows: [],
  },
  {
    id: 'echo-heart',
    name: 'Echo Heart',
    shape: 'heart',
    color: '#e5807c',
    mist: ['#f4b1ab', '#f6c9ae', '#dfbdee'],
    question: 'Can a heartbeat be an instrument?',
    line: 'Live sound and visuals played by pulse, face and hands.',
    cover: { src: 'media/echo-film.jpg', first: 'media/echo-film-first.jpg', film: 'media/echo-film.mp4', alt: 'A film of Echo Heart: points of light form a face, a sensor glove finds the pulse, the face and hands play notes, and a faster heart lets in more instruments' },
    text: [
      'A heartbeat is usually invisible, but it can show calm, excitement, stress or nerves. Echo Heart makes it part of the music. You don’t need an instrument. Your body is one.',
      'It grew out of Heartbeat Mask, my earlier sketch that put a pulse on a digital mask. Now the face plays the notes, the pulse keeps the beat, and the hands bring in more sound.',
    ],
    facts: [
      ['Kind', 'Physical computing, creative code'],
      ['When', '2025'],
      ['My role', 'Solo project'],
      ['Made with', 'Arduino, pulse sensor, Web Serial, p5.js, ml5.js FaceMesh and Handpose, Tone.js'],
    ],
    links: [['Watch the final demo', 'https://youtu.be/QT1KPjIH2Dk'], ['See the code', 'https://drive.google.com/drive/folders/1QtOWVAlwc9N8S5qXcl_0HDQF6QIY2Lbk']],
    // The details, built in echo.js.
    board: echo,
    rows: [],
  },
  {
    id: 'blind-box-choir',
    name: 'Blind Box Choir',
    shape: 'note',
    color: '#dc8bbf',
    mist: ['#f2bbdc', '#cbbdf4', '#f8d2ba'],
    question: 'Do they really mean anything to me?',
    line: 'Ten collectible dolls rewired into a playable choir.',
    cover: { src: 'media/choir-film.jpg', first: 'media/choir-film.jpg', film: 'media/choir-film.mp4', alt: 'A film of Blind Box Choir: more than 80 dolls, ten of them wired up so a touch starts a track, a choir built one doll at a time, and a town that moves to the music' },
    text: ['Ten collectible dolls, rewired into a choir I can play.'],
    facts: [
      ['Kind', 'Interactive installation, 3D animation'],
      ['When', '2024'],
      ['My role', 'Solo project'],
      ['Made with', 'Arduino, copper tape, Processing, FL Studio, Unity'],
      ['Note', 'The dolls are Pop Mart collectibles'],
    ],
    links: [],
    look: 'choir',
    sheets: pages,
    rows: [],
  },
];

// One drawn shape per project. They turn into the letters of the greeting and mark each project afterwards.
export const SHAPES = {
  tag: '<path fill-rule="evenodd" d="M3.500 1.500h8.200a3 3 0 0 1 2.100.9l8 8a3 3 0 0 1 0 4.200l-7.200 7.200a3 3 0 0 1-4.200 0l-8-8a3 3 0 0 1-.9-2.100V3.500a2 2 0 0 1 2-2zm3.700 3.400a2.300 2.300 0 1 0 0 4.600 2.300 2.300 0 0 0 0-4.600z"/>',
  ring: '<path fill-rule="evenodd" d="M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22zm0 6.500a4.500 4.500 0 1 1 0 9 4.500 4.500 0 0 1 0-9z"/>',
  flower: '<path d="M12 6.200a4.600 4.600 0 1 1 5.500 5.300 4.600 4.600 0 1 1-3.200 7.700 4.600 4.600 0 0 1-2.300 3.300 4.600 4.600 0 0 1-2.300-3.300 4.600 4.600 0 1 1-3.200-7.700A4.600 4.600 0 1 1 12 6.200z"/>',
  helmet: '<path fill-rule="evenodd" d="M12 1a10 10 0 0 1 6.300 17.800V23H5.700v-4.200A10 10 0 0 1 12 1zm-.5 6.500a4 4 0 1 0 0 8h7.700a8 8 0 0 0 0-8z"/>',
  heart: '<path d="M12 21.500C5.500 16.600 1.500 13 1.500 8.400c0-3.400 2.600-5.900 5.700-5.900 2 0 3.800 1 4.800 2.700 1-1.700 2.800-2.700 4.800-2.700 3.100 0 5.700 2.500 5.700 5.900 0 4.600-4 8.200-10.500 13.100z"/>',
  note: '<path d="M8 3.200 21 .8v16.400a4 4 0 1 1-3-3.900V7.200l-7 1.300v11a4 4 0 1 1-3-3.900z"/>',
  paw: '<path d="M12 11.2c3.300 0 6.800 4 6.800 7.300 0 2.400-1.700 3.700-3.700 3.700-1.300 0-2-.5-3.100-.5s-1.800.5-3.100.5c-2 0-3.700-1.300-3.700-3.700 0-3.300 3.500-7.300 6.800-7.300z"/><ellipse cx="8.300" cy="5.300" rx="2.500" ry="3.500"/><ellipse cx="15.700" cy="5.300" rx="2.500" ry="3.500"/><ellipse cx="3.200" cy="10.800" rx="2.200" ry="3"/><ellipse cx="20.800" cy="10.800" rx="2.200" ry="3"/>',
};
