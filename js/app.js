// Punkt startowy: rejestruje ekrany (trasy), przełącznik motywu i service worker (tryb offline).
import { route, startRouter } from './router.js';
import { getSettings, setSetting } from './core/storage.js';
import { homeView } from './views/home.js';
import { subjectView } from './views/subject.js';
import { testView } from './views/test.js';
import { practiceView, reviewView } from './views/practice.js';
import { resultsView } from './views/results.js';
import { ckeView, privacyView } from './views/static.js';
import { lessonView, formulasView } from './views/lesson.js';

// ---------- ekrany ----------
route('/', homeView);
route('/przedmiot/:subject', subjectView);
route('/test/:subject/:test', testView);
route('/cwicz/:subject/:topic', practiceView);
route('/cwicz/:subject/:topic/:picked', practiceView); // tylko wybrane numery zadań, np. 4-7-12 (z planu nauki)
route('/powtorki/:subject', reviewView);
route('/wynik/:id', resultsView);
route('/lekcja/:subject/:topic', lessonView);
route('/lekcja/:subject/:topic/:section', lessonView); // od razu przewija do sekcji o tym id
route('/wzory/:subject', formulasView);
route('/arkusze', ckeView);
route('/prywatnosc', privacyView);

// ---------- tryb jasny / ciemny ----------
// 'auto' = jak w systemie; przycisk przełącza po kolei: auto → jasny → ciemny.
const THEMES = ['auto', 'light', 'dark'];
const THEME_LABEL = { auto: 'Motyw: automatyczny', light: 'Motyw: jasny', dark: 'Motyw: ciemny' };
const THEME_ICON = { auto: '◐', light: '☀', dark: '☾' };

function applyTheme(theme) {
  if (theme === 'auto') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', theme);
  const btn = document.getElementById('theme-btn');
  if (btn) {
    btn.textContent = THEME_ICON[theme];
    btn.setAttribute('aria-label', THEME_LABEL[theme]);
    btn.title = THEME_LABEL[theme];
  }
}

applyTheme(getSettings().theme);
document.getElementById('theme-btn').addEventListener('click', () => {
  const next = THEMES[(THEMES.indexOf(getSettings().theme) + 1) % THEMES.length];
  setSetting('theme', next);
  applyTheme(next);
});

// Podświetl aktualny link w menu.
document.addEventListener('routechange', (e) => {
  for (const a of document.querySelectorAll('.menu a')) {
    const href = a.getAttribute('href').slice(1);
    a.classList.toggle('is-active', href === '/' ? e.detail === '/' : e.detail.startsWith(href));
  }
});

// ---------- uruchomienie ----------
startRouter(document.getElementById('app'));

// ---------- PWA: działanie offline ----------
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { /* tryb offline niedostępny */ }));
}
