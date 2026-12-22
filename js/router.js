// Router: część adresu po „#” decyduje, który ekran jest pokazany,
// np. #/przedmiot/matematyka-podstawowa. Takie adresy działają na GitHub Pages
// bez żadnej konfiguracji serwera.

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

async function render(root) {
  const path = decodeURIComponent(location.hash.slice(1)) || '/';
  if (typeof cleanup === 'function') { try { cleanup(); } catch { /* pomiń */ } }
  cleanup = null;
  for (const r of routes) {
    const m = path.match(r.regex);
    if (!m) continue;
    const params = Object.fromEntries(r.keys.map((k, i) => [k, m[i + 1]]));
    root.innerHTML = '<p class="loading">Ładowanie…</p>';
    try {
      cleanup = await r.view(params, root);
    } catch (e) {
      console.error(e);
      root.innerHTML = `<section class="card"><h1>Ups, coś poszło nie tak</h1><p>${esc(e.message || e)}</p><p><a class="btn" href="#/">Wróć na start</a></p></section>`;
    }
    window.scrollTo(0, 0);
    // Przenieś fokus na nowy nagłówek – pomaga osobom korzystającym z czytników ekranu.
    const h = root.querySelector('h1');
    if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    document.dispatchEvent(new CustomEvent('routechange', { detail: path }));
    return;
  }
  root.innerHTML = '<section class="card"><h1>Nie ma takiej strony</h1><p><a class="btn" href="#/">Wróć na start</a></p></section>';
}

export function startRouter(root) {
  window.addEventListener('hashchange', () => render(root));
  render(root);
}
