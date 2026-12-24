// Copies code excerpts out of the project repositories, or checks the copies.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { samples, xos } from '../src/data/samples.js';

const check = process.argv.includes('--check');
const folder = new URL('../src/samples/', import.meta.url);
await mkdir(folder, { recursive: true });

const excerpt = (source, { from, to }) => {
  const start = source.indexOf(from);
  if (start < 0) throw new Error(`start not found: ${from}`);
  const end = source.indexOf(to, start);
  if (end < 0) throw new Error(`end not found: ${to}`);
  return source.slice(start, end + to.length) + '\n';
};

const results = await Promise.all(Object.entries(samples).map(async ([name, sample]) => {
  const url = `https://raw.githubusercontent.com/${sample.repo}/${sample.commit}/${sample.path}`;
  const response = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error(`${name}: ${response.status} for ${url}`);
  const text = excerpt(await response.text(), sample);
  const file = new URL(`${name}.mon`, folder);
  if (check) return [name, (await readFile(file, 'utf8')) === text];
  await writeFile(file, text);
  return [name, true];
}));

// The editions of XOS, as its compiled Monad program emits them.
const editions = async () => {
  const response = await fetch(`https://raw.githubusercontent.com/${xos.repo}/${xos.commit}/profiles.json`, { signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error(`profiles.json: ${response.status}`);
  const { profiles } = await response.json();
  const list = profiles.map(({ id, name, parent, ancestry, manifest }) => ({ id, name, parent, depth: ancestry.length - 1, packages: manifest.packages.map(({ nix }) => nix) }));
  const text = `${JSON.stringify(list, null, 1)}\n`;
  const file = new URL('../src/data/editions.json', import.meta.url);
  if (check) return (await readFile(file, 'utf8')) === text;
  await writeFile(file, text);
  return true;
};
results.push(['editions', await editions()]);

for (const [name, ok] of results) console.log(ok ? 'ok     ' : 'DIFFERS', name);
if (results.some(([, ok]) => !ok)) process.exit(1);
