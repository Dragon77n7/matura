// Menu główne, okruszki (ścieżka „Start › Nauka › …”) i tytuł strony na górnym pasku.
// Menu jest jedno: na telefonie CSS pokazuje je jako pasek na dole ekranu, na komputerze – w górnym pasku.
import { SUBJECT } from '../config.js';
import { esc } from './dom.js';
import { icon } from './icons.js';

/** Stałe adresy, żeby nie powtarzać ich w wielu plikach. */
export const LINKS = {
  start: '#/',
  learn: `#/przedmiot/${SUBJECT}`,
  tests: `#/przedmiot/${SUBJECT}/testy`,
  history: `#/przedmiot/${SUBJECT}/historia`,
  review: `#/powtorki/${SUBJECT}`,
  formulas: `#/wzory/${SUBJECT}`,
  cke: '#/arkusze',
};

const MENU = [
  { id: 'start', label: 'Start', icon: 'home', href: LINKS.start },
  { id: 'learn', label: 'Nauka', icon: 'book', href: LINKS.learn },
  { id: 'tests', label: 'Testy', icon: 'test', href: LINKS.tests },
  { id: 'review', label: 'Powtórki', icon: 'repeat', href: LINKS.review },
  { id: 'formulas', label: 'Wzory', icon: 'sigma', href: LINKS.formulas },
];

/** Który ekran należy do której pozycji menu i jaki ma krótki tytuł. Liczy się pierwszy pasujący wiersz. */
const SCREENS = [
  [/^\/$/, 'start', 'Start'],
  [/^\/przedmiot\/[^/]+\/testy/, 'tests', 'Testy'],
  [/^\/przedmiot\/[^/]+\/historia/, 'tests', 'Historia'],
  [/^\/przedmiot\//, 'learn', 'Nauka'],
  [/^\/lekcja\//, 'learn', 'Lekcja'],
  [/^\/cwicz\//, 'learn', 'Ćwiczenia'],
  [/^\/test\//, 'tests', 'Test'],
  [/^\/wynik\//, 'tests', 'Wynik'],
  [/^\/arkusze/, 'tests', 'Arkusze CKE'],
  [/^\/powtorki\//, 'review', 'Powtórki'],
  [/^\/wzory\//, 'formulas', 'Wzory'],
  [/^\/prywatnosc/, '', 'Prywatność'],
];

/** Narysuj menu (raz, przy starcie strony). */
export function renderMenu(nav) {
  nav.innerHTML = MENU.map((m) => `<a href="${m.href}" data-menu="${m.id}">${icon(m.icon)}<span>${m.label}</span></a>`).join('');
}

/** Po zmianie ekranu: podświetl pozycję menu i pokaż tytuł. */
export function updateMenu(path) {
  const [, section, title] = SCREENS.find(([regex]) => regex.test(path)) || [null, '', 'Nie znaleziono'];
  for (const a of document.querySelectorAll('[data-menu]')) {
    const active = a.dataset.menu === section;
    a.classList.toggle('is-active', active);
    if (active) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  document.getElementById('page-title').textContent = title;
  document.title = path === '/' ? 'MaturaPro – matura z matematyki' : `${title} – MaturaPro`;
}

/**
 * Okruszki. Podaj kolejne kroki po „Start”: crumbs(['Nauka', LINKS.learn], ['Lekcja']).
 * Ostatni krok to obecna strona, więc nie jest linkiem.
 */
export function crumbs(...steps) {
  const [last] = steps.at(-1);
  const items = [['Start', LINKS.start], ...steps];
  // Na telefonie główne ekrany (jeden krok od startu i zakładka Historia) nie potrzebują okruszków – wystarczy menu na dole.
  const isMain = steps.length === 1 || last === 'Historia';
  return `<nav class="crumbs ${isMain ? 'crumbs--main' : ''}" aria-label="Ścieżka"><ol>${items.map(([label, href], i) => (i < items.length - 1
    ? `<li><a href="${href}">${esc(label)}</a>${icon('right')}</li>`
    : `<li aria-current="page">${esc(label)}</li>`)).join('')}</ol></nav>`;
}
