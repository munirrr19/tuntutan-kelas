// Pelayan tempatan untuk mencuba aplikasi tanpa Google: node tests/devServer.js
// Data disimpan dalam memori sahaja. Admin ujian: http://localhost:8765/#k=token-admin
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { muatBackend } from './mockGas.js';

const akar = fileURLToPath(new URL('..', import.meta.url));
const PORT = Number(process.env.PORT) || 8765;
const JENIS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png',
};
const backend = muatBackend();
backend.tambahAdmin();

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api') {
    let badan = '';
    for await (const c of req) badan += c;
    const data = req.method === 'POST' ? backend.post(JSON.parse(badan)) : backend.get(Object.fromEntries(url.searchParams));
    res.writeHead(200, { 'content-type': 'application/json' });
    return res.end(JSON.stringify(data));
  }
  const laluan = normalize(join(akar, url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname)));
  // Hanya fail aplikasi; elak akses ke luar folder projek
  const jenis = JENIS[extname(laluan)];
  if (!laluan.startsWith(akar.endsWith(sep) ? akar : akar + sep) || !jenis) return res.writeHead(404).end();
  try {
    const isi = await readFile(laluan);
    res.writeHead(200, { 'content-type': jenis, 'cache-control': 'no-store' });
    res.end(isi);
  } catch {
    res.writeHead(404).end();
  }
}).listen(PORT, '127.0.0.1', () => console.log(`http://localhost:${PORT}/`));
