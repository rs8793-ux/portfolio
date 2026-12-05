// Everything here is invented: the bakery, its street, its bakes and its prices.
// The 24 pictures in img/breads/ are Jessi Sun's clay-style bread illustrations.
export const BAKERY = {
  name: 'Sourwell',
  street: '14 Marrow Lane',
  hours: 'Tuesday to Sunday, 7:00 a.m. until we sell out (usually about 2 p.m.). Closed Mondays, when the starter rests.',
};

const STEPS = {
  bread: ['Starter fed the afternoon before', 'Mixed, rested and folded by hand', 'Shaped and proofed cold overnight', 'Topped or scored at 4 a.m.', 'Baked hot until the crust sings'],
  sweet: ['Enriched dough mixed with butter and milk', 'Rested, then rolled and filled', 'Proofed warm for an hour and a half', 'Baked golden', 'Finished by hand once it has cooled'],
  laminated: ['Dough rested overnight', 'Butter block folded in three times', 'Rolled, cut and shaped', 'Proofed warm, egg-washed twice', 'Baked until every layer shatters'],
  cookie: ['Brown butter cooled overnight', 'Mixed with chunks and nuts', 'Scooped into heavy balls', 'Rested cold for a day', 'Baked so the middle stays soft'],
  savoury: ['Soft dough mixed at dawn', 'Shaped into boats, rounds and slabs', 'Topped generously', 'Baked until the cheese blisters', 'Out warm before lunch'],
};

const M = (n, id, name, kind, cat, price, out, line, keys, blurb, allergens) => ({
  id, no: String(n).padStart(2, '0'), img: `img/breads/b${String(n).padStart(2, '0')}.webp`,
  name, kind, cat, price, out, line, keys, blurb, allergens, steps: STEPS[cat],
});

export const MENU = [
  M(1, 'strawberry-bun', 'Strawberry Cream Bun', 'Pull-apart bun', 'sweet', 4.2, 'out at 9:00', 'Whipped cream, whole berries',
    ['strawberry cream', 'cream bun', 'strawberry bun'], 'A pull-apart milk bun, piped with vanilla cream and crowned with whole strawberries and a dust of icing sugar.', 'wheat, milk, egg'),
  M(2, 'tomato-focaccia', 'Tomato & Basil Focaccia', 'By the slab', 'savoury', 4.5, 'out at 9:30', 'Dimpled with ten fingers',
    ['focaccia', 'tomato', 'basil'], 'A wet, olive-oil dough dimpled all over, then topped with cherry tomatoes, basil and a little melted cheese.', 'wheat, milk'),
  M(3, 'pistachio-loaf', 'Pistachio Raspberry Loaf', 'Filled loaf', 'sweet', 5.6, 'out at 10:00', 'Pistachio cream, raspberries',
    ['pistachio', 'raspberry'], 'A soft loaf split and spread with pistachio cream, studded with raspberries and crushed pistachios.', 'wheat, milk, egg, pistachio'),
  M(4, 'cheese-pretzel', 'Cheese Pretzel', 'Lye-dipped', 'savoury', 3.8, 'out at 8:30', 'Dark crust, melted cheese',
    ['pretzel', 'cheese pretzel'], 'Dipped, salted and baked dark, with a puddle of mountain cheese melted into the knot.', 'wheat, milk'),
  M(5, 'matcha-mochi', 'Matcha Mochi Ring', 'Chewy ring', 'sweet', 4.4, 'out at 9:15', 'Stretchy mochi, red bean',
    ['matcha', 'mochi', 'red bean'], 'A matcha dough ring wrapped around red bean paste and a sheet of mochi that stretches when you tear it.', 'wheat, milk, soy'),
  M(6, 'corn-ham-bun', 'Corn & Ham Cheese Bun', 'Soft roll', 'savoury', 3.9, 'out at 10:30', 'Sweetcorn, ham, mayo',
    ['corn', 'ham'], 'A pillowy roll heaped with sweetcorn, diced ham and a little mayonnaise, baked until it browns at the edges.', 'wheat, milk, egg'),
  M(7, 'ube-bagel', 'Ube Cream Cheese Bagel', 'Boiled bagel', 'sweet', 4.1, 'out at 8:00', 'Purple yam, cream cheese',
    ['ube bagel', 'ube cream', 'ube', 'purple'], 'A purple yam bagel, boiled then baked, with a seam of cream cheese running all the way round.', 'wheat, milk'),
  M(8, 'corn-boat', 'Chilli Corn Boat', 'Open boat', 'savoury', 3.6, 'out at 11:00', 'Sweetcorn, chilli butter',
    ['boat', 'chilli corn', 'chili'], 'A long open roll filled with sweetcorn and a stripe of chilli butter, crisp at both ends.', 'wheat, milk'),
  M(9, 'croissant', 'Butter Croissant', '27 layers', 'laminated', 2.9, 'out at 7:20', 'Folded in three times',
    ['croissant', 'butter croissant', 'croissants'], 'Folded three times over two days, rolled by hand and glazed twice. It flakes onto your coat. We think that is a feature.', 'wheat, milk, egg'),
  M(10, 'egg-chive-roll', 'Egg & Chive Roll', 'Baked boat', 'savoury', 4.3, 'out at 10:00', 'Soft eggs, cheese, chives',
    ['egg roll', 'chive', 'scrambled'], 'A crusty boat filled with soft scrambled egg and cheese, then baked again and showered with chives.', 'wheat, milk, egg'),
  M(11, 'sugar-croissant', 'Pearl Sugar Croissant', 'Croissant', 'laminated', 3.2, 'out at 7:40', 'Crunchy sugar on top',
    ['pearl sugar', 'sugar croissant'], 'Our croissant again, finished with pearl sugar that stays crunchy on top of the glaze.', 'wheat, milk, egg'),
  M(12, 'mushroom-focaccia', 'Mushroom Focaccia', 'By the slab', 'savoury', 4.8, 'out at 9:30', 'Roast mushrooms, herbs',
    ['mushroom'], 'Open-crumbed focaccia with roast mushrooms, thyme and cracked pepper pressed into the dimples.', 'wheat'),
  M(13, 'choc-cookie', 'Brown Butter Chunk Cookie', 'Cookie', 'cookie', 2.6, 'out at 11:00', 'Dark chocolate, hazelnuts',
    ['cookie', 'chocolate chip', 'chunk'], 'A heavy, soft-centred cookie with brown butter, chunks of dark chocolate and toasted hazelnuts.', 'wheat, milk, egg, hazelnut'),
  M(14, 'pizza-bun', 'Little Pizza Round', 'Round', 'savoury', 4.0, 'out at 12:00', 'Salami, mushroom, olive',
    ['pizza'], 'A thick, soft round topped like a pizza: tomato, salami, mushrooms and olives under bubbling cheese.', 'wheat, milk'),
  M(15, 'strawberry-danish', 'Strawberry Custard Danish', 'Danish', 'laminated', 4.6, 'out at 8:45', 'Custard, fresh berries',
    ['danish', 'custard'], 'Square laminated pastry with a well of vanilla custard and a pile of halved strawberries.', 'wheat, milk, egg'),
  M(16, 'double-choc-cookie', 'Double Chocolate Walnut', 'Cookie', 'cookie', 2.8, 'out at 11:00', 'Cocoa dough, walnuts',
    ['double chocolate', 'walnut cookie', 'walnut'], 'Cocoa cookie dough loaded with walnuts and dark chocolate, crisp at the rim and fudgy inside.', 'wheat, milk, egg, walnut'),
  M(17, 'fig-loaf', 'Fig & Walnut Country Loaf', 'Country loaf', 'bread', 8.5, 'out at 6:40', '36 hours, full of fruit',
    ['fig', 'country loaf', 'sourdough'], 'Our slow sourdough, folded with dried figs and walnuts. A dark, blistered crust; cut it and every slice is full of fruit.', 'wheat, walnut'),
  M(18, 'cheese-lava', 'Molten Cheese Roll', 'Laminated roll', 'laminated', 4.4, 'out at 10:30', 'Cheese that runs',
    ['molten cheese', 'cheese roll', 'lava'], 'Croissant dough wrapped around a block of cheese that melts and runs out of the end as it bakes.', 'wheat, milk, egg'),
  M(19, 'matcha-sandwich', 'Matcha Bagel Sandwich', 'Filled bagel', 'sweet', 5.2, 'out at 9:00', 'Red bean, butter, cheese',
    ['matcha bagel', 'bagel sandwich'], 'A matcha bagel split and filled with sweet red beans and a slice of salted butter cheese.', 'wheat, milk'),
  M(20, 'pea-bun', 'Garden Pea & Bacon Bun', 'Soft round', 'savoury', 3.9, 'out at 11:30', 'Peas, bacon, onion',
    ['pea', 'bacon'], 'A soft round loaded with garden peas, smoky bacon and spring onion.', 'wheat, milk'),
  M(21, 'praline-cube', 'Hazelnut Praline Cube', 'Laminated cube', 'laminated', 5.4, 'out at 9:45', 'Baked in a cube tin',
    ['cube', 'praline', 'hazelnut'], 'Croissant dough baked in a cube tin, filled and crowned with hazelnut praline cream.', 'wheat, milk, egg, hazelnut'),
  M(22, 'avocado-toast', 'Avocado Egg Toast', 'Open toast', 'savoury', 6.9, 'out at 11:00', 'Avocado, egg, chicken',
    ['avocado', 'toast'], 'A thick slice of seeded bread with avocado, shredded chicken, tomato, basil and a jammy half egg.', 'wheat, egg, sesame'),
  M(23, 'ube-roll', 'Ube Swirl Roll', 'Rolled bun', 'sweet', 3.8, 'out at 10:00', 'Purple yam, sesame',
    ['ube roll', 'ube swirl', 'swirl'], 'A soft roll spiralled with ube paste and cream, topped with sesame seeds.', 'wheat, milk, egg, sesame'),
  M(24, 'chilli-croissant', 'Chilli Cheese Croissant', 'Savoury croissant', 'laminated', 4.2, 'out at 10:30', 'Spicy tomato, cheese',
    ['chilli cheese', 'spicy', 'chilli croissant'], 'A croissant filled with slow-cooked spicy tomato and finished with melted cheese and chives.', 'wheat, milk, egg'),
];

export const byId = (id) => MENU.find((m) => m.id === id);
export const euro = (n) => '€' + n.toFixed(2);
