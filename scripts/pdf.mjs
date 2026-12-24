// Prints the curriculum pages of the finished build to PDF files beside them.
import { chromium } from '@playwright/test';
import { documents } from '../src/data/profile.js';
import { serve } from './serve.mjs';

const dist = new URL('../dist/', import.meta.url).pathname;
const server = await serve();
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
try {
  for (const { file, page: path } of documents) {
    const page = await browser.newPage();
    await page.goto(`http://localhost:${server.address().port}/Curriculum/${path}`, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.pdf({ path: dist + file, preferCSSPageSize: true, printBackground: true, tagged: true, outline: true });
    console.log('wrote', file);
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}
