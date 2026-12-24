export const exhibits = [
  {
    id: 'types', sample: 'shapes', name: 'Types and inference', title: 'Types where they help, inferred where they don’t',
    text: 'Inference is Hindley–Milner, with algebraic data types, pattern matching and type classes. Signatures are optional, and missing patterns are reported.',
    command: './shapes', output: '29',
  },
  {
    id: 'quantities', sample: 'quantities', name: 'Quantities', title: 'The compiler counts every use',
    text: 'Quantitative types track how often a value is used, branch by branch. x is used once or twice depending on the condition, and unused is never needed, so its count is zero. The checker covers a growing part of the language, not yet all of it.',
    command: 'monad --trace=qtt-proof',
    output: 'choose/x#1 = choice(1,2)\nchoose/condition#2 = 1\nchoose/unused#3 = 0\nlocal-use/x#4 = 1\nlocal-use/local#5 = 2',
  },
  {
    id: 'dependent', sample: 'vector', name: 'Dependent types', title: 'The length is part of the type',
    text: 'A Vec carries its length as an index. head and tail ask for a length of S n, one more than something, so a single clause covers every case and nothing has to handle an empty vector.',
    command: 'monad test core/prelude/Data/Vec.mon', output: '✓ core/prelude/Data/Vec tests passed',
  },
  {
    id: 'effects', sample: 'effects', name: 'Effects', title: 'Effects are declared, performed and handled',
    text: 'An operation states its payload, its result, and how often it may resume. raise resumes zero times, so no continuation is captured and the handler’s value becomes the answer.',
    command: 'monad test how_to/AbortiveEffects.mon',
    output: '✓ result variable instantiates to Int\n✓ each use receives a fresh instance\n✓ an abort discards its certified pure strict context',
  },
  {
    id: 'proofs', sample: 'proofs', name: 'Proofs', title: 'A proof is a value',
    text: 'NDProof is indexed by its assumptions and its conclusion, so each constructor is an inference rule and a badly formed proof has no constructor. Weakening and cut are ordinary recursive functions over proofs.',
    command: 'monad test core/Logic/Derivation/NaturalDeduction.mon', output: '✓ core/Logic/Derivation/NaturalDeduction tests passed',
  },
  {
    id: 'laws', sample: 'laws', name: 'Laws', title: 'Type classes state their laws',
    text: 'Laws belong to the class. The compiler proves them by enumeration when the type is finite. Otherwise it searches for a counterexample, shrinks what it finds, and prints a command that replays it.',
    command: 'monad test how_to/QuickCheck.mon', output: '✓ left-identity   100 cases\n✓ right-identity  100 cases\n✓ associativity   100 cases',
  },
  {
    id: 'c', sample: 'raylib', name: 'C libraries', title: 'Include a C header and call it',
    text: 'There are no bindings to write. libclang reads the header and gives Monad the types and the calling convention. This is the whole program: it opens a 1080p window with raylib.',
    command: 'monad RaylibSpeedrun.mon -o window', output: 'INFO: FONT: Default font loaded successfully (224 glyphs)',
  },
  {
    id: 'memory', sample: 'syscalls', name: 'Memory and machine', title: 'Down to the system call',
    text: 'Layouts match C structs, and assembly sits inside ordinary functions with the foreign effect visible in the type. Ownership analysis frees strings and flat layouts automatically where it can prove that is safe.',
    command: 'monad test core/System/Posix/FileDescriptor.mon', output: '✓ core/System/Posix/FileDescriptor tests passed',
  },
];

// One function in both notations, placed on a character grid: [text, kind, column, row] for each.
export const notation = [
  { text: '(', kind: 'paren', a: [0, 0] },
  { text: 'define', kind: 'key', a: [1, 0], b: [0, 0] },
  { text: '(', kind: 'paren', a: [8, 0] },
  { text: 'square', kind: 'name', a: [9, 0], b: [7, 0] },
  { text: '[', kind: 'paren', a: [16, 0] },
  { text: 'x', kind: 'name', a: [17, 0], b: [2, 1] },
  { text: '::', kind: 'op', a: [19, 0], b: [14, 0] },
  { text: 'Int', kind: 'type', a: [22, 0], b: [17, 0] },
  { text: ']', kind: 'paren', a: [25, 0] },
  { text: '->', kind: 'op', a: [27, 0], b: [21, 0] },
  { text: 'Int', kind: 'type', a: [30, 0], b: [24, 0] },
  { text: ')', kind: 'paren', a: [33, 0] },
  { text: '->', kind: 'op', b: [4, 1] },
  { text: '(', kind: 'paren', a: [2, 1] },
  { text: '*', kind: 'op', a: [3, 1], b: [9, 1] },
  { text: 'x', kind: 'name', a: [5, 1], b: [7, 1] },
  { text: 'x', kind: 'name', a: [7, 1], b: [11, 1] },
  { text: '))', kind: 'paren', a: [8, 1] },
];
export const notations = {
  a: '(define (square [x :: Int] -> Int)\n  (* x x))',
  b: 'define square :: Int -> Int\n  x -> x * x',
};
