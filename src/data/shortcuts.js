import { sections } from './sections.js';
export const shortcuts = [
  [['Ctrl', 'K'], 'Search and commands, also with /'],
  [['j'], 'Next section'],
  [['k'], 'Previous section'],
  [['g', 'g'], 'Back to the top'],
  ...sections.map(({ key, name }) => [['g', key], name]),
  [['1', '…', '8'], 'Strike a material in the sound section'],
  [['y'], 'Copy the link to this section'],
  [['?'], 'This list'],
];
