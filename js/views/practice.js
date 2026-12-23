// Ćwiczenia: jedno zadanie naraz, natychmiastowe sprawdzanie, wskazówki, rozwiązania krok po kroku.
// Dwa ekrany z tym samym silnikiem (session): zadania z działu (z filtrami) i powtórki rozłożone w czasie.
// Każde sprawdzone zadanie jest zapisywane, więc liczy się do statystyk działu i do powtórek.
import { loadSubject } from '../core/data.js';
import { checkTask, isEmpty } from '../core/checker.js';
import { percentOf } from '../core/analysis.js';
import { practiceOrder, latestResults } from '../core/plan.js';
import { reviewQueue, dueNow, INTERVALS } from '../core/review.js';
import { saveAttempt, getAttempts, newId, setLast } from '../core/storage.js';
import { esc, $, $$, plural } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { crumbs, LINKS } from '../ui/nav.js';
import { taskMeta, taskBody, bindTask, feedbackHTML, selfScoreHTML, readCriteria, hintsHTML, TYPE_LABEL, DIFFICULTY } from '../ui/task-view.js';

/** Ile zadań najwyżej w jednej sesji powtórek – krótko, ale regularnie. */
const REVIEW_LIMIT = 10;

/** Zadania z działu. picked (opcjonalnie) – numery zadań z planu, np. „4-7-12”, albo miejsce startu, np. „od-7”. */
export async function practiceView({ subject: subjectId, topic: topicId, picked }, root) {
  const data = await loadSubject(subjectId);
  const topic = data.topicById.get(topicId);
  if (!topic) throw new Error('Nie znaleziono działu.');
  const tasks = practiceOrder(data.tasks, topicId);
  if (!tasks.length) throw new Error('Ten dział nie ma jeszcze zadań.');
  const numbers = (picked || '').split('-').map(Number).filter((n) => tasks[n - 1]);
  const from = Number((picked || '').match(/^od-(\d+)$/)?.[1] || 1);
  const base = `#/cwicz/${subjectId}/${topicId}`;
  session(root, {
    data, subjectId, topicId, tasks, picked: numbers, filters: true, start: tasks[from - 1] ? from - 1 : 0,
    // zapamiętaj miejsce dla karty „Kontynuuj” na stronie startowej
    remember: (index) => setLast({ kind: 'practice', topicId, task: index + 1, path: numbers.length ? `${base}/${numbers.join('-')}` : `${base}/od-${index + 1}` }),
    path: crumbs(['Nauka', LINKS.learn], ['Ćwiczenia']),
    name: `Ćwiczenia: ${topic.name}`, title: topic.name,
    intro: `<p class="practice__lesson">Nie pamiętasz teorii? <a href="#/lekcja/${esc(subjectId)}/${esc(topicId)}">Otwórz lekcję</a> albo <a href="${LINKS.formulas}">wzory</a>.</p>`,
    allDone: 'To wszystkie zadania z tego działu.',
    links: `<a class="btn btn--ghost" href="#/lekcja/${esc(subjectId)}/${esc(topicId)}">Wróć do lekcji</a><a class="btn btn--ghost" href="${LINKS.learn}">Inne działy</a>`,
  });
}

/** Powtórki: zadania z błędem, które wracają po 1, 3, 7, 14 i 30 dniach. */
export async function reviewView({ subject: subjectId }, root) {
  const data = await loadSubject(subjectId);
  const queue = reviewQueue(getAttempts(subjectId), data.taskById);
  const due = dueNow(queue);
  const how = `<p class="muted">Zadanie zrobione z błędem wraca następnego dnia. Po każdej dobrej odpowiedzi przerwa rośnie: ${INTERVALS.slice(1, -1).join(', ')} i ${INTERVALS.at(-1)} dni.
    Dzięki temu powtarzasz dokładnie to, co sprawia kłopot, tuż zanim o tym zapomnisz.</p>`;
  if (!due.length) {
    const next = queue[0];
    const days = next ? Math.round((next.due - new Date().setHours(0, 0, 0, 0)) / 86400000) : 0;
    root.innerHTML = `
      ${crumbs(['Powtórki'])}
      <h1>Powtórki</h1>
      <section class="card review-empty">
        <span class="tile tile--big" aria-hidden="true">${icon(next ? 'check' : 'repeat')}</span>
        <h2>${next ? 'Na dziś nic nie czeka' : 'Nie masz jeszcze zadań do powtórki'}</h2>
        <p>${next ? `Najbliższa powtórka: <b>${days === 1 ? 'jutro' : `za ${days} dni`}</b>. Łącznie w powtórkach: ${queue.length} ${plural(queue.length, 'zadanie', 'zadania', 'zadań')}.`
          : 'Gdy w teście albo w ćwiczeniach zrobisz błąd, zadanie samo tu trafi.'}</p>
        ${how}
        <a class="btn" href="${LINKS.learn}">Ćwicz działy</a>
      </section>`;
    return;
  }
  const tasks = due.slice(0, REVIEW_LIMIT).map((q) => data.taskById.get(q.taskId));
  session(root, {
    data, subjectId, topicId: null, tasks, picked: [], filters: false,
    name: 'Powtórki', title: 'Powtórki', path: crumbs(['Powtórki']),
    intro: `<p>Na dziś: <b>${due.length}</b> ${plural(due.length, 'zadanie', 'zadania', 'zadań')}${due.length > tasks.length ? `, w tej sesji ${tasks.length}` : ''}.</p>${how}`,
    allDone: due.length > tasks.length ? 'Koniec tej sesji. Kolejne zadania czekają – możesz zacząć następną.' : 'Wszystkie powtórki na dziś zrobione.',
    links: `${due.length > tasks.length ? '<button type="button" class="btn" data-action="more">Następne powtórki</button>' : ''}<a class="btn btn--ghost" href="${LINKS.start}">Wróć na start</a>`,
    more: () => reviewView({ subject: subjectId }, root),
  });
}

/** Wspólny silnik ćwiczeń. tasks – lista zadań, numer zadania to miejsce na tej liście (filtry go nie zmieniają). */
function session(root, { data, subjectId, topicId, tasks, picked, filters, name, title, path, intro, allDone, links, more, start = 0, remember = () => {} }) {
  const before = latestResults(getAttempts(subjectId)); // wyniki sprzed tej sesji – do filtra „stan”
  const filter = { difficulty: '', type: '', state: '', picked: picked.length > 0 };

  const s = {
    index: start,
    answers: {},
    results: {},     // id zadania → wynik po „Sprawdź”
    hints: {},       // id zadania → liczba pokazanych wskazówek
    selfScoring: {}, // id zadania → true, gdy trwa samoocena zadania otwartego
    failed: {},      // id zadania → true, gdy pierwsza próba była błędna (zadanie wróci w powtórkach mimo poprawienia)
  };
  const attempt = {
    id: newId(), subjectId, testId: null, testName: name, mode: 'practice',
    topicId, startedAt: Date.now(), finishedAt: null, taskIds: [], answers: {}, results: {}, score: 0, max: 0, percent: 0,
  };

  function saveProgress() {
    attempt.taskIds = tasks.map((t) => t.id).filter((id) => s.results[id]);
    attempt.answers = Object.fromEntries(attempt.taskIds.map((id) => [id, s.answers[id]]));
    attempt.results = Object.fromEntries(attempt.taskIds.map((id) => [id, s.results[id]]));
    attempt.score = attempt.taskIds.reduce((x, id) => x + s.results[id].points, 0);
    attempt.max = attempt.taskIds.reduce((x, id) => x + s.results[id].max, 0);
    attempt.percent = percentOf(attempt.score, attempt.max);
    attempt.finishedAt = Date.now();
    saveAttempt(attempt);
  }

  /** Zapamiętaj wynik sprawdzenia (z informacją, czy wcześniej w tej sesji był błąd). */
  function setResult(t, result) {
    if (s.failed[t.id]) result.failedBefore = true;
    if (result.points < result.max && result.status !== 'unreadable') s.failed[t.id] = true;
    s.results[t.id] = result;
    saveProgress();
  }

  // ---------- filtry ----------
  const matches = (t, i) => (!filter.picked || picked.includes(i + 1))
    && (!filter.difficulty || t.difficulty === Number(filter.difficulty))
    && (!filter.type || t.type === filter.type)
    && (!filter.state || (filter.state === 'new' ? !before.has(t.id) : before.has(t.id) && before.get(t.id).points < before.get(t.id).max));
  let shown = []; // numery pozycji na liście tasks, które przechodzą przez filtry
  const select = (key, label, options) => `<label class="filter">${label}
    <select class="input" data-filter="${key}">${options.map(([v, text]) => `<option value="${v}">${text}</option>`).join('')}</select></label>`;
  const filtersHTML = () => `
    ${picked.length ? `<p class="picked">Zadania z Twojego planu: <b>${picked.join(', ')}</b> <button type="button" class="link-btn" data-action="show-all">Pokaż wszystkie zadania działu</button></p>` : ''}
    <div class="filters">
      ${select('difficulty', 'Trudność', [['', 'wszystkie'], ...[1, 2, 3].map((d) => [d, DIFFICULTY[d]])])}
      ${select('type', 'Rodzaj', [['', 'wszystkie'], ...Object.entries(TYPE_LABEL).filter(([k]) => tasks.some((t) => t.type === k)).map(([k, v]) => [k, v.toLowerCase()])])}
      ${select('state', 'Stan', [['', 'wszystkie'], ['new', 'jeszcze nierobione'], ['bad', 'ostatnio z błędem']])}
    </div>`;
  function applyFilters() {
    shown = tasks.map((_, i) => i).filter((i) => matches(tasks[i], i));
    if (shown.length && !shown.includes(s.index)) s.index = shown[0];
    $('.dots', root).innerHTML = shown.map((i) => `<button type="button" class="dotnav" data-go="${i}" aria-label="Zadanie ${i + 1}">${i + 1}</button>`).join('');
    draw();
  }

  root.innerHTML = `
    ${path}
    <h1>${esc(title)}</h1>
    <p class="muted practice__info"></p>
    ${intro}
    ${filters ? filtersHTML() : ''}
    <div class="dots" role="navigation" aria-label="Lista zadań"></div>
    <article class="card task"></article>
    <div class="nav-buttons">
      <button class="btn btn--ghost" data-action="prev">‹ Poprzednie</button>
      <button class="btn btn--ghost" data-action="next">Następne ›</button>
    </div>
    <div class="summary-area"></div>`;

  const card = $('.task', root);
  bindTask(card, () => tasks[s.index], () => s.answers[tasks[s.index].id], (value, opt = {}) => {
    const t = tasks[s.index];
    if (s.results[t.id]) return; // już sprawdzone
    s.answers[t.id] = value;
    if (!opt.soft) draw();
  });

  // Przyciski w karcie zadania, które nie są polami odpowiedzi.
  card.addEventListener('click', (e) => {
    const action = e.target.closest('[data-action]')?.dataset.action;
    const t = tasks[s.index];
    if (action === 'hint') { s.hints[t.id] = (s.hints[t.id] || 0) + 1; draw(); }
    if (action === 'check') {
      if (t.type === 'open') { s.selfScoring[t.id] = true; draw(); return; }
      setResult(t, checkTask(t, s.answers[t.id]));
      draw();
    }
    if (action === 'selfscore') {
      s.answers[t.id] = { ...(s.answers[t.id] || {}), criteria: readCriteria(card, t) };
      const result = checkTask(t, s.answers[t.id]);
      // Zadanie otwarte bez zaznaczonych kryteriów to 0 pkt, a nie „brak odpowiedzi”.
      if (result.status === 'empty') result.status = 'wrong';
      s.selfScoring[t.id] = false;
      setResult(t, result);
      draw();
    }
    if (action === 'retry') {
      delete s.results[t.id];
      delete s.answers[t.id];
      draw();
    }
  });

  $('.dots', root).onclick = (e) => { const b = e.target.closest('[data-go]'); if (b) { s.index = Number(b.dataset.go); draw(); } };
  const move = (step) => { const i = shown[shown.indexOf(s.index) + step]; if (i !== undefined) { s.index = i; draw(); } };
  $('[data-action="prev"]', root).onclick = () => move(-1);
  $('[data-action="next"]', root).onclick = () => { move(1); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  for (const el of $$('[data-filter]', root)) el.onchange = () => { filter[el.dataset.filter] = el.value; applyFilters(); };
  const showAll = $('[data-action="show-all"]', root);
  if (showAll) showAll.onclick = () => { filter.picked = false; $('.picked', root).remove(); applyFilters(); };
  $('.summary-area', root).onclick = (e) => { if (e.target.closest('[data-action="more"]')) { more(); window.scrollTo({ top: 0 }); } };

  let remembered = -1;
  function draw() {
    if (shown.length && remembered !== s.index) { remembered = s.index; remember(s.index); }
    if (!shown.length) {
      card.innerHTML = '<p>Żadne zadanie nie pasuje do tych filtrów. Zmień trudność, rodzaj albo stan.</p>';
      $('.practice__info', root).textContent = `Pasujące zadania: 0 z ${tasks.length}`;
      for (const a of ['prev', 'next']) $(`[data-action="${a}"]`, root).disabled = true;
      return;
    }
    const t = tasks[s.index];
    const result = s.results[t.id];
    const answer = s.answers[t.id];
    let bottom;
    if (result) {
      bottom = feedbackHTML(t, result, { lessonBase: `#/lekcja/${subjectId}` }) + `<div class="row"><button class="btn btn--ghost btn--small" data-action="retry">${icon('repeat')} Spróbuj jeszcze raz</button></div>`;
    } else if (s.selfScoring[t.id]) {
      bottom = selfScoreHTML(t, answer) + '<button class="btn" data-action="selfscore">Zatwierdź ocenę</button>';
    } else {
      const canCheck = t.type === 'open' || !isEmpty(t, answer);
      bottom = hintsHTML(t, s.hints[t.id] || 0) +
        `<button class="btn btn--wide" data-action="check" ${canCheck ? '' : 'disabled'}>${t.type === 'open' ? 'Pokaż rozwiązanie i oceń się' : 'Sprawdź'}</button>`;
    }
    card.innerHTML = taskMeta(t, s.index + 1, topicId ? '' : data.topicById.get(t.topic)?.name) + taskBody(t, answer, { locked: !!result || !!s.selfScoring[t.id], reveal: !!result, assist: 'full' }) + bottom;

    // Przycisk „Sprawdź” musi reagować na wpisywanie krótkiej odpowiedzi (bez przerysowania całego zadania).
    const input = card.querySelector('.short__input');
    const check = card.querySelector('[data-action="check"]');
    if (input && check) input.addEventListener('input', () => { check.disabled = input.value.trim() === ''; });
    if (input && check) input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !check.disabled) check.click(); });

    for (const b of $$('.dotnav', root)) {
      const i = Number(b.dataset.go);
      b.classList.toggle('is-current', i === s.index);
      b.classList.toggle('is-done', !!s.results[tasks[i].id]);
      // przewiń pasek numerów tak, żeby bieżące zadanie było widoczne (bez przewijania całej strony)
      if (i === s.index) b.parentElement.scrollLeft = b.offsetLeft - b.parentElement.offsetLeft - 120;
    }

    const done = Object.keys(s.results).length;
    $('.practice__info', root).textContent = `Zadanie ${s.index + 1} z ${tasks.length}${shown.length < tasks.length ? ` · pasuje do filtrów: ${shown.length}` : ''} · sprawdzone: ${done}`;
    $('[data-action="prev"]', root).disabled = s.index === shown[0];
    $('[data-action="next"]', root).disabled = s.index === shown.at(-1);

    const area = $('.summary-area', root);
    if (done) {
      area.innerHTML = `<div class="card summary">
        <p>Wynik tej sesji: <b>${attempt.score}/${attempt.max} pkt (${attempt.percent}%)</b> z ${done} ${plural(done, 'zadania', 'zadań', 'zadań')}.</p>
        ${done === tasks.length ? `<p>${allDone} ${attempt.percent >= 80 ? 'Świetna robota!' : 'Zadania z błędem wrócą jutro w powtórkach.'}</p>` : ''}
        <div class="row">${links}</div>
      </div>`;
    } else area.innerHTML = '';
  }

  applyFilters();
}
