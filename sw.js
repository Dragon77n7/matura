// Service worker = część aplikacji PWA, dzięki której strona działa offline.
// Strategia „najpierw sieć”: z internetem zawsze pobiera świeże pliki (zmiany widać od razu);
// bez internetu używa kopii zapisanej w pamięci podręcznej.
// Po dodaniu nowych plików dopisz je do PRECACHE i zwiększ VERSION.

const VERSION = 'maturapro-v3';
const PRECACHE = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/style.css',
  'vendor/katex/katex.min.css',
  'vendor/katex/katex.min.js',
  'icons/icon.svg',
  'icons/icon-192.png',
  'js/app.js',
  'js/router.js',
  'js/core/answer-parser.js',
  'js/core/expr.js',
  'js/core/step-check.js',
  'js/core/checker.js',
  'js/core/analysis.js',
  'js/core/storage.js',
  'js/core/data.js',
  'js/ui/dom.js',
  'js/ui/task-view.js',
  'js/ui/charts.js',
  'js/views/home.js',
  'js/views/subject.js',
  'js/views/test.js',
  'js/views/practice.js',
  'js/views/results.js',
  'js/views/static.js',
  'js/views/lesson.js',
  'data/subjects.json',
  'data/matematyka-podstawowa/topics.json',
  'data/matematyka-podstawowa/tasks.json',
  'data/matematyka-podstawowa/tests.json',
  'data/matematyka-podstawowa/lekcje/ciagi.json',
  'data/matematyka-podstawowa/lekcje/funkcja-kwadratowa.json',
  'data/matematyka-podstawowa/lekcje/funkcja-liniowa.json',
  'data/matematyka-podstawowa/lekcje/geometria-analityczna.json',
  'data/matematyka-podstawowa/lekcje/kombinatoryka-prawdopodobienstwo.json',
  'data/matematyka-podstawowa/lekcje/planimetria.json',
  'data/matematyka-podstawowa/lekcje/potegi-pierwiastki-logarytmy.json',
  'data/matematyka-podstawowa/lekcje/procenty.json',
  'data/matematyka-podstawowa/lekcje/rownania-nierownosci.json',
  'data/matematyka-podstawowa/lekcje/statystyka.json',
  'data/matematyka-podstawowa/lekcje/stereometria.json',
  'data/matematyka-podstawowa/lekcje/trygonometria.json',
  'data/matematyka-podstawowa/lekcje/wyrazenia-algebraiczne.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  // Usuń pamięć podręczną starszych wersji.
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  event.respondWith(
    fetch(req)
      .then((res) => {
        // Zapisz kopię każdego pobranego pliku (np. czcionek KaTeX) do użytku offline.
        if (res.ok) {
          const copy = res.clone();
          caches.open(VERSION).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('index.html'))),
  );
});
