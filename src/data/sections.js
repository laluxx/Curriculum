// The page in order. `key` follows g on the keyboard. An `aside` is not in the header;
// `under` names the link that lights up instead.
export const sections = [
  { name: 'In short', id: 'brief', key: 'b', words: 'summary recruiter overview skills facts', aside: true },
  { name: 'Monad', id: 'monad', key: 'm', words: 'language compiler functional llvm types' },
  { name: 'Obsidian', id: 'obsidian', key: 'o', words: 'engine vulkan graphics museum renderer' },
  { name: 'Soft world', id: 'soft', key: 'f', words: 'sdf distance field sculpt melt raymarching demo', aside: true, under: 'obsidian' },
  { name: 'Water', id: 'water', key: 'p', words: 'pool waves ripples rain fluid simulation demo', aside: true, under: 'obsidian' },
  { name: 'Sound', id: 'sound', key: 's', words: 'audio procedural synthesis material footsteps' },
  { name: 'Glemax', id: 'glemax', key: 'e', words: 'editor emacs rope' },
  { name: 'rope.h', id: 'rope', key: 'r', words: 'rope text utf-8 c library single header red-black tree' },
  { name: 'XOS', id: 'xos', key: 'x', words: 'operating system declarative linux nixos distribution monad packages' },
  { name: 'One system', id: 'architecture', key: 'a', words: 'diagram process how it fits together architecture', aside: true, under: 'xos' },
  { name: 'Languages', id: 'languages', key: 'l', words: 'skills tools libraries' },
  { name: 'Selected projects', id: 'work', key: 'w', words: 'projects open source contributions emacs packages', aside: true },
  { name: 'Curriculum', id: 'curriculum', key: 'c', words: 'cv resume pdf download contact' },
];
