// Every excerpt is copied verbatim from a repository at a fixed commit.
// `npm run samples` fetches them; `npm run samples:check` proves they still match.
const monadc = { repo: 'laluxx/monadc', commit: '63989c135b3000f54add97459975be0cc89dddfd' };
const glemax = { repo: 'laluxx/glemax', commit: '1c82127deb5a85ba6423ee56641496e0abbfdbef' };

// XOS: the declaration shown on the page, and the editions compiled from it.
export const xos = { repo: 'laluxx/xos', commit: '057f5421cdc8e958de66591ee137e0c276f1c3d9' };

const vec = 'core/prelude/Data/Vec.mon';
const deduction = 'core/Logic/Derivation/NaturalDeduction.mon';

export const samples = {
  shapes: { ...monadc, path: 'README.md', from: 'module Main', to: 'show (total [(Circle 2), (Rect 3 4), (Rect 5 1)])' },
  quantities: { ...monadc, path: 'tests/qtt/qtt_usage_report.mon', from: '(define choose', to: '(show (local-use 7))' },
  vector: { ...monadc, path: vec, from: 'data Vec :: Nat', to: 'tail (VCons _ xs) = xs' },
  effects: { ...monadc, path: 'how_to/AbortiveEffects.mon', from: '(effect Example.Abort.raise', to: 'recover-code) 23 "result variable instantiates to Int"' },
  proofs: { ...monadc, path: deduction, from: 'data NDProof ::', to: 'NDProof gamma (AndFormula p q) → NDProof gamma q' },
  laws: { ...monadc, path: 'how_to/QuickCheck.mon', from: 'class Additive a where', to: '  zero        -> 0' },
  raylib: { ...monadc, path: 'how_to/RaylibSpeedrun.mon', from: 'include <raylib.h>', to: '  EndDrawing' },
  syscalls: { ...monadc, path: 'core/System/Posix/FileDescriptor.mon', from: 'define sys-open ::', to: '        mov fd %rdi\n        syscall ret' },
  frames: { ...glemax, path: 'lisp/frames.mon', from: '(define (find-file-other-frame filename)', to: '  (find-file filename))' },
  system: { ...xos, path: 'system.mon', from: 'configuration xos :: System', to: '"#ff8197")' },
};

export const sourceUrl = ({ repo, commit, path }) => `https://github.com/${repo}/blob/${commit}/${path}`;
