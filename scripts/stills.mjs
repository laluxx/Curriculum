// Renders the sculptures of a running site into public/img/still-*.png.
// Needs a GPU: node scripts/serve.mjs 4321, then node scripts/stills.mjs [name ...]
import { chromium } from '@playwright/test';

const browser = await chromium.launch({
  ...(process.env.CHROMIUM && { executablePath: process.env.CHROMIUM }),
  args: ['--use-angle=gl', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ viewport: { width: 1500, height: 1000 } });
await page.goto('http://localhost:4321/Curriculum/?stage=always');
await page.locator('#stage[data-ready]').waitFor({ state: 'attached' });
await page.addStyleTag({ content: 'html, body { background: none !important; } header, main * { visibility: hidden !important; } .floor, .floor::before { background: none !important; }' });
for (const id of process.argv.slice(2).length ? process.argv.slice(2) : ['monad', 'obsidian', 'glemax', 'xos']) {
  await page.locator(`#${id}`).evaluate((element) => scrollTo({ top: element.offsetTop, behavior: 'instant' }));
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `public/img/still-${id}.png`, omitBackground: true });
}
await browser.close();
