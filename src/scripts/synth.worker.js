// Runs the engine's synthesiser (C, compiled to WebAssembly) away from the page.
import url from '../wasm/synth.wasm?url';

const math = { sin: Math.sin, cos: Math.cos, exp: Math.exp, exp2: (x) => 2 ** x, log: Math.log, pow: Math.pow };
const ready = fetch(url).then((response) => response.arrayBuffer()).then((bytes) => WebAssembly.instantiate(bytes, { math }))
  .then(({ instance }) => instance.exports);

addEventListener('message', async ({ data: { id, call, args } }) => {
  const synth = await ready;
  let frames = synth[call](...args);
  const all = new Float32Array(synth.memory.buffer, synth.samples(), frames);
  while (frames > 2400 && Math.abs(all[frames - 1]) < 4e-4) frames -= 1;
  const samples = all.slice(0, frames);
  const [density, young, loss, grit, mass, count, ...modes] = new Float32Array(synth.memory.buffer, synth.report(), 42);
  postMessage({ id, samples, about: { density, young, loss, grit, mass, modes: Array.from({ length: count }, (_, i) => modes.slice(i * 3, i * 3 + 3)) } }, [samples.buffer]);
});
