const obsidian = 'https://github.com/laluxx/obsidian/tree/main/';
const glemax = 'https://github.com/laluxx/glemax/blob/HEAD/';
const monadc = 'https://github.com/laluxx/monadc/tree/main/';

const xos = 'https://github.com/laluxx/xos/blob/main/';

export const nodes = {
  xos: { name: 'XOS', role: 'the system', text: 'The machine that all of this is for: a Linux system written down as one typed Monad value. It is built from that value and runs on my laptop. Glemax and Obsidian are not packaged for it yet; once they are, the language, the editor and the engine come with the machine.', links: [['The declaration', `${xos}system.mon`], ['Its editions', `${xos}profiles.mon`]] },
  monad: { name: 'Monad', role: 'the language', text: 'A compiler, a runtime and an embedding API. Both other projects link it as a library and keep one live Monad image for as long as they run.', links: [['Embedding API', `${monadc}src/embed`]] },
  obsidian: { name: 'Obsidian', role: 'the engine', text: 'Windows, input, scene, physics, sound and everything drawn. Glemax uses it as a shared library. Its own editor and museum are applications of the same engine.', links: [['Monad host in C', `${obsidian}src/monad`]] },
  glemax: { name: 'Glemax', role: 'the editor', text: 'Buffers, windows, keymaps and commands in C, with the editor’s library written in Monad. It has no renderer and no language runtime of its own.', links: [['Editor library in Monad', 'https://github.com/laluxx/glemax/tree/HEAD/lisp']] },
};

export const edges = {
  'glemax-monad': { from: 'glemax', to: 'monad', name: 'Glemax runs on Monad', short: 'evaluates', text: 'Glemax links the Monad compiler, embedding, live-evaluation and runtime archives. Commands, configuration, timers and M-x all meet in one persistent image, so a function you redefine is the one the next key press calls.', evidence: 'libmonad-compiler.a  libmonad-embed.a  libmonad-live.a  libmonad.a', links: [['Makefile', `${glemax}Makefile`]] },
  'obsidian-glemax': { from: 'obsidian', to: 'glemax', name: 'Obsidian draws Glemax', short: 'draws', text: 'Every glyph, fringe mark and window edge goes through the engine. Faces and text properties become a render plan, and the plan becomes one GPU frame.', evidence: 'libobsidian.so', links: [['Rendering boundary', `${glemax}docs/ARCHITECTURE.md`]] },
  'obsidian-monad': { from: 'obsidian', to: 'monad', name: 'Obsidian is scripted in Monad', short: 'is scripted by', text: 'The engine embeds one Monad runtime and gives it narrow capabilities: scene, camera, materials, physics, sound. Every handle a script holds is checked by type and generation before C touches it.', evidence: 'libmonad-embed.so  libmonad-compiler.so', links: [['Embedding contract', 'https://github.com/laluxx/obsidian/blob/main/docs/EMBEDDING.org']] },
  'monad-xos': { from: 'monad', to: 'xos', name: 'Monad declares XOS', short: 'declares', text: 'Packages, services, colours, editions and the installer’s own steps are typed Monad data. The compiled program checks them and emits the manifest that the image is built from.', evidence: 'system.mon  profiles.mon  install.mon', links: [['The types of a system', `${xos}XOS/System.mon`]] },
  'glemax-xos': { from: 'glemax', to: 'xos', next: true, name: 'Glemax will be the editor of XOS', short: 'next', text: 'XOS ships Emacs today, with the Monad mode I wrote for it. Glemax takes that place when it is packaged: the system’s declaration would then be edited in an editor that runs the same language.', links: [['Glemax', 'https://github.com/laluxx/glemax']] },
  'obsidian-xos': { from: 'obsidian', to: 'xos', next: true, name: 'Obsidian will draw on XOS', short: 'next', text: 'The desktop is Hyprland and Quickshell today. With Obsidian packaged, Glemax and the engine’s own editor run on the system they were written beside.', links: [['Obsidian', 'https://github.com/laluxx/obsidian']] },
};

export const journeys = [
  { id: 'key', name: 'Press a key in Glemax', steps: [
    { at: ['obsidian'], text: 'Obsidian’s window receives the key.' },
    { at: ['glemax', 'obsidian-glemax'], text: 'Glemax looks the key up in the active keymaps.' },
    { at: ['monad', 'glemax-monad'], text: 'The binding is a Monad closure in the live image. It runs.' },
    { at: ['glemax', 'glemax-monad'], text: 'The closure calls a C primitive, which edits the rope and records undo.' },
    { at: ['obsidian', 'obsidian-glemax'], text: 'The changed lines become a new render plan, and Obsidian presents the frame.' },
  ] },
  { id: 'reload', name: 'Change a script while Obsidian runs', steps: [
    { at: ['obsidian'], text: 'A worker thread reads the saved file into a snapshot.' },
    { at: ['obsidian'], text: 'The owner thread checks that the file has not changed again since.' },
    { at: ['monad', 'obsidian-monad'], text: 'Monad compiles the snapshot and publishes the new native code.' },
    { at: ['obsidian', 'obsidian-monad'], text: 'Only after that succeeds are the script’s callbacks registered with the engine.' },
  ] },
  { id: 'machine', name: 'Build the machine', steps: [
    { at: ['monad'], text: 'I change a line of system.mon. The compiler checks that it is still a system.' },
    { at: ['monad', 'monad-xos', 'xos'], text: 'The compiled program runs and emits the manifest of every edition.' },
    { at: ['xos'], text: 'A pinned NixOS base turns the manifest into a small stick.' },
    { at: ['xos'], text: 'The stick installs a first system. After the reboot it downloads the whole desktop, and restarts into it.' },
  ] },
];
