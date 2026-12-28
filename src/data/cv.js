// The facts on the printed curriculum. `short` marks what the one-page version keeps.
export const summary = 'Systems programmer and programming language designer working mostly in C. I am building one system from the ground up: Monad, a functional systems language and its compiler; Obsidian, a Vulkan graphics engine; Glemax, a programmable editor that runs on both; and XOS, the declarative operating system that brings them together.';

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
      { text: 'Synthesised footsteps, impacts and water from physics, with Steam Audio for acoustics and Jolt for bodies.' },
      { text: 'Added editable distance-field worlds, spectral water and particle liquids on the GPU.' },
      { short: true, text: 'Embedded Monad for live scripting. Scripts recompile while the engine runs, and every handle they hold is checked by type and generation.' },
      { short: true, text: 'Published an interactive museum of its features, with a WebGL 2 edition that runs in the browser.' },
    ],
  },
  {
    name: 'Glemax', what: 'Programmable editor in the tradition of Emacs', kind: 'C, Monad', since: 2025, url: 'https://github.com/laluxx/glemax',
    points: [
      { short: true, text: 'Wrote the core in C: a UTF-8 rope grown from my library rope.h, windows and frames, undo, text properties, keymaps, minibuffer and incremental Tree-sitter highlighting.' },
      { short: true, text: 'Replaced Guile with one persistent Monad image that evaluates commands, configuration and libraries. Obsidian draws every frame.' },
      { text: 'Compares its behaviour with GNU Emacs through differential tests.' },
    ],
  },
  {
    name: 'XOS', what: 'Declarative operating system', kind: 'Monad, Nix, Python', since: 2026, url: 'https://github.com/laluxx/xos',
    points: [
      { short: true, text: 'Declared a whole Linux system as typed Monad values: packages, services, colours and five editions that inherit from each other. A compiled Monad program emits the manifest, and a pinned NixOS base builds the image from it.' },
      { text: 'Built a 1.25 GB installer, tested in virtual machines with the network cut halfway. XOS runs on my laptop.' },
      { text: 'It ships Emacs and Hyprland today; Glemax and Obsidian are not packaged for it yet.' },
    ],
  },
];

export const languages = [
  ['Most of my work', 'C, Monad, GLSL, Emacs Lisp, Python'],
  ['Projects', 'C++, Rust, Zig, Haskell, x86-64 assembly, Bash, JavaScript, Lua, Scheme'],
  ['Smaller programs', 'Clojure, OCaml, Erlang, Ruby, Gleam, Common Lisp, Raku'],
  ['Tools and interfaces', 'Vulkan, SPIR-V, OpenGL, WebGL 2, LLVM, libclang, Tree-sitter, CMake, Make, Git, GitHub Actions, Linux'],
];

// The CV sent with applications (npm run apply): concrete, searchable, one column.
export const applying = {
  summary: 'Systems programmer working mostly in C, with experience in compilers, real-time graphics and developer tools. Author of a compiled functional language, a Vulkan graphics engine, a programmable text editor and a declarative Linux system, all open source and built to fit together. Comfortable from x86-64 machine code to GPU shaders, tests and continuous integration.',
  projects: [
    {
      title: 'Monad: functional systems language and compiler', url: 'https://github.com/laluxx/monadc', when: 'February 2026 – present',
      points: [
        'Designed and wrote a native compiler in C with an LLVM backend: type inference, algebraic data types, type classes, effects with handlers and dependent types.',
        'Read C headers directly through libclang, so programs call C libraries without written bindings.',
        'Built a REPL with JIT compilation that attaches to running programs, a language server, a formatter and an embedding API.',
        'Cover the compiler with about 3,000 test programs that run in GitHub Actions.',
      ],
    },
    {
      title: 'Obsidian: real-time 3D engine and scene editor', url: 'https://github.com/laluxx/obsidian', when: '2025 – present',
      points: [
        'Wrote a Vulkan 1.3 renderer in C23 with mesh shaders, bindless resources, physically based materials, cascaded soft shadows and HDR post-processing.',
        'Created a procedural audio system that synthesises footsteps and impacts from the physics of each material, and compiled it to 30 KB of WebAssembly for the web.',
        'Integrated Jolt Physics, Steam Audio and live scripting with recompilation while the engine runs.',
        'Published a playable 3D demo for browsers in WebGL 2 and JavaScript: laluxx.github.io/obsidian',
      ],
    },
    {
      title: 'Glemax: programmable text editor', url: 'https://github.com/laluxx/glemax', when: 'November 2025 – present',
      points: [
        'Wrote the editor core in C: text storage grown from rope.h, windows, undo, key maps, Tree-sitter highlighting, and differential tests against GNU Emacs.',
      ],
    },
    {
      title: 'rope.h: text structure for editors in one C header', url: 'https://github.com/laluxx/rope', when: 'November 2025 – present',
      points: [
        'Wrote a UTF-8 rope on a red-black tree with 50 tests; used in Obsidian and the basis of Glemax.',
      ],
    },
    {
      title: 'XOS: declarative Linux system', url: 'https://github.com/laluxx/xos', when: '2026 – present',
      points: [
        'Declared packages, services and five inheriting editions as typed Monad values, built on NixOS, tested by installing in virtual machines, and in use on my own laptop.',
      ],
    },
  ],
  skills: [
    ['Languages', 'C, C++, Python, JavaScript, GLSL, Rust, Zig, Haskell, Bash, Lua, Emacs Lisp, x86-64 assembly'],
    ['Compilers', 'LLVM, libclang, parsing, type inference, JIT compilation, language server protocol'],
    ['Graphics', 'Vulkan, SPIR-V, OpenGL, WebGL 2'],
    ['Tools', 'Linux, Git, GitHub Actions, CI/CD, CMake, Make, automated testing'],
  ],
  open: [
    'Three packages accepted into MELPA (Crystal Point, EWM, Porg); theme support merged into Doom Emacs.',
  ],
};
