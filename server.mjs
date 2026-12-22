// Mały lokalny serwer do testowania (bez dodatkowych pakietów).
// Po co serwer? Przeglądarki blokują wczytywanie plików JSON przez fetch() z file://,
// więc stronę trzeba otwierać przez http://localhost.
// Uruchomienie: node server.mjs   (albo dwuklik na start.bat)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 8890;

// Rozszerzenie pliku → typ treści wysyłany do przeglądarki.
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

http.createServer((req, res) => {
  // Usuń parametry po „?” i odkoduj %20 itp.
  let urlPath = decodeURIComponent(req.url.split('?')[0]);
  if (urlPath.endsWith('/')) urlPath += 'index.html';
  // Tylko pliki z folderu projektu (blokuje wyjście poza niego przez „../”).
  const file = path.join(ROOT, path.normalize(urlPath));
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end('403'); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('404 – nie znaleziono'); }
    res.writeHead(200, {
      'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-cache', // zawsze świeże pliki podczas pracy
    });
    res.end(data);
  });
}).listen(PORT, () => {
  console.log(`MaturaPro działa: http://localhost:${PORT}`);
  console.log('Zatrzymanie serwera: Ctrl + C');
});
