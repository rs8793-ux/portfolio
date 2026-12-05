// A scripted baker. No model, no network: keyword rules over the fictional menu,
// plus a basket that lives only in this tab.
import { MENU, BAKERY, byId, euro } from './menu.js';

const WORDS = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, dozen: 12, couple: 2, pair: 2 };
const SLOTS = ['7:30 a.m.', '8:30 a.m.', '12:00 noon', 'Tomorrow, 7:30 a.m.'];

function findItems(text) {
  const t = ' ' + text.toLowerCase().replace(/[^a-z0-9: ]+/g, ' ') + ' ';
  const hits = [];
  for (const m of MENU) {
    for (const k of m.keys) {
      const i = t.indexOf(' ' + k);
      if (i >= 0) { hits.push({ m, i, end: i + k.length + 1 }); break; }
    }
  }
  // "chilli cheese croissant" names one bake, not a croissant as well
  const kept = hits.filter((h) => !hits.some((o) => o !== h && o.i <= h.i && o.end >= h.end && o.end - o.i > h.end - h.i));
  hits.length = 0; hits.push(...kept);
  if (!hits.length && /\b(bread|loaf|loaves)\b/.test(t)) hits.push({ m: byId('fig-loaf'), i: t.search(/\b(bread|loaf|loaves)\b/) });
  hits.sort((a, b) => a.i - b.i);
  return hits.map(({ m, i }) => {
    const before = t.slice(Math.max(0, i - 22), i).trim().split(/\s+/).slice(-3);
    let qty = 0;
    for (let k = before.length - 1; k >= 0; k--) {
      const w = before[k];
      if (/^\d{1,2}$/.test(w)) { qty = +w; break; }
      if (WORDS[w]) { qty = WORDS[w] * (before[k - 1] === 'half' ? .5 : 1); if (w === 'dozen' && before[k - 1] === 'two') qty = 24; break; }
    }
    return { item: m, qty: Math.max(0, Math.min(48, Math.round(qty))) };
  });
}

export class Baker {
  constructor() {
    this.basket = new Map();
    this.awaitingSlot = false;
    this.lastItem = null;
  }
  get count() { let n = 0; for (const q of this.basket.values()) n += q; return n; }
  get total() { let s = 0; for (const [id, q] of this.basket) s += byId(id).price * q; return s; }
  add(id, qty = 1) { this.basket.set(id, (this.basket.get(id) || 0) + qty); this.lastItem = id; }
  receipt() {
    return { rows: [...this.basket].map(([id, q]) => ({ name: byId(id).name, q, sum: euro(byId(id).price * q) })), total: euro(this.total) };
  }

  // Returns { say: [strings], receipt?, actions?: [{label, send}|{label, open}], point?, replay?, bye? }
  reply(raw) {
    const text = raw.trim().replace(/[\u2018\u2019]/g, "'");
    const t = text.toLowerCase();
    if (!t) return null;
    const items = findItems(t);
    const wantsAdd = /\b(add|i'?d like|i would like|i want|i'?ll (take|have)|can i (get|have)|order|get me|give me|take|buy|put)\b/.test(t) || items.some((x) => x.qty > 0);

    if (this.awaitingSlot) {
      const slot = (/tomorrow/.test(t) && SLOTS[3]) || SLOTS.find((s) => t.includes(s.slice(0, 4).toLowerCase())) || (/noon|12/.test(t) && SLOTS[2]) || (/\b7\b|7:30|seven/.test(t) && SLOTS[0]) || (/\b8\b|8:30|eight/.test(t) && SLOTS[1]);
      if (slot) return this.confirm(slot);
      if (/cancel|never ?mind|no\b/.test(t)) { this.awaitingSlot = false; return { say: ['No rush. Your basket is still here when you are ready.'] }; }
    }
    if (/^(hi|hello|hey|good (morning|afternoon|evening)|morning|yo|hiya)\b|你好/.test(t)) {
      return { say: ['Morning! Flour on my hands, so forgive the wave.', 'What can I wrap up for you? Spin through today’s 24 bakes, or just name one.'], actions: this.starters(), point: 'rail' };
    }
    if (/\b(knead|how (is|are|do) (it|they|you) (made|make|bake)|process|watch|again|show me)\b/.test(t)) {
      return { say: ['Here, I’ll knead one for you again. Flour, water, salt, starter and a lot of folding.'], replay: true };
    }
    if (/\b(remove|clear|empty|start over|cancel)\b/.test(t) && this.count) {
      this.basket.clear(); this.awaitingSlot = false;
      return { say: ['Basket cleared. Back to an empty counter.'], actions: this.starters() };
    }
    if (/\b(check ?out|that'?s (all|it)|that is (all|it)|nothing else|place (the |my )?order|confirm|pay|done|finish|ready)\b/.test(t)) {
      if (!this.count) return { say: ['Your basket is empty so far. Tell me what you would like, for example “two croissants and a baguette”.'], actions: this.starters() };
      this.awaitingSlot = true;
      return { say: ['Lovely. When will you pick it up?'], receipt: this.receipt(), actions: SLOTS.map((s) => ({ label: s, send: s })) };
    }
    if (/\b(basket|cart|total|my order|so far)\b/.test(t)) {
      if (!this.count) return { say: ['Nothing in the basket yet.'], actions: this.starters() };
      return { say: ['Here is what I have for you:'], receipt: this.receipt(), actions: [{ label: 'That’s all', send: 'That’s all' }, { label: 'Clear basket', send: 'Clear the basket' }] };
    }
    if (items.length) {
      if (wantsAdd) {
        for (const { item, qty } of items) this.add(item.id, qty || 1);
        const names = items.map(({ item, qty }) => `${qty || 1} × ${item.name}`).join(', ');
        return {
          say: [`Done: ${names}. I’ll keep them warm.`],
          receipt: this.receipt(),
          actions: [{ label: 'That’s all', send: 'That’s all' }, { label: 'Something sweet?', send: 'Anything sweet?' }],
          point: items[0].item.id,
        };
      }
      const m = items[0].item;
      this.lastItem = m.id;
      return {
        say: [`${m.name}, ${euro(m.price)}. ${m.blurb}`, `Today it was ${m.out}. Contains ${m.allergens}.`],
        actions: [{ label: `Add one`, send: `Add one ${m.keys[0]}` }, { label: 'See how it’s made', open: m.id }],
        point: m.id,
      };
    }
    if (/\b(yes|yep|sure|please|one more|another)\b/.test(t) && this.lastItem) {
      this.add(this.lastItem, 1);
      return { say: [`Another ${byId(this.lastItem).name}, done.`], receipt: this.receipt(), actions: [{ label: 'That’s all', send: 'That’s all' }] };
    }
    if (/\b(menu|fresh|today|what (do|have|did) you|have you got|bake[sd]?|sell|best|recommend|popular|favou?rite|hungry)\b/.test(t)) {
      return {
        say: ['Twenty-four things came out of the oven this morning: country loaves, croissants and Danish, sweet buns, cookies, focaccia and savoury rolls. I’ve put them all on the turntable for you.', 'If you only take one, take the Fig & Walnut Country Loaf.'],
        actions: [{ label: 'One fig loaf', send: 'I’d like one fig loaf' }, { label: 'Tell me about the croissant', send: 'Tell me about the butter croissant' }],
        point: 'rail',
      };
    }
    if (/\b(sweet|sugar|dessert|treat|pastry|pastries)\b/.test(t)) {
      return { say: ['For something sweet: the Strawberry Cream Bun, the Strawberry Custard Danish, or a Matcha Mochi Ring if you like it chewy.'], actions: [{ label: 'One cream bun', send: 'Add a strawberry cream bun' }, { label: 'One mochi ring', send: 'Add one matcha mochi ring' }], point: 'strawberry-bun' };
    }
    if (/\b(gluten|coeliac|celiac|vegan|dairy|milk|egg|nut|nuts|allerg\w*|lactose|sesame)\b/.test(t)) {
      return { say: ['Everything here contains gluten, and the kitchen handles nuts, sesame, milk and egg. The Mushroom Focaccia and the Fig & Walnut Country Loaf have no milk or egg.', 'Ask about any bake and I’ll list what is in it.'] };
    }
    if (/\b(hours?|open|close|closing|when)\b/.test(t)) return { say: [BAKERY.hours] };
    if (/\b(where|address|find you|located|location|directions|street)\b/.test(t)) {
      return { say: [`${BAKERY.street}, the blue door by the bus stop. Knock if the bell is stuck.`, '(The street and the bakery are made up.)'] };
    }
    if (/\b(price|cost|how much|expensive|cheap)\b/.test(t)) {
      const lo = MENU.reduce((a, b) => (b.price < a.price ? b : a)), hi = MENU.reduce((a, b) => (b.price > a.price ? b : a));
      return { say: [`From ${euro(lo.price)} for a ${lo.name} to ${euro(hi.price)} for a whole ${hi.name}. Every price is on the turntable.`], point: 'rail' };
    }
    if (/\b(about|story|who|you guys|yourselves|bakers?)\b/.test(t)) {
      return { say: ['We are three bakers and one very old starter called Mabel. The oven goes on at 4:10 a.m. and we mill most of our flour on a stone mill in the back room.', 'All made up, by the way: this bakery is a design study.'], actions: [{ label: 'Watch a loaf get made', send: 'Show me how it’s made' }] };
    }
    if (/\b(thanks|thank you|cheers|ta|bye|goodbye)\b/.test(t)) return { say: ['Any time. Mind the crumbs.'], bye: true };
    return {
      say: ['I only really know bread, I’m afraid. Try asking what is fresh, or just tell me what you would like.'],
      actions: this.starters(),
    };
  }
  starters() {
    return [{ label: 'What’s fresh?', send: 'What’s fresh today?' }, { label: 'Two croissants', send: 'Two croissants please' }];
  }
  confirm(slot) {
    const ref = 'SW-' + String(Math.floor(1000 + Math.random() * 9000));
    const r = this.receipt();
    this.basket.clear();
    this.awaitingSlot = false;
    return {
      say: [`All set. Order ${ref}, ready at ${slot.replace(/\.$/, '')}. Pay at the counter.`, 'This is a fictional bakery, so nothing was ordered and nothing will be charged.'],
      receipt: r, bye: true,
    };
  }
}
