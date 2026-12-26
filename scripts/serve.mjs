// Petit serveur local : `node scripts/serve.mjs [port]` puis http://localhost:8080
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './lib.mjs';

const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', webp: 'image/webp', mp3: 'audio/mpeg', woff2: 'font/woff2', webmanifest: 'application/manifest+json', txt: 'text/plain' };
export const serve = port => new Promise(ok => {
  const server = http.createServer((req, res) => {
    let file = path.join(ROOT, path.normalize(decodeURIComponent(req.url.split('?')[0])));
    if (file.startsWith(ROOT) && fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404).end('404'); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).slice(1)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    fs.createReadStream(file).pipe(res);
  }).listen(port, '127.0.0.1', () => ok(server));
});
if (process.argv[1]?.endsWith('serve.mjs')) { const port = +process.argv[2] || 8080; await serve(port); console.log(`http://localhost:${port}`); }
