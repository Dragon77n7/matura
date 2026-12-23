// Ekran startowy: odliczanie do matury, „Kontynuuj”, jedna rada „Twój następny krok” i krótkie podsumowanie.
import { SUBJECT, DIAGNOSTIC_TEST, MATURA_DATE, MATURA_TIME, TOPIC_ICON } from '../config.js';
import { loadSubject } from '../core/data.js';
import { reviewQueue, dueNow } from '../core/review.js';
import { topicStates, nextStep, daysUntil } from '../core/progress.js';
import { getAttempts, getStreak, getReadLessons, getLast, getDrafts } from '../core/storage.js';
import { esc, formatDate, plural } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { LINKS } from '../ui/nav.js';

const STEP_ICON = { diagnosis: 'target', review: 'repeat', mock: 'test', cke: 'file' };

/** Pasek „Do matury zostało X dni”. Datę ustawia się w js/config.js. */
function countdownHTML() {
  const days = daysUntil(MATURA_DATE);
  if (days < 0) return ''; // po maturze pasek znika, dopóki ktoś nie wpisze nowej daty
  const [y, m, d] = MATURA_DATE.split('-').map(Number);
  const date = new Date(y, m - 1, d).toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const text = days === 0 ? '<b>Dziś matura z matematyki.</b> Powodzenia!'
    : `Do matury z matematyki ${plural(days, 'został', 'zostały', 'zostało')} <b>${days} ${plural(days, 'dzień', 'dni', 'dni')}</b>`;
  return `<p class="countdown">${icon('calendar')}<span>${text}<span class="countdown__date">${esc(date)}, godz. ${MATURA_TIME}</span></span></p>`;
}

/** Karta „Kontynuuj”: ostatnia lekcja, ćwiczenia albo niedokończony test. */
function continueHTML(last, data, drafts) {
  if (!last) return '';
  let title, sub, name;
  if (last.kind === 'test') {
    const test = data.tests.find((t) => t.id === last.testId);
    if (!test || !drafts[last.testId]) return ''; // test już zakończony
    name = 'test'; title = test.type === 'diagnostic' ? 'Test diagnozujący' : test.name; sub = 'Niedokończony test';
  } else {
    const topic = data.topicById.get(last.topicId);
    if (!topic) return '';
    name = last.kind === 'lesson' ? 'book' : 'pencil';
    title = topic.name;
    sub = last.kind === 'lesson' ? 'Lekcja' : `Zadanie ${last.task}`;
  }
  return `<a class="card continue" href="${esc(last.path)}">
    <span class="tile" aria-hidden="true">${icon(name)}</span>
    <span class="continue__text"><span class="kicker">Kontynuuj</span><b>${esc(title)}</b><span class="muted small">${esc(sub)}</span></span>
    ${icon('right', 'continue__go')}
  </a>`;
}

const INTRO = [
  ['Test diagnozujący', 'Pokaże, co już umiesz.'],
  ['Lekcje i zadania', 'Zaczniesz od najsłabszych działów.'],
  ['Próbne matury', 'Pełne arkusze z zegarem.'],
];

export async function homeView(_params, root) {
  const attempts = getAttempts(SUBJECT);
  const tests = attempts.filter((a) => a.mode === 'test' && a.finishedAt).sort((a, b) => b.finishedAt - a.finishedAt);
  const last = getLast();
  const drafts = getDrafts(SUBJECT);
  const isNew = !tests.length;

  // Pliki z zadaniami wczytujemy dopiero, gdy jest jakaś historia – pierwszy start strony pozostaje szybki.
  const data = attempts.length || last ? await loadSubject(SUBJECT) : null;
  const dueCount = data ? dueNow(reviewQueue(attempts, data.taskById)).length : 0;
  const states = data ? topicStates({ ...data, subjectId: SUBJECT, attempts, read: getReadLessons(SUBJECT) }) : [];
  const step = nextStep({ subjectId: SUBJECT, attempts, states, tests: data?.tests || [], dueCount, diagnosticId: DIAGNOSTIC_TEST, drafts });
  const resume = data ? continueHTML(last, data, drafts) : '';
  const streak = getStreak();

  root.innerHTML = `
    <header class="home-head">
      <h1>${isNew ? 'Przygotuj się do matury z matematyki' : 'Twoja nauka do matury'}</h1>
      ${isNew ? '<p class="lead">Lekcje, zadania z rozwiązaniami krok po kroku i próbne matury. Poziom podstawowy, za darmo.</p>' : ''}
      ${countdownHTML()}
    </header>

    <div class="home-main">
      ${resume}
      <section class="card next" data-step="${step.kind}">
        <span class="tile tile--solid" aria-hidden="true">${icon(STEP_ICON[step.kind] || TOPIC_ICON[step.topicId] || 'target')}</span>
        <div class="next__text">
          <p class="kicker">Twój następny krok</p>
          <h2>${esc(step.title)}</h2>
          <p class="muted">${esc(step.text)}</p>
        </div>
        <a class="btn next__btn" href="${esc(step.href)}">${esc(step.label)}</a>
      </section>
    </div>

    ${attempts.length || streak ? `<section class="tiles" aria-label="Podsumowanie">
      <div class="card stat">${icon('flame', 'stat__ico')}
        <span class="stat__value">${streak} ${plural(streak, 'dzień', 'dni', 'dni')}</span><span class="stat__label">nauki z rzędu</span></div>
      <a class="card stat ${dueCount ? 'due-card' : ''}" href="${LINKS.review}">${icon('repeat', 'stat__ico')}
        <span class="stat__value">${dueCount}</span><span class="stat__label">${plural(dueCount, 'powtórka', 'powtórki', 'powtórek')} na dziś</span></a>
      ${tests.length ? `<a class="card stat" href="#/wynik/${esc(tests[0].id)}" title="${esc(tests[0].testName)}, ${esc(formatDate(tests[0].finishedAt, false))}">${icon('chart', 'stat__ico')}
        <span class="stat__value">${tests[0].percent}%</span><span class="stat__label">ostatni test</span></a>`
        : `<div class="card stat">${icon('chart', 'stat__ico')}<span class="stat__value">–</span><span class="stat__label">ostatni test</span></div>`}
    </section>` : ''}

    ${isNew ? `<section class="intro3" aria-label="Jak to działa">
      <h2>Jak to działa?</h2>
      <ol>${INTRO.map(([title, text], i) => `<li class="card"><span class="intro3__no" aria-hidden="true">${i + 1}</span>
        <span><b>${title}</b><span class="muted small">${text}</span></span></li>`).join('')}</ol>
    </section>` : ''}`;
}
