// Rebuilds the rope from the published header at a pinned commit. Needs clang with wasm32.
import { execFileSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const commit = '6d5cf867ad062a01d13a8725886ddbc56ec7cafe';
const here = new URL('../src/wasm/rope/', import.meta.url).pathname;
const work = await mkdtemp(join(tmpdir(), 'rope-'));
try {
  const response = await fetch(`https://raw.githubusercontent.com/laluxx/rope/${commit}/rope.h`);
  if (!response.ok) throw new Error(`rope.h: ${response.status}`);
  await writeFile(join(work, 'rope.h'), await response.text());
  execFileSync('clang', ['--target=wasm32', '-std=c23', '-Oz', '-mbulk-memory', '-nostdlib', `-I${here}libc`, `-I${work}`,
    '-Wl,--no-entry', '-Wl,--strip-all', '-o', `${here}../rope.wasm`, `${here}rope.c`], { stdio: 'inherit' });
  console.log('wrote src/wasm/rope.wasm from', commit.slice(0, 7));
} finally { await rm(work, { recursive: true, force: true }); }
