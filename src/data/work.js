const repo = (name) => `https://github.com/laluxx/${name}`;

export const work = [
  { name: 'Crystal Point', url: repo('crystal-point'), text: 'An Emacs cursor that takes the colour of the text under it', kind: 'Emacs Lisp', year: 2024 },
  { name: 'Amortia', url: repo('amortia'), text: 'A pure functional language that compiles to the BEAM', kind: 'Haskell', year: 2025 },
  { name: 'XOS', url: repo('xos'), text: 'A Linux system declared in Monad', kind: 'Monad, Python', year: 2026 },
  { name: 'Catface', url: repo('catface'), text: 'A terminal explorer for the notes, tests and proofs behind Monad', kind: 'Zig', year: 2026 },
  { name: 'Direx', url: repo('direx'), text: 'A terminal file manager in the spirit of Dired', kind: 'Zig', year: 2026 },
  { name: 'rope.h', url: repo('rope'), text: 'A UTF-8 rope for text editors, in one header', kind: 'C', year: 2025 },
  { name: 'Lume', url: repo('lume'), text: 'An OpenGL engine for 2D games and media', kind: 'C++', year: 2024 },
  { name: 'Redit', url: repo('redit'), text: 'A modal text editor for the terminal', kind: 'Rust', year: 2024 },
  { name: 'Rei', url: repo('rei'), text: 'A non-Euclidean puzzle game', kind: 'C', year: 2024 },
  { name: 'Turin', url: repo('turin'), text: 'An interactive Turing machine', kind: 'C', year: 2024 },
  { name: 'Porg', url: repo('porg'), text: 'Org-mode blocks inside source code', kind: 'Emacs Lisp', year: 2025 },
];

export const contributions = [
  { text: 'Crystal Point accepted into MELPA', url: 'https://github.com/melpa/melpa/pull/9603' },
  { text: 'EWM accepted into MELPA', url: 'https://github.com/melpa/melpa/pull/9638' },
  { text: 'Porg accepted into MELPA', url: 'https://github.com/melpa/melpa/pull/9737' },
  { text: 'Geiser and Proced faces for the Doom Emacs themes', url: 'https://github.com/doomemacs/themes/pull/881' },
];
