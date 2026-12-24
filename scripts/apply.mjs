// Makes the CV to send with an application: one column, standard headings and plain
// text order, which is what applicant tracking systems read. Personal facts come from
// private/me.json, which git ignores. Empty fields and sections are left out.
//
//   experience: [{ "role", "company", "place", "from", "to", "points": [] }]
//   education:  [{ "degree", "school", "place", "from", "to" }]
//   spoken:     [["Italian", "native"]]
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { profile } from '../src/data/profile.js';
import { applying } from '../src/data/cv.js';

const root = new URL('../', import.meta.url);
const me = JSON.parse(await readFile(new URL('private/me.json', root), 'utf8'));
// Fixed weights: a variable font would be embedded as drawings (Type 3), which some parsers cannot read.
const faces = (await Promise.all([400, 700].map(async (weight) => `@font-face { font-family: Hanken; font-weight: ${weight}; src: url(data:font/woff2;base64,${(await readFile(new URL(`src/fonts/hanken-${weight}.woff2`, root))).toString('base64')}); }`))).join('\n');
const safe = (text) => String(text).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const bare = (url) => url.replace(/^https:\/\//, '').replace(/\/$/, '');
const link = (url) => `<a href="${safe(url)}">${safe(bare(url))}</a>`;
const section = (name, body) => (body ? `<section><h2>${name}</h2>${body}</section>` : '');
const points = (list = []) => (list.length ? `<ul>${list.map((text) => `<li>${safe(text)}</li>`).join('')}</ul>` : '');
const dates = ({ from, to }) => [from, to].filter(Boolean).join(' – ');
const entry = (title, where, when, body) => `<article><h3>${safe(title)}</h3><p class="where">${[where, when].filter(Boolean).join(' | ')}</p>${body}</article>`;

const { email, phone, city } = me.contact;
const contact = [city && safe(city), phone && safe(phone), email && `<a href="mailto:${safe(email)}">${safe(email)}</a>`, link(profile.github), link(profile.site)].filter(Boolean);
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>${safe(profile.name)} - ${safe(me.title)}</title>
<meta name="author" content="${safe(profile.name)}"><style>
${faces}
@page { size: A4; margin: 14mm 17mm 13mm; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font: 400 9.8pt/1.42 Hanken, Arial, sans-serif; color: #141414; font-variant-ligatures: none; }
a { color: inherit; text-decoration: none; }
h1 { font-size: 25pt; font-weight: 700; letter-spacing: -.02em; line-height: 1.1; }
.title { margin-top: .6mm; font-size: 12.5pt; color: #444; }
.contact { margin-top: 2mm; }
section { margin-top: 4.6mm; }
h2 { padding-bottom: .8mm; margin-bottom: 1.8mm; border-bottom: .25mm solid #141414; font-size: 11.5pt; font-weight: 700; break-after: avoid; }
article { margin-top: 2.7mm; break-inside: avoid; }
article:first-of-type { margin-top: 0; }
h3 { font-size: 10.6pt; font-weight: 700; }
.where { color: #4a4a4a; }
ul { margin: .7mm 0 0 4.2mm; }
li { padding-left: .8mm; margin-top: .5mm; }
.skills p + p { margin-top: .8mm; }
</style><body>
<h1>${safe(profile.name)}</h1><p class="title">${safe(me.title)}</p><p class="contact">${contact.join(' | ')}</p>
${section('Summary', `<p>${safe(me.summary ?? applying.summary)}</p>`)}
${section('Work Experience', (me.experience ?? []).map((job) => entry(job.role, [job.company, job.place].filter(Boolean).map(safe).join(', '), dates(job), points(job.points))).join(''))}
${section('Projects', applying.projects.map(({ title, url, when, points: list }) => entry(title, link(url), when, points(list))).join(''))}
${section('Education', (me.education ?? []).map((school) => entry(school.degree, [school.school, school.place].filter(Boolean).map(safe).join(', '), dates(school), points(school.points))).join(''))}
<div class="skills">${section('Skills', applying.skills.map(([name, text]) => `<p><b>${safe(name)}:</b> ${safe(text)}</p>`).join(''))}</div>
${section('Open Source', points(applying.open))}
${section('Spoken Languages', me.spoken?.length ? `<p>${me.spoken.map(([name, level]) => `${safe(name)} (${safe(level)})`).join(', ')}</p>` : '')}
</body></html>`;

const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const page = await browser.newPage();
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
const path = new URL('private/Lorenzo-Addamo-CV.pdf', root).pathname;
await page.pdf({ path, preferCSSPageSize: true, tagged: true });
await browser.close();
await writeFile(new URL('private/Lorenzo-Addamo-CV.html', root), html);
console.log('wrote', path);
