// Punkt startowy: menu, ekrany (trasy), przełącznik motywu i service worker (tryb offline).
import { route, startRouter } from './router.js';
import { getSettings, setSetting } from './core/storage.js';
import { icon } from './ui/icons.js';
import { renderMenu, updateMenu } from './ui/nav.js';
import { homeView } from './views/home.js';
import { topicsView, testsView, historyView } from './views/subject.js';
import { testView } from './views/test.js';
import { practiceView, reviewView } from './views/practice.js';
import { resultsView } from './views/results.js';
import { ckeView, privacyView } from './views/static.js';
import { lessonView, formulasView } from './views/lesson.js';

// ---------- ekrany ----------
route('/', homeView);
route('/przedmiot/:subject', topicsView);           // zakładka Działy
route('/przedmiot/:subject/testy', testsView);      // zakładka Testy
route('/przedmiot/:subject/historia', historyView); // zakładka Historia
route('/test/:subject/:test', testView);
route('/cwicz/:subject/:topic', practiceView);
route('/cwicz/:subject/:topic/:picked', practiceView); // wybrane numery zadań, np. 4-7-12, albo start od zadania, np. od-7
route('/powtorki/:subject', reviewView);
route('/wynik/:id', resultsView);
route('/lekcja/:subject/:topic', lessonView);
route('/lekcja/:subject/:topic/:section', lessonView); // od razu przewija do sekcji o tym id
route('/wzory/:subject', formulasView);
route('/arkusze', ckeView);
route('/prywatnosc', privacyView);

// ---------- menu ----------
renderMenu(document.querySelector('.menu'));
document.addEventListener('routechange', (e) => updateMenu(e.detail));

// ---------- tryb jasny / ciemny ----------
// 'auto' = jak w systemie; przycisk przełącza po kolei: auto → jasny → ciemny.
// Na komputerze przycisk jest w górnym pasku, a na telefonie na dole strony.
const THEMES = ['auto', 'light', 'dark'];
const THEME_LABEL = { auto: 'Motyw: automatyczny', light: 'Motyw: jasny', dark: 'Motyw: ciemny' };

function applyTheme(theme) {
  if (theme === 'auto') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', theme);
  const top = document.getElementById('theme-btn');
  top.innerHTML = icon(theme);
  top.setAttribute('aria-label', THEME_LABEL[theme]);
  top.title = THEME_LABEL[theme];
  document.getElementById('theme-btn-foot').innerHTML = `${icon(theme)} ${THEME_LABEL[theme]}`;
}

applyTheme(getSettings().theme);
for (const id of ['theme-btn', 'theme-btn-foot']) {
  document.getElementById(id).addEventListener('click', () => {
    const next = THEMES[(THEMES.indexOf(getSettings().theme) + 1) % THEMES.length];
    setSetting('theme', next);
    applyTheme(next);
  });
}

// ---------- uruchomienie ----------
startRouter(document.getElementById('app'));

// ---------- PWA: działanie offline ----------
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { /* tryb offline niedostępny */ }));
}
