// The sound section: turns touches and keys into calls to the synthesiser, and
// hands what comes back to the loudspeakers and to the light.
import { surfaces, strikers } from '../data/sound.js';

const PENTATONIC = [0, 2, 4, 7, 9];
const number = (value) => value.toLocaleString('en', { maximumSignificantDigits: 2 });

export const mount = (root) => {
  const slices = [...root.querySelectorAll('.slice')], canvas = root.querySelector('canvas');
  const force = root.querySelector('#force'), size = root.querySelector('#size'), report = root.querySelector('.report'), walk = root.querySelector('.walk');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const striker = () => strikers.find(({ id }) => id === root.querySelector('[name=striker]:checked').value);
  let worker, context, out, light, serial = 0;
  const waiting = new Map();

  /// Light

  const lit = async () => {
    if (light !== undefined || calm.matches) return;
    light = null;
    try {
      const { Bursts } = await import('./bursts.js');
      light = new Bursts(canvas, slices, surfaces, matchMedia('(pointer: coarse)').matches);
      canvas.dataset.ready = 'true';
    } catch (error) { console.info('Sound without light:', error.message); }
  };
  // The renderer and the synthesiser load when the section comes near.
  const wake = () => {
    lit();
    if (worker) return;
    worker = new Worker(new URL('./synth.worker.js', import.meta.url), { type: 'module' });
    worker.addEventListener('message', ({ data }) => { waiting.get(data.id)?.(data); waiting.delete(data.id); });
  };
  new IntersectionObserver(([{ isIntersecting }], watcher) => { if (isIntersecting) { wake(); watcher.disconnect(); } }, { rootMargin: '60% 0px' }).observe(root);
  const ask = (call, ...args) => new Promise((done) => { serial += 1; waiting.set(serial, done); worker.postMessage({ id: serial, call, args }); });

  /// Blows

  const speakers = () => {
    if (!context) {
      context = new AudioContext({ latencyHint: 'interactive' });
      out = context.createGain();
      out.gain.value = 1.25;
      out.connect(context.createDynamicsCompressor()).connect(context.destination);
    }
    if (context.state === 'suspended') context.resume();
  };
  const timers = [];
  const strike = async (index, x = .5, y = .42, effort = Number(force.value)) => {
    wake();
    speakers();
    const tool = striker(), seed = 1 + Math.floor(Math.random() * 1e9);
    let call;
    if (tool.id === 'foot') call = effort > .93 ? ['land', index, .6, seed] : ['step', index, effort, seed];
    else if (tool.id === 'mallet') {
      const note = Math.round((1 - y) * 14), hz = 196 * 2 ** ((12 * Math.floor((14 - note) / 5) + PENTATONIC[(14 - note) % 5]) / 12);
      call = ['bar', index, hz, effort, seed];
    } else call = ['hit', index, tool.surface, Number(size.value), .4 + effort * 9, seed];
    const { samples, about } = await ask(...call);

    const buffer = context.createBuffer(1, samples.length, 48000), source = context.createBufferSource();
    buffer.copyToChannel(samples, 0);
    source.buffer = buffer;
    const place = context.createStereoPanner();
    place.pan.value = ((index + x) / slices.length - .5) * 1.3;
    source.connect(place).connect(out);
    source.start();
    source.addEventListener('ended', () => place.disconnect());

    light?.add({ surface: index, x, y, energy: .25 + .75 * effort, modes: about.modes, samples });
    const slice = slices[index];
    slice.classList.add('struck');
    clearTimeout(timers[index]);
    timers[index] = setTimeout(() => { slice.classList.remove('struck'); light?.settle(); }, 900);
    light?.settle();

    const heard = about.modes.filter(([, , level]) => level > 5e-4), lowest = heard[0]?.[0] ?? 0;
    const ring = 6.9 * Math.max(...about.modes.map(([, decay]) => decay));
    const stiff = about.young >= 1e9 ? `${number(about.young / 1e9)} GPa` : `${number(about.young / 1e6)} MPa`;
    report.textContent = `${surfaces[index].name}: ${number(about.density)} kg/m³ and ${stiff} stiff${about.mass ? `, met by ${about.mass >= 1 ? `${number(about.mass)} kg` : `${number(about.mass * 1000)} g`}` : ''}. ${heard.length} resonances from ${number(lowest)} Hz, silent after ${ring >= 1 ? `${number(ring)} s` : `${number(ring * 1000)} ms`}.`;
    root.dataset.blows = Number(root.dataset.blows ?? 0) + 1;
  };

  /// Pointer: a press strikes, and dragging sideways strikes each slice it enters

  let held = null;
  const place = (event) => {
    const index = slices.findIndex((slice) => { const r = slice.getBoundingClientRect(); return event.clientX >= r.left && event.clientX < r.right; });
    if (index < 0) return null;
    const r = slices[index].getBoundingClientRect();
    return [index, (event.clientX - r.left) / r.width, Math.min(.98, Math.max(.02, 1 - (event.clientY - r.top) / r.height))];
  };
  const box = root.querySelector('.slices');
  box.addEventListener('pointerdown', (event) => {
    const at = event.button === 0 && place(event);
    if (!at) return;
    if (event.pointerType === 'touch') box.releasePointerCapture?.(event.pointerId);
    held = at[0];
    strike(...at);
  });
  box.addEventListener('pointermove', (event) => {
    const at = place(event);
    if (light && light.hover !== at?.[0]) { light.hover = at?.[0]; light.wake(); }
    if (held === null || !at || at[0] === held) return;
    held = at[0];
    strike(...at);
  });
  box.addEventListener('pointerleave', () => { held = null; if (light) { light.hover = undefined; light.wake(); } });
  for (const type of ['pointerup', 'pointercancel']) addEventListener(type, () => { held = null; });
  // Keyboard and assistive technology arrive as clicks without a pointer.
  slices.forEach((slice, index) => slice.addEventListener('click', (event) => { if (event.detail === 0) strike(index); }));

  /// Desk

  const sync = () => {
    const ball = striker().surface !== undefined;
    root.querySelector('[data-for=ball]').hidden = !ball;
    root.querySelector('#across').textContent = `${Math.round(size.value * 100)} cm`;
  };
  root.querySelector('.desk').addEventListener('input', sync);
  sync();

  let steps, foot = 0;
  const stop = () => { clearTimeout(steps); steps = undefined; walk.setAttribute('aria-pressed', 'false'); walk.textContent = 'Walk across'; };
  const stride = () => {
    strike(foot % surfaces.length, foot % 2 ? .62 : .38, .16 + Math.random() * .1);
    foot += 1;
    // Faster feet for more force, as in the engine's own walk and run.
    steps = setTimeout(stride, 620 - 330 * force.value);
  };
  walk.addEventListener('click', () => {
    if (steps) return stop();
    walk.setAttribute('aria-pressed', 'true');
    walk.textContent = 'Stop walking';
    stride();
  });
  new IntersectionObserver(([{ isIntersecting }]) => { if (!isIntersecting && steps) stop(); }).observe(root);
  document.addEventListener('visibilitychange', () => { if (document.hidden && steps) stop(); });

  // Anything on the page may strike: the palette and the number keys do.
  addEventListener('strike', ({ detail }) => strike(detail));
};
