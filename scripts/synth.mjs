// Rebuilds the synthesiser from the engine's sources at a pinned commit. Needs clang with wasm32.
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { commit } from '../src/data/sound.js';

const files = ['web/synth/synth.c', 'web/synth/libc/math.h', 'web/synth/libc/string.h', 'src/audio/foley.c', 'src/audio/foley.h',
  'src/audio/acoustics.c', 'src/audio/acoustics.h', 'src/audio/audio.h', 'src/core/surface.h'];
const work = await mkdtemp(join(tmpdir(), 'synth-'));
try {
  await Promise.all(files.map(async (file) => {
    const response = await fetch(`https://raw.githubusercontent.com/laluxx/obsidian/${commit}/${file}`);
    if (!response.ok) throw new Error(`${file}: ${response.status}`);
    await mkdir(dirname(join(work, file)), { recursive: true });
    await writeFile(join(work, file), await response.text());
  }));
  const out = new URL('../src/wasm/synth.wasm', import.meta.url).pathname;
  execFileSync('clang', ['--target=wasm32', '-std=c23', '-O3', '-msimd128', '-mbulk-memory', '-fno-math-errno', '-nostdlib',
    '-Iweb/synth/libc', '-Isrc/core', '-Isrc/audio', '-Wl,--no-entry', '-Wl,--strip-all', '-o', out, ...files.filter((file) => file.endsWith('.c'))],
  { cwd: work, stdio: 'inherit' });
  console.log('wrote src/wasm/synth.wasm from', commit.slice(0, 7));
} finally { await rm(work, { recursive: true, force: true }); }
