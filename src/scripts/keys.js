// Command palette, shortcuts and small messages.
const $ = (id) => document.getElementById(id);
const { entries, sections } = JSON.parse($('palette-data').textContent);
const palette = $('palette'), help = $('shortcuts'), input = palette.querySelector('input'), list = $('palette-list'), said = $('said');
const mac = /mac|iphone|ipad/i.test(navigator.userAgentData?.platform ?? navigator.platform);
if (mac) for (const key of document.querySelectorAll('[data-mod]')) key.textContent = '⌘';

/// Messages

let quiet;
const say = (text) => {
  said.textContent = text;
  requestAnimationFrame(() => said.classList.add('on'));
  clearTimeout(quiet);
  quiet = setTimeout(() => said.classList.remove('on'), 1800);
};

/// Moving about

const nodes = sections.map(({ id }) => $(id));
const current = () => nodes.findLastIndex((node) => node.getBoundingClientRect().top < innerHeight * .4);
const go = (index) => {
  if (index < 0) { history.replaceState(null, '', location.pathname); return scrollTo({ top: 0 }); }
  const node = nodes[Math.min(index, nodes.length - 1)];
  history.replaceState(null, '', `#${node.id}`);
  node.scrollIntoView();
};
const acts = {
  museum: () => { $('obsidian').querySelector('.museum').scrollIntoView({ block: 'center' }); document.querySelector('.enter')?.click(); },
  notation: () => { $('monad').scrollIntoView(); document.querySelector('.notation button').click(); },
  exhibit: (id) => { const tab = $(`tab-${id}`); tab.click(); tab.scrollIntoView({ block: 'center' }); },
  strike: (index) => { $('sound').querySelector('.play').scrollIntoView({ block: 'center' }); dispatchEvent(new CustomEvent('strike', { detail: index })); },
  // The piece may still be loading when it is asked for.
  press: (which) => {
    const button = document.querySelector(which), piece = button.closest('.piece, .infer');
    piece.scrollIntoView();
    const ready = () => piece.matches('.ready, .unlit') || piece.querySelector('canvas[data-ready]');
    let tries = 60;
    const press = () => { if (ready()) button.click(); else if (tries--) setTimeout(press, 100); };
    press();
  },
  copy: async () => {
    const id = sections[current()]?.id;
    await navigator.clipboard.writeText(location.href.split('#')[0] + (id ? `#${id}` : ''));
    say('Link copied');
  },
  help: () => help.showModal(),
};

/// Finding

/* Letters in order, best when together and at the start of words. */
const score = (text, query) => {
  const low = text.toLowerCase(), whole = low.indexOf(query);
  if (whole >= 0) return { points: 100 - whole + (whole === 0 || /\W/.test(low[whole - 1]) ? 60 : 0) - low.length * .1, marks: Array.from(query, (_, i) => whole + i) };
  const marks = [];
  let at = -1, points = 0;
  for (const letter of query) {
    const next = low.indexOf(letter, at + 1);
    if (next < 0) return null;
    points += next === at + 1 ? 5 : /\W|^$/.test(low[next - 1] ?? '') ? 4 : -Math.min(3, next - at);
    marks.push(at = next);
  }
  return points > query.length ? { points, marks } : null;
};
const find = (query) => {
  if (!query) return entries.slice(0, 13).map((entry) => ({ entry, marks: [] }));
  return entries.map((entry) => {
    const name = score(entry.name, query), words = `${entry.kind} ${entry.words}`.toLowerCase();
    if (name) return { entry, points: name.points, marks: name.marks };
    return query.split(/\s+/).every((word) => words.includes(word) || entry.name.toLowerCase().includes(word)) ? { entry, points: 40, marks: [] } : null;
  }).filter(Boolean).sort((a, b) => b.points - a.points).slice(0, 12);
};
let found = [], chosen = 0;
const choose = (index) => {
  chosen = (index + found.length) % (found.length || 1);
  [...list.children].forEach((item, i) => item.setAttribute('aria-selected', i === chosen));
  if (found.length) input.setAttribute('aria-activedescendant', `found-${chosen}`); else input.removeAttribute('aria-activedescendant');
  list.children[chosen]?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
};
const show = () => {
  found = find(input.value.trim().toLowerCase());
  list.replaceChildren(...found.map(({ entry, marks }, index) => {
    const item = document.createElement('li'), name = document.createElement('b'), kind = document.createElement('span'), keys = document.createElement('div');
    item.id = `found-${index}`;
    item.role = 'option';
    [...entry.name].forEach((letter, i) => { if (marks.includes(i)) { const mark = document.createElement('mark'); mark.textContent = letter; name.append(mark); } else name.append(letter); });
    kind.textContent = entry.kind;
    for (const key of entry.keys?.split(' ') ?? []) { const cap = document.createElement('kbd'); cap.textContent = key; keys.append(cap); }
    item.append(name, kind, keys);
    return item;
  }));
  palette.querySelector('.none').hidden = found.length > 0;
  choose(0);
};
const run = ({ entry }, aside) => {
  palette.close();
  if (entry.act) return acts[entry.act](entry.value);
  const link = document.createElement('a');
  link.href = entry.url;
  if (entry.download) link.download = '';
  if (aside) { link.target = '_blank'; link.rel = 'noopener'; }
  link.click();
};
const open = () => { if (palette.open) return palette.close(); help.close(); input.value = ''; palette.showModal(); show(); input.focus(); };
input.addEventListener('input', show);
input.addEventListener('keydown', (event) => {
  const step = { ArrowDown: 1, ArrowUp: -1 }[event.key] ?? (event.ctrlKey && { n: 1, p: -1, j: 1 }[event.key]);
  if (step) { event.preventDefault(); choose(chosen + step); }
  if (event.key === 'Enter' && found[chosen] && !event.isComposing) { event.preventDefault(); run(found[chosen], event.ctrlKey || event.metaKey); }
});
list.addEventListener('pointermove', (event) => { const item = event.target.closest('li'); if (item) { const index = [...list.children].indexOf(item); if (index !== chosen) choose(index); } });
list.addEventListener('click', (event) => { const item = event.target.closest('li'); if (item) run(found[[...list.children].indexOf(item)], event.ctrlKey || event.metaKey); });
for (const dialog of [palette, help]) dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
for (const button of document.querySelectorAll('[data-palette]')) button.addEventListener('click', open);

/// Keys

let leader = 0;
addEventListener('keydown', (event) => {
  if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'k') { event.preventDefault(); return open(); }
  if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing || event.repeat && !/^[jk]$/.test(event.key) || document.querySelector('dialog[open]')) return;
  if (event.target.closest?.('input:not([type=radio], [type=range]), textarea, select, [contenteditable]')) return;
  const { key } = event;
  if (event.timeStamp - leader < 1200) {
    leader = 0;
    const index = sections.findIndex((section) => section.key === key);
    if (key === 'g' || index >= 0) { event.preventDefault(); return go(key === 'g' ? -1 : index); }
  }
  if (key === 'g') leader = event.timeStamp;
  else if (key === '/') { event.preventDefault(); open(); }
  else if (key === '?') help.showModal();
  else if (key === 'j') go(current() + 1);
  else if (key === 'k') { const at = current(); go(at >= 0 && nodes[at].getBoundingClientRect().top < -80 ? at : at - 1); }
  else if (key === 'y') acts.copy();
  else if (/^[1-8]$/.test(key)) {
    const box = $('sound').querySelector('.play').getBoundingClientRect();
    if (box.top < innerHeight * .8 && box.bottom > innerHeight * .2) dispatchEvent(new CustomEvent('strike', { detail: Number(key) - 1 }));
  }
});
