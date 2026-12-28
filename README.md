# Curriculum

The interactive curriculum of Lorenzo Addamo, systems programmer and programming language designer.

**[laluxx.github.io/Curriculum](https://laluxx.github.io/Curriculum/)**

[![site](https://github.com/laluxx/Curriculum/actions/workflows/site.yml/badge.svg)](https://github.com/laluxx/Curriculum/actions/workflows/site.yml)

![The opening of the site: Monad, Obsidian and Glemax as three sculptures](public/img/og.jpg)

It presents [Monad](https://github.com/laluxx/monadc), [Obsidian](https://github.com/laluxx/obsidian) and [Glemax](https://github.com/laluxx/glemax), puts [XOS](https://github.com/laluxx/xos), the system they lead to, in the middle, and lets you walk through Obsidian's museum, sculpt a small distance-field world, stir the engine's own water, strike its synthesised materials and watch a type being inferred. The water, the sound and the rope are the projects' C, compiled to WebAssembly. Press <kbd>Ctrl</kbd> <kbd>K</kbd> to search, <kbd>?</kbd> for the keys. The same facts are available as a [two-page](https://laluxx.github.io/Curriculum/lorenzo-addamo-curriculum.pdf) and a [one-page](https://laluxx.github.io/Curriculum/lorenzo-addamo-one-page.pdf) PDF, and as [JSON Resume](https://laluxx.github.io/Curriculum/resume.json).

## Run it

Node 22 or newer.

```sh
npm ci
npx playwright install chromium   # prints the PDFs and runs the tests
npm run dev                       # edit with live reload
npm run build                     # the site and both PDFs, into dist/
npm run preview                   # serve dist/ as GitHub Pages does
npm test                          # needs a build first
```

Set `CHROMIUM=/path/to/chrome` to use a browser you already have.

## Change it

| To change | Edit |
| --- | --- |
| Name, role, links, PDF files | `src/data/profile.js` |
| Text and code of the Monad exhibits | `src/data/monad.js` |
| Nodes and links of the diagram | `src/data/architecture.js` |
| Selected projects, by kind | `src/data/work.js` |
| The museum walk and strip | `walk` and `strip` in `src/data/engine.js`, frames in `public/img/rooms/` (1600 and 800 wide) |
| The soft world | `src/scripts/soft.js`; its shapes follow `shaders/field.glsl` of the engine |
| The water | `src/wasm/water/water.c` around the engine's `pool.c` and `liquid.c`; `npm run water` rebuilds it, `src/scripts/water.js` draws it |
| Type inference | `src/scripts/hm.js` infers, `src/scripts/infer.js` draws |
| The live rope | `src/wasm/rope/rope.c` around the published `rope.h`; `npm run rope` rebuilds it |
| Editions and packages of XOS | `src/data/editions.json`, fetched by `npm run samples` |
| Language wall | `src/data/languages.js`, logos in `public/logos/` |
| Other work and contributions | `src/data/work.js` |
| Printed curriculum | `src/data/cv.js` |
| CV for applications | `applying` in `src/data/cv.js` and your details in `private/me.json` (never committed), then `npm run apply` |
| Sound section | `src/data/sound.js` for colours and motion, `src/scripts/bursts.js` for light, `npm run synth` for the engine's synthesiser |
| Command palette and shortcuts | `src/data/sections.js`, `src/data/shortcuts.js`, `src/scripts/keys.js` |
| Sculptures | `src/scripts/stage.js`, then `node scripts/stills.mjs` and `node scripts/og.mjs` |

The Monad code is never typed in by hand. `src/data/samples.js` names a file, a commit and a range of lines; `npm run samples` copies them, and CI fails if a copy differs from its source.

Every push to `main` is built, tested on desktop and phone sizes, and deployed by [`site.yml`](.github/workflows/site.yml).

## Credits

Fonts and logos are listed in [THIRD-PARTY.md](THIRD-PARTY.md).
