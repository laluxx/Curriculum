// Serves the finished build under the same path as GitHub Pages.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { pathToFileURL } from 'node:url';

const dist = new URL('../dist/', import.meta.url).pathname;
const types = {
  '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.wasm': 'application/wasm', '.xml': 'application/xml', '.txt': 'text/plain',
};

export const serve = async (port = 0) => {
  const server = createServer(async (request, response) => {
    const { pathname } = new URL(request.url, 'http://local');
    let path = normalize(decodeURIComponent(pathname)).replace(/^\/Curriculum\/?/, '');
    if (path === '' || path.endsWith('/')) path += 'index.html';
    try {
      if (!pathname.startsWith('/Curriculum') || path.startsWith('..')) throw new Error('outside');
      const body = await readFile(join(dist, path));
      response.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' }).end(body);
    } catch {
      response.writeHead(404, { 'content-type': types['.html'] }).end(await readFile(join(dist, '404.html')).catch(() => ''));
    }
  });
  await new Promise((ready) => server.listen(port, 'localhost', ready));
  return server;
};

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = await serve(Number(process.argv[2]) || 4321);
  console.log(`http://localhost:${server.address().port}/Curriculum/`);
}
