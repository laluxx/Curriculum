// Draws an expression as a tree and lets its types appear step by step (scripts/hm.js).
import { infer, read } from './hm.js';

const make = (tag, attributes, text) => {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  if (text !== undefined) node.textContent = text;
  return node;
};
const LETTER = [10.9, 9.4], GAP = 30, ROW = 78; // widths of the two monospaced sizes, in the drawing's units

export const mount = (root) => {
  const field = root.querySelector('.live > input'), slide = root.querySelector('[type=range]'), svg = root.querySelector('svg'), answer = root.querySelector('.answer');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let run, parts = [], timer, shown = [];

  const draw = () => {
    const { nodes, steps } = run;
    const wide = nodes.map((node, i) => Math.max(node.show.length * LETTER[0], ...steps.map(({ types }) => types[i].length * LETTER[1])) + GAP);
    // Every subtree takes the room of its widest line; parents stand over their children.
    const place = (node, left, depth) => {
      node.depth = depth;
      let x = left;
      for (const part of node.parts ?? []) x = place(part, x, depth + 1);
      const room = Math.max(x - left, wide[node.id]);
      const slack = (room - (x - left)) / 2;
      if (node.parts && slack > 0) (function move(at) { for (const part of at.parts ?? []) { part.x += slack; move(part); } })(node);
      node.x = node.parts ? (node.parts[0].x + node.parts.at(-1).x) / 2 : left + room / 2;
      node.x = Math.min(Math.max(node.x, left + wide[node.id] / 2), left + room - wide[node.id] / 2);
      return left + room;
    };
    const width = place(nodes[0], 0, 0), height = (Math.max(...nodes.map(({ depth }) => depth)) + 1) * ROW;
    svg.setAttribute('viewBox', `0 -8 ${width} ${height}`);
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svg.style.minWidth = `${Math.min(width * .72, 900)}px`;
    parts = nodes.map((node) => {
      const from = nodes[node.parent], y = node.depth * ROW;
      const branch = from && make('path', { class: 'branch', d: `M${from.x} ${y - ROW + 48}C${from.x} ${y - 14} ${node.x} ${y - 24} ${node.x} ${y - 2}` });
      const group = make('g', {}), type = make('text', { class: 'type', x: node.x, y: y + 38 });
      group.append(make('text', { class: 'show', x: node.x, y: y + 17 }, node.show), type);
      return { branch, group, type };
    });
    svg.replaceChildren(...parts.flatMap(({ branch }) => branch ?? []), ...parts.map(({ group }) => group));
    shown = nodes.map(() => '');
    slide.max = steps.length - 1;
  };
  const step = (index) => {
    const { steps, nodes, type, error } = run, { text, at, types } = steps[index], last = index === steps.length - 1;
    slide.value = index;
    parts.forEach(({ branch, group, type: label }, i) => {
      const lit = at.includes(i);
      group.classList.toggle('known', !!types[i]);
      group.classList.toggle('lit', lit || (last && !error));
      branch?.classList.toggle('lit', lit && at.includes(nodes[i].parent));
      if (types[i] !== shown[i]) { label.textContent = types[i]; label.classList.remove('new'); void label.getBBox(); label.classList.add('new'); }
    });
    shown = types;
    root.classList.toggle('wrong', last && !!error);
    answer.textContent = text;
    if (last && type) { const code = document.createElement('code'); code.textContent = type; answer.prepend(code, ' · '); }
    root.dataset.type = last ? type ?? 'error' : '';
  };
  const stop = () => { clearTimeout(timer); timer = null; };
  const play = () => {
    stop();
    if (calm.matches) return step(run.steps.length - 1);
    const next = (index) => { step(index); if (index + 1 < run.steps.length) timer = setTimeout(next, Math.max(620, 1500 - run.steps.length * 60), index + 1); };
    next(0);
  };
  const take = (moving) => {
    stop();
    try { run = infer(read(field.value)); } catch (error) {
      root.classList.add('wrong');
      answer.textContent = error.message;
      root.dataset.type = '';
      return;
    }
    draw();
    if (moving) play(); else step(run.steps.length - 1);
  };
  field.addEventListener('input', () => take(false));
  slide.addEventListener('input', () => { stop(); step(Number(slide.value)); });
  root.querySelector('[data-play]').addEventListener('click', () => take(true));
  for (const button of root.querySelectorAll('[data-try]')) button.addEventListener('click', () => { field.value = button.dataset.try; take(true); });
  take(false);
  root.classList.add('ready');
  if (!calm.matches) new IntersectionObserver(([entry], watcher) => { if (entry.isIntersecting) { watcher.disconnect(); if (document.activeElement !== field) take(true); } }, { threshold: .6 }).observe(svg);
};
