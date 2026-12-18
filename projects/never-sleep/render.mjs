// node render.mjs                      -> stills of the film, PNGs at the repo root (ns_01..)
// node render.mjs 3.9,12.4            -> stills at those times
// node render.mjs frames <from> <to> <fps> <dir>
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const OUT = ROOT;
const W = 720, H = 1280;

const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.css': 'text/css',
};
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(p, (e, d) => {
    if (e) { res.writeHead(404); res.end('nope ' + p); return; }
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
    res.end(d);
  });
}).listen(0);
const port = server.address().port;

const args = ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'];
const browser = await chromium.launch({ args });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
page.on('console', m => console.log('[page]', m.type(), m.text()));
page.on('pageerror', e => console.log('[pageerror]', e.message));
page.on('requestfailed', r => console.log('[404]', r.url().replace(`http://localhost:${port}`, '')));

const t0 = Date.now();
await page.goto(`http://localhost:${port}/projects/never-sleep/index.html?render=1`, { waitUntil: 'load' });
await page.waitForFunction(() => window.ready !== undefined, null, { timeout: 60000 });
await page.evaluate(() => window.ready);
console.log('scene ready in', Date.now() - t0, 'ms');

const clip = { x: 0, y: 0, width: W, height: H };

if (process.argv[2] === 'frames') {
  const from = Number(process.argv[3] || 0);
  const to = Number(process.argv[4] || 58);
  const fps = Number(process.argv[5] || 24);
  const dir = path.resolve(HERE, process.argv[6] || '.work/frames');
  fs.mkdirSync(dir, { recursive: true });
  const n0 = Math.round(from * fps), n1 = Math.round(to * fps);
  const started = Date.now();
  for (let n = n0; n < n1; n++) {
    await page.evaluate(t => window.renderAt(t), n / fps);
    await page.screenshot({ path: path.join(dir, `f_${String(n).padStart(5, '0')}.jpg`), clip, type: 'jpeg', quality: 94 });
    if ((n - n0) % 50 === 0) {
      const per = (Date.now() - started) / (n - n0 + 1);
      console.log('frame', n, '/', n1, Math.round(per) + 'ms/f', 'eta', Math.round(per * (n1 - n) / 1000) + 's');
    }
  }
  console.log('frames done', n1 - n0, 'in', ((Date.now() - started) / 1000).toFixed(1), 's');
} else {
  const times = (process.argv[2] || '').split(',').filter(Boolean).map(Number);
  const list = times.length ? times : [1.2, 4.6, 7.0, 9.4, 13.2, 16.6, 20.6, 23.8, 26.4, 33.2, 38.6, 43.8, 49.6, 55.4];
  fs.mkdirSync(OUT, { recursive: true });
  let i = 0;
  for (const t of list) {
    i++;
    const a = Date.now();
    await page.evaluate(t => window.renderAt(t), t);
    const name = `ns_${String(i).padStart(2, '0')}.png`;
    await page.screenshot({ path: path.join(OUT, name), clip });
    console.log('still', name, 't=' + t, Date.now() - a, 'ms');
  }
}

await browser.close();
server.close();
console.log('done', Date.now() - t0, 'ms');
