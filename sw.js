// Service worker = część aplikacji PWA, dzięki której strona działa offline.
// Strategia „najpierw sieć”: z internetem zawsze pobiera świeże pliki (zmiany widać od razu);
// bez internetu używa kopii zapisanej w pamięci podręcznej.
// Po dodaniu nowych plików dopisz je do PRECACHE i zwiększ VERSION.

const VERSION = 'maturapro-v7';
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
  'js/config.js',
  'js/core/answer-parser.js',
  'js/core/expr.js',
  'js/core/step-check.js',
  'js/core/checker.js',
  'js/core/mistakes.js',
  'js/core/analysis.js',
  'js/core/plan.js',
  'js/core/progress.js',
  'js/core/review.js',
  'js/core/storage.js',
  'js/core/data.js',
  'js/ui/dom.js',
  'js/ui/icons.js',
  'js/ui/nav.js',
  'js/ui/task-view.js',
  'js/ui/charts.js',
  'js/ui/graph.js',
  'js/ui/solution.js',
  'js/ui/widgets.js',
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
  'data/matematyka-podstawowa/zadania/funkcja-kwadratowa.json',
  'data/matematyka-podstawowa/zadania/potegi-pierwiastki-logarytmy.json',
  'data/matematyka-podstawowa/zadania/procenty.json',
  'data/matematyka-podstawowa/zadania/wyrazenia-algebraiczne.json',
  'data/matematyka-podstawowa/zadania/rownania-nierownosci.json',
  'data/matematyka-podstawowa/zadania/funkcja-liniowa.json',
  'data/matematyka-podstawowa/zadania/ciagi.json',
  'data/matematyka-podstawowa/zadania/trygonometria.json',
  'data/matematyka-podstawowa/zadania/geometria-analityczna.json',
  'data/matematyka-podstawowa/zadania/planimetria.json',
  'data/matematyka-podstawowa/zadania/stereometria.json',
  'data/matematyka-podstawowa/zadania/kombinatoryka-prawdopodobienstwo.json',
  'data/matematyka-podstawowa/zadania/statystyka.json',
  'data/matematyka-podstawowa/zadania/matura-1.json',
  'data/matematyka-podstawowa/zadania/matura-2.json',
  'data/matematyka-podstawowa/zadania/matura-3.json',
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
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(PRECACHE.map((url) => new Request(url, { cache: 'reload' })))).then(() => self.skipWaiting()));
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
    // no-cache: zawsze pytaj serwer, czy plik się zmienił (GitHub Pages pozwala przeglądarce trzymać stare pliki 10 minut)
    fetch(req, { cache: 'no-cache' })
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
