// Typing goes through the real rope.h (src/wasm/rope); what is drawn is its tree.
import url from '../wasm/rope.wasm?url';

const root = document.querySelector('#rope');
const field = root.querySelector('input');
const canvas = root.querySelector('canvas');
const facts = root.querySelector('.facts');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const FIRST = 'A rope keeps a long text in small pieces.';
const EXTRA = [[41, ' Every edit adds its own.']];
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const accent = getComputedStyle(root).getPropertyValue('--accent').trim();

let rope, chars = [], nodes = [], seen = new Map(), busy = false, demo;
const module = fetch(url).then((response) => response.arrayBuffer()).then((bytes) => WebAssembly.compile(bytes));

/// Editing

const insert = (at, text) => {
  const bytes = encoder.encode(text);
  new Uint8Array(rope.memory.buffer, rope.text(), bytes.length).set(bytes);
  rope.insert(at, bytes.length);
};
// The shortest edit that turns what the rope holds into what the field shows.
const edit = (value) => {
  const next = Array.from(value);
  let head = 0, tail = 0;
  while (head < chars.length && head < next.length && chars[head] === next[head]) head += 1;
  while (tail < chars.length - head && tail < next.length - head && chars.at(-1 - tail) === next.at(-1 - tail)) tail += 1;
  if (chars.length - head - tail) rope.erase(head, chars.length - head - tail);
  if (next.length - head - tail) insert(head, next.slice(head, next.length - tail).join(''));
  chars = next;
  read();
};
const start = async () => {
  rope = (await WebAssembly.instantiate(await module)).exports;
  chars = [];
  seen = new Map();
  for (const word of FIRST.match(/\S+\s*/g)) { insert(chars.length, word); chars.push(...word); }
  field.value = decoder.decode(new Uint8Array(rope.memory.buffer, rope.text(), rope.read()));
  read();
};

/// The tree

const read = () => {
  const count = rope.tree();
  const raw = new Uint32Array(rope.memory.buffer, rope.nodes(), count * 6);
  nodes = Array.from({ length: count }, (_, i) => {
    const [id, parent, red, leaf, from, length] = raw.subarray(i * 6, i * 6 + 6);
    return { id, parent, red, leaf, from, length, depth: 0 };
  });
  nodes.forEach((node, i) => { if (i) node.depth = nodes[node.parent].depth + 1; });
  const now = new Map();
  for (const node of nodes) {
    const was = seen.get(node.id) ?? (now.size ? now.get(nodes[node.parent].id) : null);
    now.set(node.id, was ? { x: was.x, y: was.y, red: was.red } : null);
  }
  seen = now;
  wake();
};
const caret = () => Array.from(field.value.slice(0, field.selectionStart ?? 0)).length;
// The way down that the library takes to a character: compare, go left or right.
const route = (at) => {
  const way = new Set([0]);
  const wanted = Math.min(at, chars.length - 1);
  nodes.forEach((node, i) => { if (i && way.has(node.parent) && wanted >= node.from && wanted < node.from + node.length) way.add(i); });
  return way;
};

/// Drawing

const context = canvas.getContext('2d');
const ruler = document.createElement('canvas').getContext('2d');
const draw = () => {
  busy = false;
  if (!nodes.length && !chars.length) { context.clearRect(0, 0, canvas.width, canvas.height); }
  const ratio = Math.min(devicePixelRatio, 2);
  const { clientWidth: width, clientHeight: height } = canvas;
  if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) { canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio); }
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, width, height);
  const style = getComputedStyle(field);
  ruler.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const places = [0];
  for (const char of chars) places.push(places.at(-1) + ruler.measureText(char).width);
  const shift = parseFloat(style.paddingLeft) - field.scrollLeft;
  const deepest = Math.max(1, ...nodes.map(({ depth }) => depth));
  const step = Math.min(64, (height - 60) / deepest);
  const way = route(caret());
  let moving = false;
  const at = nodes.map((node) => {
    const left = places[node.from] + shift, right = places[node.from + node.length] + shift;
    const x = (left + right) / 2, y = node.leaf ? height - 22 : 18 + node.depth * step;
    const was = seen.get(node.id);
    const spot = was && !calm.matches ? { x: was.x + (x - was.x) * .18, y: was.y + (y - was.y) * .18, red: was.red + (node.red - was.red) * .12 } : { x, y, red: node.red };
    if (Math.abs(spot.x - x) + Math.abs(spot.y - y) > .3 || Math.abs(spot.red - node.red) > .02) moving = true;
    else Object.assign(spot, { x, y, red: node.red });
    seen.set(node.id, spot);
    return { ...spot, left, right };
  });
  // Quiet branches first, so the lit way lies on top.
  for (const lit of [false, true]) nodes.forEach((node, i) => {
    if (!i || way.has(i) !== lit) return;
    const from = at[node.parent], to = at[i], middle = (from.y + to.y) / 2;
    context.beginPath();
    context.moveTo(from.x, from.y);
    context.bezierCurveTo(from.x, middle, to.x, middle, to.x, to.y);
    context.lineWidth = lit ? 2.4 : 1.2;
    context.strokeStyle = lit ? accent : '#5b5d5a';
    context.stroke();
  });
  nodes.forEach((node, i) => {
    const { x, y, red, left, right } = at[i], lit = way.has(i);
    context.globalAlpha = 1;
    if (node.leaf) {
      context.beginPath();
      context.moveTo(left + 1.5, height - 5); context.lineTo(left + 1.5, height - 12); context.lineTo(right - 1.5, height - 12); context.lineTo(right - 1.5, height - 5);
      context.lineWidth = lit ? 2.4 : 1.2;
      context.strokeStyle = lit ? accent : '#8b8d88';
      context.stroke();
      context.beginPath(); context.moveTo(x, y); context.lineTo(x, height - 12); context.stroke();
      return;
    }
    context.beginPath();
    context.arc(x, y, lit ? 7.5 : 6, 0, 7);
    context.fillStyle = '#000';
    context.fill();
    if (red > .01) { context.globalAlpha = red; context.fillStyle = '#ff5a48'; context.fill(); context.globalAlpha = 1; }
    context.lineWidth = 1.8;
    context.strokeStyle = red > .5 ? '#ff5a48' : lit ? accent : '#d7d8d2';
    context.stroke();
  });
  const pieces = nodes.filter(({ leaf }) => leaf).length;
  const said = chars.length ? `${chars.length} characters in ${pieces} ${pieces === 1 ? 'piece' : 'pieces'}. The caret is ${way.size - 1} ${way.size === 2 ? 'step' : 'steps'} from the root.` : 'Empty. Type something.';
  if (facts.textContent !== said) facts.textContent = said;
  if (moving) wake();
};
const wake = () => { if (!busy) { busy = true; requestAnimationFrame(draw); } };

/// Hands

const stop = () => { clearTimeout(demo); demo = null; };
const type = () => {
  stop();
  const queue = EXTRA.flatMap(([at, text]) => Array.from(text).map((char, i) => [at + i, char]));
  const next = () => {
    const [at, char] = queue.shift() ?? [];
    if (char === undefined || chars.length > 90) return stop();
    const value = [...chars.slice(0, at), char, ...chars.slice(at)].join('');
    field.value = value;
    const place = [...chars.slice(0, at), char].join('').length;
    field.setSelectionRange(place, place);
    edit(value);
    demo = setTimeout(next, calm.matches ? 0 : 110);
  };
  next();
};
field.addEventListener('input', () => { stop(); edit(field.value); });
for (const name of ['select', 'keyup', 'click', 'scroll', 'focus']) field.addEventListener(name, wake);
root.querySelector('[data-type]').addEventListener('click', type);
root.querySelector('[data-again]').addEventListener('click', () => { stop(); start(); });
new ResizeObserver(wake).observe(canvas);
document.fonts.ready.then(wake);
start().then(() => {
  root.classList.add('ready');
  // It types once by itself when first seen.
  if (!calm.matches) new IntersectionObserver(([entry], watcher) => { if (entry.isIntersecting) { watcher.disconnect(); if (document.activeElement !== field) type(); } }, { threshold: .8 }).observe(canvas);
}).catch((error) => console.info('The rope stays a picture in words:', error.message));
