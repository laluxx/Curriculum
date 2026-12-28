import { readFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { exhibits, notations } from '../src/data/monad.js';
import { languages } from '../src/data/languages.js';
import { documents, museum } from '../src/data/profile.js';
import editions from '../src/data/editions.json' with { type: 'json' };
import { surfaces } from '../src/data/sound.js';
import { walk } from '../src/data/engine.js';
import { edges } from '../src/data/architecture.js';
import { infer, read } from '../src/scripts/hm.js';

const pages = ['', 'cv/', 'cv/one-page/', '404.html'];

for (const path of pages) {
  test(`/${path} loads cleanly, fits the screen and is accessible`, async ({ page }) => {
    const problems = [];
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
    page.on('response', (response) => response.status() >= 400 && problems.push(`${response.status()} ${response.url()}`));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(path);
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += innerHeight) { scrollTo(0, y); await new Promise(requestAnimationFrame); }
      for (const image of document.images) image.loading = 'eager'; // also those a strip keeps to its side
      await Promise.all([...document.images].filter((image) => image.checkVisibility()).map((image) => image.decode()));
      scrollTo(0, 0);
    });
    expect(problems).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice']).analyze();
    expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target).join(' ')}`)).toEqual([]);
  });
}

test('the 3D stage draws in its rooms and rests behind the floors', async ({ page }) => {
  test.slow();
  await page.goto('?stage=always');
  await page.locator('#stage[data-ready]').waitFor({ state: 'attached', timeout: 30_000 });
  const frames = () => page.evaluate(async () => {
    const context = document.querySelector('#stage').getContext('webgl2');
    let calls = 0;
    const draw = context.drawElements;
    context.drawElements = function (...args) { calls += 1; return draw.apply(this, args); };
    const arrays = context.drawArrays;
    context.drawArrays = function (...args) { calls += 1; return arrays.apply(this, args); };
    for (let i = 0; i < 4; i += 1) { scrollBy(0, i % 2 ? -2 : 2); await new Promise((done) => setTimeout(done, 300)); }
    delete context.drawElements; delete context.drawArrays;
    return calls;
  });
  expect(await frames()).toBeGreaterThan(0);
  await page.locator('#languages .used').evaluate((element) => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.waitForTimeout(500);
  expect(await frames()).toBe(0);
});

test('still sculptures replace the stage where there is no GPU', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await page.goto('');
  await expect(page.locator('html.flat')).toBeAttached();
  await expect(page.locator('#stage')).toHaveCount(0);
  await expect(page.locator('.room > .still').first()).toBeVisible();
});

test('the page is complete without JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(baseURL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lorenzo Addamo');
  for (const { title } of exhibits) await expect(page.getByRole('heading', { name: title })).toBeVisible();
  await expect(page.locator('.plain li')).toHaveCount(Object.keys(edges).length);
  await expect(page.getByAltText(walk.at(-1)[2])).toBeVisible();
  await context.close();
});

test('the notation keeps its meaning in both spellings', async ({ page }) => {
  await page.goto('');
  const box = page.locator('.notation');
  const seen = () => box.locator('.grid').evaluate((grid) => {
    const rows = {};
    const spans = [...grid.children].filter((span) => getComputedStyle(span).opacity === '1');
    spans.sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
    const size = parseFloat(getComputedStyle(grid).fontSize);
    const probe = grid.querySelector('.name');
    const cell = probe.getBoundingClientRect().width / probe.textContent.length;
    const origin = grid.getBoundingClientRect();
    for (const span of spans) {
      const { left, top } = span.getBoundingClientRect();
      const row = Math.round((top - origin.top) / (size * 1.75));
      const column = Math.round((left - origin.left) / cell);
      rows[row] = (rows[row] ?? '').padEnd(column) + span.textContent;
    }
    return Object.values(rows).join('\n');
  });
  await expect.poll(seen).toBe(notations.a);
  await box.getByRole('button').click();
  await expect(box.getByRole('button')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(seen).toBe(notations.b);
});

test('every Monad exhibit opens by keyboard and shows its verified source', async ({ page }) => {
  await page.goto('');
  const tabs = page.getByRole('tablist').getByRole('tab');
  await expect(tabs).toHaveCount(exhibits.length);
  await tabs.first().focus();
  for (const { title, sample } of exhibits) {
    const panel = page.getByRole('tabpanel');
    await expect(panel).toHaveCount(1);
    await expect(panel.getByRole('heading')).toHaveText(title);
    const source = await readFile(new URL(`../src/samples/${sample}.mon`, import.meta.url), 'utf8');
    expect((await panel.locator('.code pre').innerText()).trimEnd()).toBe(source.trimEnd());
    await page.keyboard.press('ArrowDown');
  }
  await expect(tabs.first()).toBeFocused();
});

test('the museum loads only when asked', async ({ page }) => {
  await page.route(`${museum.url}**`, (route) => route.fulfill({ contentType: 'text/html', body: '<title>museum</title>' }));
  await page.goto('');
  await expect(page.locator('iframe')).toHaveCount(0);
  await page.getByRole('button', { name: 'Enter the museum' }).click();
  const frame = page.locator('.museum iframe');
  await expect(frame).toHaveAttribute('src', museum.url);
  await expect(frame).toHaveAttribute('allow', /fullscreen/);
  await expect(page.getByRole('link', { name: 'Open it in its own page' })).toHaveAttribute('href', museum.url);
});

test('the diagram answers to pointer and keyboard', async ({ page }) => {
  await page.goto('');
  const detail = page.locator('#architecture .detail');
  await expect(detail.getByRole('heading')).toHaveText('XOS, the system');
  await page.getByRole('button', { name: 'Glemax, the editor' }).click();
  await expect(detail.getByRole('heading')).toHaveText('Glemax, the editor');
  await page.getByRole('button', { name: 'Obsidian is scripted in Monad' }).focus();
  await page.keyboard.press('Enter');
  await expect(detail).toContainText('libmonad-embed.so');
  await page.getByRole('button', { name: 'Press a key in Glemax' }).click();
  await expect(detail.getByRole('listitem')).toHaveCount(5);
  await detail.getByRole('button').last().click();
  await expect(detail.locator('.now')).toContainText('render plan');
});

test('Obsidian draws Glemax, and everything leads to XOS', async ({ page }) => {
  await page.goto('');
  // The arrowhead is at the end of the path: it must be nearer to where the edge leads.
  const ends = await page.locator('#architecture .edge').evaluateAll((all) => all.map((edge) => {
    const wire = edge.querySelector('.wire'), tip = wire.getPointAtLength(wire.getTotalLength());
    const near = [...document.querySelectorAll('#architecture .node')].map((node) => { const { e, f } = node.transform.baseVal.consolidate().matrix; return [Math.hypot(e - tip.x, f - tip.y), node.dataset.part]; }).sort((a, b) => a[0] - b[0]);
    return [edge.dataset.part, near[0][1]];
  }));
  for (const [id, to] of ends) expect(to).toBe(edges[id].to);
  expect(edges['obsidian-glemax']).toMatchObject({ from: 'obsidian', to: 'glemax', short: 'draws' });
  expect(ends.filter(([, to]) => to === 'xos')).toHaveLength(3);
});

test('types are inferred as Hindley and Milner would', () => {
  const typed = (text) => infer(read(text)).type;
  expect(typed('(lambda (f g x) (f (g x)))')).toBe('(a -> b) -> (c -> a) -> c -> b');
  expect(typed('(lambda (f x) (f (f x)))')).toBe('(a -> a) -> a -> a');
  expect(typed('(with [id (lambda (x) x)] (if (id True) (id 1) 2))')).toBe('Int');
  expect(typed('(lambda (x) (with [k (lambda (y) x)] (k 1)))')).toBe('a -> a');
  expect(typed('(lambda (x) (x x))')).toBeNull();
  expect(typed('(+ 1 "two")')).toBeNull();
  expect(typed('(lambda (f) (+ (f 1) (length (f True))))')).toBeNull(); // an argument has one type only
  expect(() => read('(+ 1')).toThrow('A parenthesis is still open.');
});

test('the inference shows its result and its mistakes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('');
  await page.locator('#infer').scrollIntoViewIfNeeded();
  const box = page.locator('#infer'), answer = box.locator('.answer');
  await expect(answer).toContainText('(a -> b) -> (c -> a) -> c -> b');
  await box.getByRole('button', { name: 'a paradox' }).click();
  await expect(answer).toContainText('contain itself');
  await box.getByRole('textbox').fill('(lambda (n) (< n 3))');
  await expect(answer).toContainText('Int -> Bool');
});

test('the walk opens one room after another, and is a plain gallery without motion', async ({ page }) => {
  await page.goto('');
  const rooms = page.locator('[data-walk] figure');
  await expect(rooms).toHaveCount(walk.length);
  const go = (share) => page.locator('[data-walk]').evaluate((root, share) => scrollTo({ top: root.getBoundingClientRect().top + scrollY + (root.offsetHeight - innerHeight) * share, behavior: 'instant' }), share);
  for (const index of [0, 3, walk.length - 1]) {
    await go(index / (walk.length - 1));
    await expect.poll(() => rooms.evaluateAll((all) => all.map((room) => room.style.visibility === 'visible' && room.style.clipPath === 'none' && Number(room.querySelector('figcaption').style.opacity) > .9))).toEqual(walk.map((_, i) => i === index));
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('[data-walk].going')).toHaveCount(0);
  for (const room of [rooms.first(), rooms.last()]) { await room.scrollIntoViewIfNeeded(); await expect(room.locator('figcaption')).toBeVisible(); }
});

test('soft world and water are pictures where there is no GPU', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await page.goto('');
  for (const id of ['soft', 'water']) {
    await page.locator(`#${id}`).scrollIntoViewIfNeeded();
    await expect(page.locator(`#${id}.unlit .still-frame`)).toBeVisible();
    await expect(page.locator(`#${id} .desk`)).toBeHidden();
  }
});

test('the soft world takes what is thrown and gives it back', async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 480, height: 420 }); // small, as this may be drawn without a GPU
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('?stage=always');
  const soft = page.locator('#soft');
  await soft.locator('.desk').scrollIntoViewIfNeeded();
  await soft.locator('canvas').evaluate((canvas) => canvas.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await expect(soft.locator('canvas[data-ready]')).toBeAttached({ timeout: 60_000 });
  const first = Number(await soft.getAttribute('data-edits'));
  await soft.locator('canvas').press('Enter');
  await expect(soft).toHaveAttribute('data-edits', String(first + 1), { timeout: 60_000 });
  await soft.getByRole('button', { name: 'Take it back' }).evaluate((button) => button.click());
  await expect(soft).toHaveAttribute('data-edits', String(first));
});

test('the water is the engine’s: it keeps its volume, sorts waves by length and floats a ball', async () => {
  const { sin, cos, exp, tanh, pow } = Math;
  const { instance: { exports: pool } } = await WebAssembly.instantiate(await readFile(new URL('../src/wasm/water.wasm', import.meta.url)), { math: { sin, cos, exp, tanh, pow } });
  expect(pool.open(8, 7, 1.2, 256, 128)).toBe(1);
  pool.place(0, 1, .6, 0, .25, 300);
  pool.strike(0, 0, .15, -2);
  for (let i = 0; i < 360; i += 1) pool.step(1 / 60);
  const cells = new Float32Array(pool.memory.buffer, pool.cells(), 256 * 128 * 4);
  let mean = 0, most = 0;
  for (let i = 0; i < cells.length; i += 4) { mean += cells[i] / (cells.length / 4); most = Math.max(most, Math.abs(cells[i])); }
  expect(Math.abs(mean)).toBeLessThan(1e-5);
  expect(most).toBeGreaterThan(1e-4);
  expect(most).toBeLessThan(.5);
  const [, height, , , , , , , sunk] = new Float32Array(pool.memory.buffer, pool.balls(), 9);
  expect(Math.abs(height)).toBeLessThan(.25);
  expect(sunk).toBeCloseTo(.3, 0); // Archimedes: as much under as it is heavy
  // Deep water: four times the length, twice the speed. A bubble of 3.26 mm sings at 1 kHz.
  expect(pool.pace(1.2) / pool.pace(.3)).toBeCloseTo(2, 1);
  expect(pool.note(.00326)).toBeGreaterThan(980);
  expect(pool.note(.00326)).toBeLessThan(1030);
});

test('the curriculum is there for machines too', async ({ page, request }) => {
  const resume = await (await request.get('resume.json')).json();
  expect(resume.basics.name).toBe('Lorenzo Addamo');
  expect(resume.projects.slice(0, 4).map(({ name }) => name)).toEqual(['Monad', 'Obsidian', 'Glemax', 'XOS']);
  expect(JSON.stringify(resume)).not.toMatch(/@[a-z]+\.[a-z]/i); // contact details stay private
  await page.goto('');
  const graph = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent())['@graph'];
  expect(graph.map((item) => item['@type'])).toContain('ProfilePage');
});

test('the rope follows every edit and reports its tree', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('');
  await page.locator('#rope').scrollIntoViewIfNeeded();
  const field = page.getByRole('textbox', { name: 'Text held by the rope' });
  const facts = page.locator('#rope-facts');
  await expect(facts).toHaveText(/^41 characters in 9 pieces/);
  await field.press('Home');
  await field.pressSequentially('è→');
  await expect(facts).toHaveText(/^43 characters in 11 pieces/);
  await field.fill('');
  await expect(facts).toHaveText('Empty. Type something.');
  await field.fill('One😀');
  await expect(facts).toHaveText(/^4 characters in 1 piece\./);
  await page.locator('#rope').getByRole('button', { name: 'Start over' }).click();
  await expect(field).toHaveValue('A rope keeps a long text in small pieces.');
});

test('each XOS edition lights the packages it declares and inherits', async ({ page }) => {
  await page.goto('');
  const lit = () => page.locator('#xos .field li').evaluateAll((items) => items.filter((item) => getComputedStyle(item).getPropertyValue('--lit').trim() === '1').map((item) => item.dataset.package).sort());
  for (const { name, packages } of editions) {
    await page.locator('#xos').getByRole('radio', { name: new RegExp(`^${name}`) }).check();
    expect(await lit()).toEqual([...packages].sort());
  }
});

test('the language wall has a logo and a link for each language', async ({ page }) => {
  await page.goto('');
  const all = [...languages.main, ...languages.used];
  await expect(page.locator('.wall li')).toHaveCount(all.length);
  const asked = ['C', 'C++', 'Haskell', 'Monad', 'Scheme', 'Common Lisp', 'Emacs Lisp', 'Clojure', 'Fennel', 'Lua', 'Swift', 'Python', 'Rust', 'Zig', 'Erlang', 'Gleam', 'OCaml', 'Ruby', 'JavaScript', 'GLSL', 'Assembly', 'Bash'];
  expect(asked.filter((name) => !all.some((language) => language.name === name))).toEqual([]);
});

test('the downloads are real A4 documents of the promised length', async ({ request }) => {
  const count = async (file) => {
    const response = await request.get(file);
    expect(response.headers()['content-type']).toBe('application/pdf');
    const text = (await response.body()).toString('latin1');
    expect(text.startsWith('%PDF-')).toBe(true);
    return text.match(/\/Type\s*\/Page\b(?!s)/g).length;
  };
  expect(await count(documents[0].file)).toBe(2);
  expect(await count(documents[1].file)).toBe(1);
});

test('a jump arrives even if the page changes height on the way', async ({ page }) => {
  await page.goto('');
  await page.evaluate(() => addEventListener('scroll', () => { if (scrollY > 1500) document.querySelector('#brief').style.paddingBottom = '1200px'; }));
  await page.locator('.hero a[href="#glemax"]').click();
  await expect.poll(() => page.evaluate(() => Math.abs(document.querySelector('#glemax').getBoundingClientRect().top - 64)), { timeout: 10_000 }).toBeLessThan(9);
});

test('the menu works on small screens', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phone only');
  await page.goto('');
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('navigation').getByRole('link', { name: 'Glemax' }).click();
  await expect(page.locator('#glemax h2')).toBeInViewport();
  await expect(page.getByRole('navigation').getByRole('link', { name: 'Glemax' })).toBeHidden();
});

test('every ground sounds, by pointer, by key and from the palette', async ({ page }) => {
  test.slow();
  await page.goto('');
  const sound = page.locator('#sound'), report = sound.locator('.report');
  await sound.locator('.play').evaluate((element) => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  for (const [index, { name }] of surfaces.entries()) {
    await page.keyboard.press(String(index + 1));
    await expect(report).toContainText(`${name}: `);
  }
  await sound.getByRole('button', { name: 'Strike glass' }).click();
  await expect(report).toContainText('Glass: 2,500 kg/m³ and 70 GPa');
  await sound.getByLabel('Steel ball').check({ force: true });
  await expect(sound.locator('#size')).toBeVisible();
  await sound.getByRole('button', { name: 'Strike metal' }).focus();
  await page.keyboard.press('Enter');
  await expect(report).toContainText(/Metal: .*met by \d/);
  await sound.getByRole('button', { name: 'Walk across' }).click();
  await expect(sound.getByRole('button', { name: 'Stop walking' })).toBeVisible();
  await sound.getByRole('button', { name: 'Stop walking' }).click();
});

test('the synthesiser is the engine’s: finite, audible and as long as the matter rings', async () => {
  const math = { sin: Math.sin, cos: Math.cos, exp: Math.exp, exp2: (x) => 2 ** x, log: Math.log, pow: Math.pow };
  const { instance: { exports: synth } } = await WebAssembly.instantiate(await readFile(new URL('../src/wasm/synth.wasm', import.meta.url)), { math });
  const lasts = surfaces.map((_, index) => {
    const frames = synth.bar(index, 440, .7, 5), samples = new Float32Array(synth.memory.buffer, synth.samples(), frames);
    const peak = samples.reduce((most, v) => Math.max(most, Math.abs(v)), 0);
    expect(peak).toBeGreaterThan(.05);
    expect(peak).toBeLessThan(1);
    return frames;
  });
  const [stone, wood, grass, metal, , carpet] = lasts;
  expect(metal).toBeGreaterThan(stone);
  expect(stone).toBeGreaterThan(wood);
  expect(wood).toBeGreaterThan(Math.max(grass, carpet));
});

test('the palette finds, runs and closes; keys move through the page', async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('');
  await page.getByRole('button', { name: 'Search and commands' }).click();
  const palette = page.getByRole('dialog', { name: 'Search and commands' }), input = palette.getByRole('combobox');
  await expect(input).toBeFocused();
  await input.fill('one-page');
  await expect(palette.getByRole('option', { selected: true })).toContainText(/one-page curriculum/);
  await input.fill('zzqq');
  await expect(palette.getByText('Nothing here goes by that name.')).toBeVisible();
  await input.fill('glemax');
  const { violations } = await new AxeBuilder({ page }).include('#palette').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);
  await page.keyboard.press('Enter');
  await expect(palette).toBeHidden();
  await expect(page.locator('#glemax h2')).toBeInViewport();
  test.skip(isMobile, 'the rest needs a keyboard');
  await page.keyboard.press('Control+k');
  await expect(palette).toBeVisible();
  await page.keyboard.press('Escape');
  await page.keyboard.press('g'); await page.keyboard.press('s');
  await expect(page.locator('#sound h2')).toBeInViewport();
  await page.keyboard.press('j');
  await expect(page).toHaveURL(/#glemax$/);
  await page.keyboard.press('k');
  await expect(page).toHaveURL(/#sound$/);
  await page.keyboard.press('?');
  await expect(page.getByRole('dialog', { name: 'Keyboard' })).toBeVisible();
});
