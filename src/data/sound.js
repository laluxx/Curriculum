// The eight grounds of the engine, in the order of its ObsSurface enum. Colours are
// display-p3 and run from the lowest resonance to the highest. The rest shapes how
// light leaves a blow; what it is made of comes from the synthesiser.
//                                                                             speed drag gravity swirl  up  width
const s = (name, colors, motion) => ({ name, colors, motion });
export const surfaces = [
  s('Stone', [[1, .23, .08], [1, .62, .22], [1, .93, .78]], [900, 3.1, 420, 70, .1, 1.5]),
  s('Wood', [[.86, .1, .05], [1, .42, .04], [1, .8, .2]], [760, 2.5, 180, 130, .15, 1.6]),
  s('Grass', [[0, .5, .32], [.25, 1, .2], [.9, 1, .25]], [640, 2.1, -40, 240, .55, 1.5]),
  s('Metal', [[.22, .2, 1], [.2, .72, 1], [.95, .97, 1]], [1500, 2.1, 380, 30, .1, 1.3]),
  s('Glass', [[1, .1, .62], [.45, .5, 1], [.2, 1, .9]], [1150, 2.3, 40, 110, .05, 1.2]),
  s('Carpet', [[.5, .05, 1], [1, .08, .45], [1, .5, .5]], [460, 2.7, -20, 280, .1, 2.2]),
  s('Gravel', [[1, .32, 0], [1, .72, .1], [1, .95, .6]], [980, 1.7, 1050, 20, .45, 2]),
  s('Water', [[.05, .15, 1], [0, .65, 1], [.35, 1, .85]], [980, 1.5, 980, 60, .7, 1.7]),
];
export const strikers = [
  { id: 'foot', name: 'Foot' },
  { id: 'steel', name: 'Steel ball', surface: 3 },
  { id: 'glass', name: 'Glass ball', surface: 4 },
  { id: 'wood', name: 'Wooden ball', surface: 1 },
  { id: 'mallet', name: 'Mallet' },
];
// The commit the synthesiser is built from: npm run synth
export const commit = '130c138e1ecd54794e0f4ea328093de9b4f83d2c';
export const engine = `https://github.com/laluxx/obsidian/blob/${commit}/src/audio/`;
