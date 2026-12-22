// Ćwiczenia według działu: jedno zadanie naraz, natychmiastowe sprawdzanie, wskazówki, rozwiązania krok po kroku.
// Każde sprawdzone zadanie jest zapisywane, więc liczy się do statystyk działu.
import { loadSubject } from '../core/data.js';
import { checkTask, isEmpty } from '../core/checker.js';
import { percentOf } from '../core/analysis.js';
import { saveAttempt, newId } from '../core/storage.js';
import { esc, $, plural } from '../ui/dom.js';
import { taskMeta, taskBody, bindTask, feedbackHTML, selfScoreHTML, readCriteria, hintsHTML } from '../ui/task-view.js';

export async function practiceView({ subject: subjectId, topic: topicId }, root) {
  const data = await loadSubject(subjectId);
  const topic = data.topicById.get(topicId);
  if (!topic) throw new Error('Nie znaleziono działu.');
  // Od najłatwiejszych.
  const tasks = data.tasks.filter((t) => t.topic === topicId).sort((a, b) => a.difficulty - b.difficulty);
  if (!tasks.length) throw new Error('Ten dział nie ma jeszcze zadań.');

  const s = {
    index: 0,
    answers: {},
    results: {},     // id zadania → wynik po „Sprawdź”
    hints: {},       // id zadania → liczba pokazanych wskazówek
    selfScoring: {}, // id zadania → true, gdy trwa samoocena zadania otwartego
  };
  const attempt = {
    id: newId(), subjectId, testId: null, testName: `Ćwiczenia: ${topic.name}`, mode: 'practice',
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

  root.innerHTML = `
    <nav class="crumbs"><a href="#/">Start</a> › <a href="#/przedmiot/${esc(subjectId)}">${esc(data.subject.name)}</a> › ćwiczenia</nav>
    <h1>${esc(topic.name)}</h1>
    <p class="muted practice__info"></p>
    <p class="practice__lesson">Nie pamiętasz teorii? <a href="#/lekcja/${esc(subjectId)}/${esc(topicId)}">📖 Lekcja: ${esc(topic.short)}</a> · <a href="#/wzory/${esc(subjectId)}">wzory</a></p>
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
      s.results[t.id] = checkTask(t, s.answers[t.id]);
      saveProgress();
      draw();
    }
    if (action === 'selfscore') {
      s.answers[t.id] = { ...(s.answers[t.id] || {}), criteria: readCriteria(card, t) };
      s.results[t.id] = checkTask(t, s.answers[t.id]);
      // Zadanie otwarte bez zaznaczonych kryteriów to 0 pkt, a nie „brak odpowiedzi”.
      if (s.results[t.id].status === 'empty') s.results[t.id].status = 'wrong';
      s.selfScoring[t.id] = false;
      saveProgress();
      draw();
    }
    if (action === 'retry') {
      delete s.results[t.id];
      delete s.answers[t.id];
      draw();
    }
  });

  $('[data-action="prev"]', root).onclick = () => { if (s.index > 0) { s.index--; draw(); } };
  $('[data-action="next"]', root).onclick = () => { if (s.index < tasks.length - 1) { s.index++; draw(); window.scrollTo({ top: 0, behavior: 'smooth' }); } };

  function draw() {
    const t = tasks[s.index];
    const result = s.results[t.id];
    const answer = s.answers[t.id];
    let bottom;
    if (result) {
      bottom = feedbackHTML(t, result) + `<div class="row"><button class="btn btn--ghost btn--small" data-action="retry">↻ Spróbuj jeszcze raz</button></div>`;
    } else if (s.selfScoring[t.id]) {
      bottom = selfScoreHTML(t, answer) + '<button class="btn" data-action="selfscore">Zatwierdź ocenę</button>';
    } else {
      const canCheck = t.type === 'open' || !isEmpty(t, answer);
      bottom = hintsHTML(t, s.hints[t.id] || 0) +
        `<button class="btn btn--wide" data-action="check" ${canCheck ? '' : 'disabled'}>${t.type === 'open' ? 'Pokaż rozwiązanie i oceń się' : 'Sprawdź'}</button>`;
    }
    card.innerHTML = taskMeta(t, s.index + 1) + taskBody(t, answer, { locked: !!result || !!s.selfScoring[t.id], reveal: !!result, assist: 'full' }) + bottom;

    // Przycisk „Sprawdź” musi reagować na wpisywanie krótkiej odpowiedzi (bez przerysowania całego zadania).
    const input = card.querySelector('.short__input');
    const check = card.querySelector('[data-action="check"]');
    if (input && check) input.addEventListener('input', () => { check.disabled = input.value.trim() === ''; });
    if (input && check) input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !check.disabled) check.click(); });

    const done = Object.keys(s.results).length;
    $('.practice__info', root).textContent = `Zadanie ${s.index + 1} z ${tasks.length} · sprawdzone: ${done}`;
    $('[data-action="prev"]', root).disabled = s.index === 0;
    $('[data-action="next"]', root).disabled = s.index === tasks.length - 1;

    const area = $('.summary-area', root);
    if (done) {
      area.innerHTML = `<div class="card summary">
        <p>Wynik w tym dziale: <b>${attempt.score}/${attempt.max} pkt (${attempt.percent}%)</b> z ${done} ${plural(done, 'zadania', 'zadań', 'zadań')}.</p>
        ${done === tasks.length ? `<p>To wszystkie zadania z tego działu. ${attempt.percent >= 80 ? 'Świetna robota!' : 'Przeczytaj jeszcze raz rozwiązania zadań, w których był błąd, i wróć do nich jutro.'}</p>` : ''}
        <div class="row"><a class="btn btn--ghost" href="#/lekcja/${esc(subjectId)}/${esc(topicId)}">Wróć do lekcji</a><a class="btn btn--ghost" href="#/przedmiot/${esc(subjectId)}">Inne działy</a></div>
      </div>`;
    } else area.innerHTML = '';
  }

  draw();
}
