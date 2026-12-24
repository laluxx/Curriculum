// The facts on the printed curriculum. `short` marks what the one-page version keeps.
export const summary = 'Systems programmer and programming language designer working mostly in C. I am building three connected projects from the ground up: Monad, a functional systems language and its compiler; Obsidian, a Vulkan graphics engine; and Glemax, a programmable editor that runs on both.';

export const projects = [
  {
    name: 'Monad', what: 'Functional systems language and compiler', kind: 'C, Monad, LLVM', since: 2026, url: 'https://github.com/laluxx/monadc',
    points: [
      { short: true, text: 'Designed the language: Hindley–Milner inference, algebraic data types, type classes with checked laws, indexed dependent types, and effects with handlers. Parenthesised and indented notation parse to the same tree.' },
      { short: true, text: 'Wrote the compiler in C with an LLVM backend. C headers are read through libclang, so libraries are called without bindings.' },
      { text: 'Built a quantitative analysis that counts uses per branch, checks ownership, and frees strings and flat layouts automatically where it can prove that is safe.' },
      { text: 'Writing a second backend in Monad itself, with its own x86-64 encoder, ELF writer and linker. It compiles a small part of the language so far.' },
      { short: true, text: 'Added a REPL that attaches to running programs, a language server, a formatter, property testing and an embedding API, covered by about 3,000 test programs in CI.' },
    ],
  },
  {
    name: 'Obsidian', what: 'Native graphics engine and scene editor', kind: 'C23, Vulkan 1.3, GLSL', since: 2025, url: 'https://github.com/laluxx/obsidian',
    points: [
      { short: true, text: 'Built the renderer on mesh and task shaders with bindless resources, physically based materials, image-based lighting, soft cascaded shadows and an HDR post-processing chain.' },
      { text: 'Made footsteps and impacts synthesised from surface materials, with Steam Audio for occlusion and reverberation, and Jolt for physics.' },
      { short: true, text: 'Embedded Monad for live scripting. Scripts recompile while the engine runs, and every handle they hold is checked by type and generation.' },
      { short: true, text: 'Published an interactive museum of its features, with a WebGL 2 edition that runs in the browser.' },
    ],
  },
  {
    name: 'Glemax', what: 'Programmable editor in the tradition of Emacs', kind: 'C, Monad', since: 2025, url: 'https://github.com/laluxx/glemax',
    points: [
      { short: true, text: 'Wrote the core in C: a UTF-8 rope, windows and frames, undo, text properties, keymaps, minibuffer and incremental Tree-sitter highlighting.' },
      { short: true, text: 'Replaced Guile with one persistent Monad image that evaluates commands, configuration and libraries. Obsidian draws every frame.' },
      { text: 'Compares its behaviour with GNU Emacs through differential tests.' },
    ],
  },
];

export const languages = [
  ['Most of my work', 'C, Monad, GLSL, Emacs Lisp, Python'],
  ['Projects', 'C++, Rust, Zig, Haskell, x86-64 assembly, Bash, JavaScript, Lua, Scheme'],
  ['Smaller programs', 'Clojure, OCaml, Erlang, Ruby, Gleam, Common Lisp, Raku'],
  ['Tools and interfaces', 'Vulkan, SPIR-V, OpenGL, WebGL 2, LLVM, libclang, Tree-sitter, CMake, Make, Git, GitHub Actions, Linux'],
];
