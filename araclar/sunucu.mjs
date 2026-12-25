// Yerel deneme sunucusu: npm start → http://localhost:8080
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join, normalize, extname } from 'node:path';
const kok = fileURLToPath(new URL('../app/', import.meta.url)), port = +(process.env.PORT || 8080), alt = process.env.ALT_YOL || '/'; // ALT_YOL: GitHub Pages gibi alt klasörde deneme, ör. /depo/
const tip = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.wasm': 'application/wasm', '.ttf': 'font/ttf' };
createServer(async (q, r) => {
  try {
    let p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!p.startsWith(alt)) throw 0; p = '/' + p.slice(alt.length); if (p.endsWith('/')) p += 'index.html';
    const f = join(kok, p); if (!f.startsWith(kok)) throw 0;
    const b = await readFile(f); r.writeHead(200, { 'Content-Type': tip[extname(f)] || 'application/octet-stream', 'Content-Length': b.length, 'Cache-Control': 'no-cache' }).end(b);
  } catch { r.writeHead(404).end('Bulunamadı'); }
}).listen(port, '127.0.0.1', () => console.log(`Domates Ekspertiz: http://localhost:${port}`));
