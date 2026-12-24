const repo = (name) => `https://github.com/laluxx/${name}`;

// Selected work, by kind. `logo` names a file in public/logos; `short` marks what
// the one-page curriculum keeps.
export const groups = [
  { title: 'C libraries', items: [
    { name: 'rope.h', short: true, url: repo('rope'), text: 'A UTF-8 rope for text editors, in one header', kind: 'C', logo: 'c', year: 2025 },
    { name: 'tensors.h', url: repo('tensors'), text: 'A small machine learning library, in one header', kind: 'C', logo: 'c', year: 2026 },
    { name: 'argl.h', url: repo('argl'), text: 'Typed command-line arguments with readable errors, in one header', kind: 'C', logo: 'c', year: 2024 },
  ] },
  { title: 'Languages', items: [
    { name: 'Amortia', short: true, url: repo('amortia'), text: 'A pure functional language for the BEAM', kind: 'Haskell', logo: 'haskell', year: 2025 },
    { name: 'Catface', url: repo('catface'), text: 'A terminal explorer for the notes, tests and proofs behind Monad', kind: 'Zig', logo: 'zig', year: 2026 },
    { name: 'tree-sitter-monad', url: repo('tree-sitter-monad'), text: 'The grammar that editors use to read Monad', kind: 'JavaScript', logo: 'javascript', year: 2026 },
  ] },
  { title: 'Terminal', items: [
    { name: 'Direx', short: true, url: repo('direx'), text: 'A file manager in the spirit of Dired', kind: 'Zig', logo: 'zig', year: 2026 },
    { name: 'Redit', url: repo('redit'), text: 'A modal text editor', kind: 'Rust', logo: 'rust', mono: true, year: 2024 },
    { name: 'lichiiScan', url: repo('lichiiScan'), text: 'An inspector for the memory of running programs', kind: 'Haskell', logo: 'haskell', year: 2026 },
  ] },
  { title: 'Graphics', items: [
    { name: 'Lume', url: repo('lume'), text: 'An OpenGL engine for 2D games and media', kind: 'C++', logo: 'cplusplus', year: 2024 },
    { name: 'Rei', url: repo('rei'), text: 'A non-Euclidean puzzle game', kind: 'C', logo: 'c', year: 2024 },
    { name: 'Turin', url: repo('turin'), text: 'An interactive Turing machine', kind: 'C', logo: 'c', year: 2024 },
  ] },
  { title: 'Emacs', wide: true, items: [
    { name: 'Crystal Point', short: true, melpa: true, url: repo('crystal-point'), text: 'A cursor that takes the colour of the text under it', kind: 'Emacs Lisp', logo: 'emacs', year: 2024 },
    { name: 'EWM', melpa: true, url: repo('ewm'), text: 'A window manager for Emacs', kind: 'Emacs Lisp', logo: 'emacs', year: 2024 },
    { name: 'Porg', melpa: true, url: repo('porg'), text: 'Org-mode blocks inside source code', kind: 'Emacs Lisp', logo: 'emacs', year: 2025 },
    { name: 'monad-mode', url: repo('monad-mode'), text: 'Editing and evaluating Monad', kind: 'Emacs Lisp', logo: 'emacs', year: 2026 },
    { name: 'luau-mode', url: repo('luau-mode'), text: 'Luau and Roblox projects, with an offline API reader', kind: 'Emacs Lisp', logo: 'emacs', year: 2026 },
    { name: 'Witness', url: repo('witness'), text: 'Named places in files that survive edits and restarts', kind: 'Emacs Lisp', logo: 'emacs', year: 2026 },
    { name: 'coredump', url: repo('coredump'), text: 'Reads and debugs core dumps', kind: 'Emacs Lisp', logo: 'emacs', year: 2026 },
    { name: 'tsv-mode', url: repo('tsv-mode'), text: 'Views and filters tables of tab-separated values', kind: 'Emacs Lisp', logo: 'emacs', year: 2026 },
    { name: 'sqlite-ui', url: repo('sqlite-ui'), text: 'Shows and edits SQLite databases', kind: 'Emacs Lisp', logo: 'emacs', year: 2025 },
  ] },
];

export const work = groups.flatMap(({ title, items }) => items.map((item) => ({ ...item, group: title })));

export const contributions = [
  { text: 'Crystal Point accepted into MELPA', url: 'https://github.com/melpa/melpa/pull/9603' },
  { text: 'EWM accepted into MELPA', url: 'https://github.com/melpa/melpa/pull/9638' },
  { text: 'Porg accepted into MELPA', url: 'https://github.com/melpa/melpa/pull/9737' },
  { text: 'Geiser and Proced faces for the Doom Emacs themes', url: 'https://github.com/doomemacs/themes/pull/881' },
];
