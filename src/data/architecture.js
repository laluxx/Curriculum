const obsidian = 'https://github.com/laluxx/obsidian/tree/main/';
const glemax = 'https://github.com/laluxx/glemax/blob/HEAD/';
const monadc = 'https://github.com/laluxx/monadc/tree/main/';

export const nodes = {
  monad: { name: 'Monad', role: 'the language', text: 'A compiler, a runtime and an embedding API. Both other projects link it as a library and keep one live Monad image for as long as they run.', links: [['Embedding API', `${monadc}src/embed`]] },
  obsidian: { name: 'Obsidian', role: 'the engine', text: 'Windows, input, scene, physics, sound and everything drawn. Glemax uses it as a shared library. Its own editor and museum are applications of the same engine.', links: [['Monad host in C', `${obsidian}src/monad`]] },
  glemax: { name: 'Glemax', role: 'the editor', text: 'Buffers, windows, keymaps and commands in C, with the editor’s library written in Monad. It has no renderer and no language runtime of its own.', links: [['Editor library in Monad', 'https://github.com/laluxx/glemax/tree/HEAD/lisp']] },
};

export const edges = {
  'glemax-monad': { from: 'glemax', to: 'monad', name: 'Glemax runs on Monad', short: 'evaluates', text: 'Glemax links the Monad compiler, embedding, live-evaluation and runtime archives. Commands, configuration, timers and M-x all meet in one persistent image, so a function you redefine is the one the next key press calls.', evidence: 'libmonad-compiler.a  libmonad-embed.a  libmonad-live.a  libmonad.a', links: [['Makefile', `${glemax}Makefile`]] },
  'glemax-obsidian': { from: 'glemax', to: 'obsidian', name: 'Glemax draws with Obsidian', short: 'draws', text: 'Every glyph, fringe mark and window edge goes through the engine. Faces and text properties become a render plan, and the plan becomes one GPU frame.', evidence: 'libobsidian.so', links: [['Rendering boundary', `${glemax}docs/ARCHITECTURE.md`]] },
  'obsidian-monad': { from: 'obsidian', to: 'monad', name: 'Obsidian is scripted in Monad', short: 'is scripted by', text: 'The engine embeds one Monad runtime and gives it narrow capabilities: scene, camera, materials, physics, sound. Every handle a script holds is checked by type and generation before C touches it.', evidence: 'libmonad-embed.so  libmonad-compiler.so', links: [['Embedding contract', 'https://github.com/laluxx/obsidian/blob/main/docs/EMBEDDING.org']] },
};

export const journeys = [
  { id: 'key', name: 'Press a key in Glemax', steps: [
    { at: ['obsidian'], text: 'Obsidian’s window receives the key.' },
    { at: ['glemax', 'glemax-obsidian'], text: 'Glemax looks the key up in the active keymaps.' },
    { at: ['monad', 'glemax-monad'], text: 'The binding is a Monad closure in the live image. It runs.' },
    { at: ['glemax', 'glemax-monad'], text: 'The closure calls a C primitive, which edits the rope and records undo.' },
    { at: ['obsidian', 'glemax-obsidian'], text: 'The changed lines become a new render plan, and Obsidian presents the frame.' },
  ] },
  { id: 'reload', name: 'Change a script while Obsidian runs', steps: [
    { at: ['obsidian'], text: 'A worker thread reads the saved file into a snapshot.' },
    { at: ['obsidian'], text: 'The owner thread checks that the file has not changed again since.' },
    { at: ['monad', 'obsidian-monad'], text: 'Monad compiles the snapshot and publishes the new native code.' },
    { at: ['obsidian', 'obsidian-monad'], text: 'Only after that succeeds are the script’s callbacks registered with the engine.' },
  ] },
];
