// Photographs the opening of a running site as the 1200x630 sharing image.
// Needs a GPU: node scripts/serve.mjs 4321, then node scripts/og.mjs
import { chromium } from '@playwright/test';

const browser = await chromium.launch({
  ...(process.env.CHROMIUM && { executablePath: process.env.CHROMIUM }),
  args: ['--use-angle=gl', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto('http://localhost:4321/Curriculum/?stage=always');
await page.locator('#stage[data-ready]').waitFor({ state: 'attached' });
await page.addStyleTag({ content: 'body > header, .hero a[href$=".pdf"], .hero a[href*="github.com"] { visibility: hidden !important; }' });
await page.waitForTimeout(1500);
await page.screenshot({ path: 'public/img/og.jpg', type: 'jpeg', quality: 88 });
await browser.close();
