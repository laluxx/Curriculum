import { readFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { exhibits, notations } from '../src/data/monad.js';
import { languages } from '../src/data/languages.js';
import { documents, museum } from '../src/data/profile.js';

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
  await expect(page.locator('.plain li')).toHaveCount(3);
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

test('the menu works on small screens', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phone only');
  await page.goto('');
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('navigation').getByRole('link', { name: 'Glemax' }).click();
  await expect(page.locator('#glemax h2')).toBeInViewport();
  await expect(page.getByRole('navigation').getByRole('link', { name: 'Glemax' })).toBeHidden();
});
