import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://laluxx.github.io',
  base: '/Curriculum',
  trailingSlash: 'ignore',
  devToolbar: { enabled: false },
  build: { assets: 'assets' },
  vite: { build: { chunkSizeWarningLimit: 700 } },
});
