// The commit of Obsidian that the water is built from (npm run water), the soft world's
// shapes are copied from, and the frames of the museum were taken from.
export const commit = 'a6f1578d836efcd1c53be9c29ec1a127dc1535e1';
export const source = (path) => `https://github.com/laluxx/obsidian/blob/${commit}/${path}`;

// The walk: one room opens into the next. [file, name, what one sees, what the engine does there]
export const walk = [
  ['hall', 'The first hall', 'A hall with marble plinths, shafts of sun and a polished floor that mirrors the word obsidian.', 'Skylight is baked into a volume, so it bounces. The floor mirrors what is on screen.'],
  ['nave', 'The nave', 'A tall hall at dusk: coloured glass throws red and violet onto stone, and bronze balls hang from a bridge.', 'Sunlight takes the colour of the glass it passes through, and every shadow softens with distance.'],
  ['gates', 'Four gates', 'A basin at dusk before a small house with four doorways edged in turquoise, amber, pink and green.', 'Grass is geometry, culled blade by blade on the GPU. Behind each door is another world.'],
  ['baths', 'The baths', 'White tiled columns standing in still turquoise water, a red ball afloat between them.', 'The pool is solved wave by wave. Caustics are projected through the ripples that are really there.'],
  ['town', 'The rose town', 'A town of pink brick on an island of rose-coloured grass, painted under a violet sky.', 'Its own sky, its own sea, and a picture that turns to paint as you arrive.'],
  ['soft', 'The soft world', 'Caramel hills with pink arches, a violet cube melting into the ground and an enormous planet behind.', 'Hills, arches and creatures are one distance field. What you throw becomes ground.'],
  ['lamps', 'After dark', 'A dark walkway towards a ring of light, with two hundred warm lamps hanging over black water.', 'Two hundred lamps breathe over black water, and every one is in it twice.'],
];
// More of it, in a strip.
export const strip = [
  ['planets', 'A glowing sun on a brass stand, ringed by orbits, mirrored in a black floor under stars.', 'The planetarium, with true constellations'],
  ['deep', 'A deep pool with lamps under water and a fall at its far end.', 'Lamps under water, and colour lost with depth'],
  ['study', 'A study with green walls, a red carpet, shelves of books and a marble chess board under a lamp.', 'The study. The board plays back'],
  ['meadow', 'A wooden deck beside a flowering meadow in golden evening light.', 'Outside, an hour before dark'],
  ['shore', 'A wave breaking along a painted beach, the wet sand mirroring the evening.', 'Waves steepen, break and run up the sand'],
  ['liquids', 'Water racing up the side of a rocked tank, and honey barely moving in the next.', 'Water and honey, solved as particles'],
  ['glass', 'Coloured and clear glass dragons beside a chess set in a white hall.', 'Glass that bends and absorbs light'],
  ['melt', 'The editor: a ring half melted into yellow ground, with its radius, thickness and smoothness in a panel.', 'The editor, inside the running world'],
  ['pane', 'A curved pane of glass floating in the nave, showing a map with the current room lit.', 'Frame times, memory and a map, on curved glass'],
];
