// Router: część adresu po „#” decyduje, który ekran jest pokazany,
// np. #/przedmiot/matematyka-podstawowa. Takie adresy działają na GitHub Pages
// bez żadnej konfiguracji serwera. Każdy ekran ma swój adres, więc przycisk „Wstecz” (także w Androidzie) zawsze działa.

import { esc } from './ui/dom.js';

const routes = [];
let cleanup = null;

/** Zarejestruj ekran. Wzorzec np. '/test/:subject/:test'; view(params, root) może zwrócić funkcję sprzątającą. */
export function route(pattern, view) {
  const keys = [];
  const regex = new RegExp('^' + pattern.replace(/:([a-z]+)/gi, (_, k) => { keys.push(k); return '([^/]+)'; }) + '/?$');
  routes.push({ regex, keys, view });
}

export function navigate(path) {
  location.hash = '#' + path;
}

// ---------- powrót w to samo miejsce ----------
// Każdy wpis w historii przeglądarki dostaje numer. Pod tym numerem pamiętamy, jak daleko strona była przewinięta,
// więc po „Wstecz” wracamy w to samo miejsce, a nowy ekran zaczyna się od góry.
const scrolls = new Map();
let entry = null;
let counter = Date.now();
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

function openEntry() {
  if (entry !== null) scrolls.set(entry, window.scrollY);
  entry = history.state?.entry ?? null;
  if (entry === null) {
    entry = ++counter;
    history.replaceState({ entry }, '');
  }
}

function currentPath() {
  try { return decodeURIComponent(location.hash.slice(1)) || '/'; } catch { return '/zly-adres'; }
}

async function render(root) {
  const path = currentPath();
  if (typeof cleanup === 'function') { try { cleanup(); } catch { /* pomiń */ } }
  cleanup = null;
  openEntry();
  const mine = entry;

  // Każdy ekran rysuje się we własnym pudełku. Gdy ktoś szybko kliknie dalej, spóźniony ekran nie zamaże nowego.
  const box = document.createElement('div');
  box.className = 'screen';
  box.innerHTML = '<p class="loading">Ładowanie…</p>';
  root.replaceChildren(box);

  const found = routes.map((r) => ({ r, m: path.match(r.regex) })).find((x) => x.m);
  if (found) {
    const params = Object.fromEntries(found.r.keys.map((k, i) => [k, found.m[i + 1]]));
    try {
      const stop = await found.r.view(params, box);
      if (!box.isConnected) { if (typeof stop === 'function') stop(); return; } // w międzyczasie otwarto inny ekran
      cleanup = stop;
    } catch (e) {
      console.error(e);
      box.innerHTML = `<section class="card"><h1>Ups, coś poszło nie tak</h1><p>${esc(e.message || e)}</p><p><a class="btn" href="#/">Wróć na start</a></p></section>`;
    }
    if (!box.isConnected) return;
  } else {
    box.innerHTML = '<section class="card"><h1>Nie ma takiej strony</h1><p><a class="btn" href="#/">Wróć na start</a></p></section>';
  }

  document.dispatchEvent(new CustomEvent('routechange', { detail: path }));
  window.scrollTo(0, scrolls.get(mine) || 0);
  // Przenieś fokus na nowy nagłówek – pomaga osobom korzystającym z czytników ekranu.
  const h = box.querySelector('h1');
  if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
}

export function startRouter(root) {
  window.addEventListener('hashchange', () => render(root));
  render(root);
}
