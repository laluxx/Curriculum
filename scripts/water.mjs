// Rebuilds the water from the engine's sources at a pinned commit. Needs clang with wasm32.
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { commit } from '../src/data/engine.js';

const files = ['src/physics/pool.c', 'src/physics/pool.h', 'src/audio/liquid.c', 'src/audio/liquid.h', 'src/audio/foley.h',
  'src/audio/acoustics.h', 'src/audio/audio.h', 'src/core/surface.h'];
const here = new URL('../src/wasm/water/', import.meta.url).pathname;
const work = await mkdtemp(join(tmpdir(), 'water-'));
try {
  await Promise.all(files.map(async (file) => {
    const response = await fetch(`https://raw.githubusercontent.com/laluxx/obsidian/${commit}/${file}`);
    if (!response.ok) throw new Error(`${file}: ${response.status}`);
    await mkdir(dirname(join(work, file)), { recursive: true });
    await writeFile(join(work, file), await response.text());
  }));
  execFileSync('clang', ['--target=wasm32', '-std=c23', '-O3', '-msimd128', '-mbulk-memory', '-fno-math-errno', '-nostdlib', '-z', 'stack-size=262144',
    `-I${here}libc`, '-Isrc/core', '-Isrc/audio', '-Isrc/physics', '-Wl,--no-entry', '-Wl,--strip-all', '-Wl,--gc-sections', '-o', `${here}../water.wasm`,
    `${here}water.c`, ...files.filter((file) => file.endsWith('.c'))], { cwd: work, stdio: 'inherit' });
  console.log('wrote src/wasm/water.wasm from', commit.slice(0, 7));
} finally { await rm(work, { recursive: true, force: true }); }
