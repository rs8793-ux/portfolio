/* Low Weir Brewing Co.: a fictional small brewery. Every beer, place and tour detail here is invented for the template. */

export const BREW = {
  name: 'Low Weir',
  full: 'Low Weir Brewing Co.',
  place: 'Mill Lane',
  region: 'by the weir',
  tourDay: 6,          // Saturday
  tourHour: 11,
  taproom: 'Thursday to Sunday, from noon'
};

/* Each style has its own ink, so the colour of a label tells you what is in the bottle. */
export const STYLES = {
  amber: { label: 'IPA', note: 'Amber ink for the IPAs' },
  malt: { label: 'Red ale', note: 'Malt red for the red ales' },
  hop: { label: 'Fresh hop', note: 'Hop green for the fresh hop beers' },
  straw: { label: 'Lager & wheat', note: 'Straw for the lagers and wheat beers' },
  roast: { label: 'Stout & porter', note: 'Roast brown for the dark beers' }
};

/* motif: the ornament engraved on the right of the label (drawn in art.js) */
export const BEERS = [
  { name: 'Slow Water', style: 'IPA', ink: 'amber', abv: 6.4, ibu: 55, hops: 'Citra, Mosaic', malt: 'Pale, oats', motif: 'sun', blurb: 'Our everyday IPA. Orange peel and pine on the nose, with a dry finish that asks for another sip.' },
  { name: 'Long Shadow', style: 'West Coast IPA', ink: 'amber', abv: 7.1, ibu: 68, hops: 'Simcoe, Centennial', malt: 'Pale, crystal', motif: 'rays', blurb: 'Clear, bitter and resinous. Brewed for people who miss the old-school IPAs.' },
  { name: 'Gatekeeper', style: 'Double IPA', ink: 'amber', abv: 8.2, ibu: 80, hops: 'Galaxy, Nelson Sauvin', malt: 'Pale, wheat', motif: 'rings', blurb: 'Big, soft and far too easy to drink. We only pour it in thirds.' },
  { name: 'Brick Kiln', style: 'Red Ale', ink: 'malt', abv: 5.2, ibu: 32, hops: 'East Kent Goldings', malt: 'Crystal, roast barley', motif: 'bricks', blurb: 'Toffee, toast and a little red fruit. Named after the old kiln next door.' },
  { name: 'Ferryman', style: 'Irish Red', ink: 'malt', abv: 4.6, ibu: 24, hops: 'Fuggle', malt: 'Pale, roast barley', motif: 'waves', blurb: 'Light on its feet, with a dry biscuit finish. A pub beer, in the best way.' },
  { name: 'Cinder Path', style: 'Red Rye Ale', ink: 'malt', abv: 5.8, ibu: 40, hops: 'Chinook', malt: 'Rye, crystal', motif: 'zigzag', blurb: 'Peppery rye and grapefruit over a caramel base.' },
  { name: 'First Picking', style: 'Fresh Hop Pale', ink: 'hop', abv: 5.5, ibu: 45, hops: 'Cascade, picked that morning', malt: 'Pale', motif: 'hop', blurb: 'Brewed within a day of the harvest. Grassy and bright, and only around for a few weeks a year.' },
  { name: 'Green Bine', style: 'Wet Hop IPA', ink: 'hop', abv: 6.2, ibu: 50, hops: 'Centennial, undried', malt: 'Pale, oats', motif: 'leaf', blurb: 'Whole wet cones straight into the kettle. Soft, green and resinous.' },
  { name: 'Millrace', style: 'Pilsner', ink: 'straw', abv: 4.8, ibu: 30, hops: 'Saaz', malt: 'Pilsner', motif: 'waves', blurb: 'Lagered for six weeks. Crisp, floral and very clear.' },
  { name: 'Half Light', style: 'Wheat Beer', ink: 'straw', abv: 5.0, ibu: 14, hops: 'Hallertau', malt: 'Wheat, pilsner', motif: 'wheat', blurb: 'Banana, clove and a soft haze. Best on a warm afternoon.' },
  { name: 'Night Barge', style: 'Oatmeal Stout', ink: 'roast', abv: 5.9, ibu: 35, hops: 'Fuggle', malt: 'Oats, chocolate malt', motif: 'moon', blurb: 'Coffee, cocoa and a creamy oat body. Pours almost black.' },
  { name: 'Coal Wharf', style: 'Porter', ink: 'roast', abv: 6.5, ibu: 38, hops: 'Challenger', malt: 'Brown, black malt', motif: 'bricks', blurb: 'Dark chocolate and a little smoke. The beer we drink all winter.' }
];

/* the date and time of the next Saturday tour, in the visitor's own time zone */
export function nextTour(from = new Date()) {
  const d = new Date(from); d.setHours(BREW.tourHour, 0, 0, 0);
  let add = (BREW.tourDay - d.getDay() + 7) % 7;
  if (add === 0 && from >= d) add = 7;
  d.setDate(d.getDate() + add);
  return d;
}
