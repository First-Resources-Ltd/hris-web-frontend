// Local UAT server: serves the UAT environment (dist-review/index-uat.html, built by `npm run build:hris`) at
// http://localhost:3100. Everything runs in the browser, offline; no API server is used. Stop with Ctrl+C.
// Only this computer can open it: the page contains the first employee data, so it never listens on the network.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const PORT = +(process.env.UAT_PORT || 3100);
const serve = async (req, res) => {
  if (!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(req.headers.host || '')) { res.writeHead(403, { 'content-type': 'text/plain' }); res.end('Open http://localhost:' + PORT); return; }
  const p = new URL(req.url, 'http://x').pathname;
  if (p !== '/' && p !== '/index.html') { res.writeHead(404, { 'content-type': 'text/plain' }); res.end('Not found'); return; }
  try {
    const html = await readFile(path.join(root, 'dist-review/index-uat.html'));
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-frame-options': 'DENY', 'cross-origin-resource-policy': 'same-origin' }); res.end(html);
  } catch { res.writeHead(500, { 'content-type': 'text/plain' }); res.end('Run `npm run build:hris` first.'); }
};
const start = (host, must) => {
  const s = http.createServer(serve);
  s.on('error', (e) => { if (!must && e.code !== 'EADDRINUSE') return; console.error(e.code === 'EADDRINUSE' ? 'Port ' + PORT + ' is already in use: close the other HRIS window first.' : e.message); process.exit(1); });
  s.listen(PORT, host, () => { if (must) console.log('HRIS UAT (local, offline, only this computer): http://localhost:' + PORT); });
};
start('127.0.0.1', true);
start('::1', false);
