// Lab server: WebGL can't read <video> pixels over file://, so serve the repo root locally.
// bun lab/serve.ts → http://localhost:8100/lab/
import { resolve, sep } from 'node:path';

const root = resolve(import.meta.dir, '..');

Bun.serve({
  hostname: '127.0.0.1',
  port: 8100,
  async fetch(req) {
    let path = decodeURIComponent(new URL(req.url).pathname);
    if (path.endsWith('/')) path += 'index.html';
    const file = resolve(root, '.' + path);
    if (!file.startsWith(root + sep)) return new Response('no', { status: 403 });
    const f = Bun.file(file);
    return (await f.exists()) ? new Response(f) : new Response('not found', { status: 404 });
  },
});

console.log('sigil lab → http://localhost:8100/lab/');
