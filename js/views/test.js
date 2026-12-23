// Ekran testu: wstęp → rozwiązywanie (jedno zadanie na ekranie) → samoocena zadań otwartych → zapis → wyniki.
// Próbna matura (type: "mock") ma limit czasu i nie pokazuje działu ani trudności – tak jak prawdziwy arkusz.
import { loadSubject } from '../core/data.js';
import { checkTask, isEmpty } from '../core/checker.js';
import { percentOf, isOpenTask } from '../core/analysis.js';
import { saveAttempt, saveDraft, getDraft, clearDraft, newId, setLast } from '../core/storage.js';
import { navigate } from '../router.js';
import { esc, $, $$, plural, toast } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { crumbs, LINKS } from '../ui/nav.js';
import { taskMeta, taskBody, bindTask, selfScoreHTML, readCriteria } from '../ui/task-view.js';

const fmtTime = (sec) => {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(r).padStart(2, '0');
};

export async function testView({ subject: subjectId, test: testId }, root) {
  const data = await loadSubject(subjectId);
  const test = data.tests.find((t) => t.id === testId);
  if (!test) throw new Error('Nie znaleziono testu.');
  const tasks = test.taskIds.map((id) => {
    const t = data.taskById.get(id);
    if (!t) throw new Error(`Brak zadania ${id} w banku zadań.`);
    return t;
  });
  const totalPoints = tasks.reduce((s, t) => s + t.points, 0);
  const isMock = test.type === 'mock';
  let timer = null;

  // Stan testu. Zapisywany jako szkic po każdej zmianie.
  let state = null;
  const persist = () => saveDraft(state);
  const remember = () => setLast({ kind: 'test', testId, path: `#/test/${subjectId}/${testId}` }); // karta „Kontynuuj”

  // ---------- wstęp ----------
  function showIntro() {
    const draft = getDraft(subjectId, testId);
    const hasDraft = !!draft;
    const openCount = tasks.filter((t) => t.type === 'open').length;
    root.innerHTML = `
      ${crumbs(['Testy', LINKS.tests], [isMock ? test.name : 'Test diagnozujący'])}
      <section class="card intro">
        <h1>${esc(test.name)}</h1>
        <p>${esc(test.description)}</p>
        <ul class="facts">
          <li><b>${tasks.length}</b> ${plural(tasks.length, 'zadanie', 'zadania', 'zadań')}, razem <b>${totalPoints} pkt</b></li>
          <li>Czas: <b>${test.timeLimitMinutes ? test.timeLimitMinutes + ' min' : 'bez limitu'}</b></li>
          <li>Próg zdawalności matury: <b>${test.passPercent}%</b></li>
          ${isMock ? (() => {
            const open = tasks.filter(isOpenTask), sum = (list) => list.reduce((s, t) => s + t.points, 0);
            return `<li>Zadania zamknięte: <b>${tasks.length - open.length}</b> za ${totalPoints - sum(open)} pkt, otwarte: <b>${open.length}</b> za ${sum(open)} pkt – jak w arkuszu CKE</li>`;
          })() : ''}
          ${openCount ? `<li><b>${openCount}</b> ${plural(openCount, 'zadanie z pełnym rozwiązaniem', 'zadania z pełnym rozwiązaniem', 'zadań z pełnym rozwiązaniem')} ocenisz na końcu według kryteriów</li>` : ''}
        </ul>
        <p class="muted small">Przygotuj kartkę, długopis i kalkulator prosty. Możesz korzystać z „Wybranych wzorów matematycznych” CKE.
          ${isMock ? 'Zegar liczy czas od rozpoczęcia, także po zamknięciu strony. Po upływie czasu test sam się zakończy. Odpowiedzi zapisują się na bieżąco. Na maturze nie ma punktów ujemnych, więc w zadaniach zamkniętych zawsze coś zaznacz.'
            : 'Jeśli nie wiesz – zostaw zadanie puste zamiast zgadywać, wtedy diagnoza będzie dokładniejsza.'}</p>
        <div class="row">
          ${hasDraft ? '<button class="btn btn--big" data-action="resume">Kontynuuj rozpoczęty test</button>' : ''}
          <button class="btn btn--big ${hasDraft ? 'btn--ghost' : ''}" data-action="start">${hasDraft ? 'Zacznij od nowa' : 'Rozpocznij test'}</button>
        </div>
      </section>`;
    root.querySelector('[data-action="start"]').onclick = () => {
      state = { subjectId, testId, answers: {}, index: 0, startedAt: Date.now(), phase: 'solve' };
      persist();
      remember();
      showSolve();
    };
    const resume = root.querySelector('[data-action="resume"]');
    if (resume) resume.onclick = () => { remember(); state = draft; state.phase === 'selfscore' ? showSelfScore() : showSolve(); };
  }

  // ---------- rozwiązywanie ----------
  function showSolve() {
    state.phase = 'solve';
    root.innerHTML = `
      <div class="testbar">
        <div class="testbar__progress"><div class="testbar__fill"></div></div>
        <div class="testbar__row">
          <span class="testbar__count"></span>
          <span class="testbar__time" aria-live="off"></span>
        </div>
        <div class="dots" role="navigation" aria-label="Lista zadań"></div>
      </div>
      <article class="card task" aria-live="polite"></article>
      <div class="nav-buttons">
        <button class="btn btn--ghost" data-action="prev">‹ Poprzednie</button>
        <button class="btn" data-action="next">Następne ›</button>
      </div>
      <div class="finish-area">
        <button class="btn btn--ghost btn--wide" data-action="finish">Zakończ test</button>
        <div class="confirm" hidden></div>
      </div>`;

    $('[data-action="prev"]', root).onclick = () => go(state.index - 1);
    $('[data-action="next"]', root).onclick = () => go(state.index + 1);
    $('[data-action="finish"]', root).onclick = askFinish;
    $('.dots', root).onclick = (e) => { const b = e.target.closest('[data-go]'); if (b) go(Number(b.dataset.go)); };

    const card = $('.task', root);
    bindTask(card, () => tasks[state.index], () => state.answers[tasks[state.index].id], (value, opt = {}) => {
      state.answers[tasks[state.index].id] = value;
      persist();
      if (!opt.soft) drawTask(); else drawChrome();
    });

    drawTask();
    startTimer();
  }

  function go(i) {
    if (i < 0 || i >= tasks.length) return;
    state.index = i;
    persist();
    drawTask();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function drawChrome() {
    const answered = tasks.filter((t) => !isEmpty(t, state.answers[t.id])).length;
    $('.testbar__fill', root).style.width = `${(answered / tasks.length) * 100}%`;
    $('.testbar__count', root).textContent = `Zadanie ${state.index + 1} z ${tasks.length} · odpowiedzi: ${answered}/${tasks.length}`;
    $('.dots', root).innerHTML = tasks.map((t, i) => `<button class="dotnav ${i === state.index ? 'is-current' : ''} ${isEmpty(t, state.answers[t.id]) ? '' : 'is-done'}"
      data-go="${i}" aria-label="Zadanie ${i + 1}${isEmpty(t, state.answers[t.id]) ? '' : ', z odpowiedzią'}" ${i === state.index ? 'aria-current="step"' : ''}>${i + 1}</button>`).join('');
    $('[data-action="prev"]', root).disabled = state.index === 0;
    const next = $('[data-action="next"]', root);
    next.disabled = state.index === tasks.length - 1;
  }

  function drawTask() {
    const task = tasks[state.index];
    const topic = data.topicById.get(task.topic);
    $('.task', root).innerHTML = taskMeta(task, state.index + 1, isMock ? '' : topic?.name, { exam: isMock }) + taskBody(task, state.answers[task.id]);
    drawChrome();
  }

  function askFinish() {
    const empty = tasks.filter((t) => isEmpty(t, state.answers[t.id])).length;
    const box = $('.confirm', root);
    box.hidden = false;
    box.innerHTML = `<p>${empty ? `Masz <b>${empty}</b> ${plural(empty, 'zadanie', 'zadania', 'zadań')} bez odpowiedzi. ` : ''}Czy na pewno zakończyć test?</p>
      <div class="row"><button class="btn" data-action="confirm">Tak, zakończ</button>
      <button class="btn btn--ghost" data-action="cancel">Wróć do zadań</button></div>`;
    $('[data-action="confirm"]', box).onclick = finishSolving;
    $('[data-action="cancel"]', box).onclick = () => { box.hidden = true; };
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function finishSolving() {
    stopTimer();
    // po powrocie do testu, którego czas minął, liczy się koniec limitu, a nie chwila powrotu
    state.solvedAt = test.timeLimitMinutes ? Math.min(Date.now(), state.startedAt + test.timeLimitMinutes * 60000) : Date.now();
    if (tasks.some((t) => t.type === 'open')) showSelfScore();
    else saveAndShow();
  }

  // ---------- samoocena zadań otwartych ----------
  function showSelfScore() {
    state.phase = 'selfscore';
    persist();
    const open = tasks.filter((t) => t.type === 'open');
    root.innerHTML = `
      <section class="card">
        <h1>Oceń zadania otwarte</h1>
        <p>Porównaj swoje rozwiązanie z rozwiązaniem wzorcowym i zaznacz spełnione kryteria. Zadania zamknięte komputer już sprawdził.</p>
      </section>
      ${open.map((t) => `<article class="card task" data-task="${esc(t.id)}">
        ${taskMeta(t, tasks.indexOf(t) + 1, data.topicById.get(t.topic)?.name)}
        ${taskBody(t, state.answers[t.id], { locked: true })}
        ${selfScoreHTML(t, state.answers[t.id])}
      </article>`).join('')}
      <button class="btn btn--big btn--wide" data-action="results">Pokaż wyniki i analizę</button>`;
    $('[data-action="results"]', root).onclick = () => {
      for (const t of open) {
        const el = root.querySelector(`[data-task="${t.id}"]`);
        state.answers[t.id] = { ...(state.answers[t.id] || {}), criteria: readCriteria(el, t) };
      }
      saveAndShow();
    };
  }

  // ---------- zapis ----------
  function saveAndShow() {
    const results = {};
    for (const t of tasks) results[t.id] = checkTask(t, state.answers[t.id]);
    const score = tasks.reduce((s, t) => s + results[t.id].points, 0);
    const percent = percentOf(score, totalPoints);
    const attempt = {
      id: newId(),
      subjectId,
      testId,
      testName: test.name,
      testType: test.type,
      mode: 'test',
      startedAt: state.startedAt,
      finishedAt: Date.now(),
      durationSec: Math.round(((state.solvedAt || Date.now()) - state.startedAt) / 1000),
      taskIds: test.taskIds,
      answers: state.answers,
      results,
      score,
      max: totalPoints,
      percent,
      passPercent: test.passPercent,
      passed: percent >= test.passPercent,
    };
    if (!saveAttempt(attempt)) toast('Nie udało się zapisać wyniku w przeglądarce.');
    clearDraft(subjectId, testId);
    state = null;
    navigate('/wynik/' + attempt.id);
  }

  // ---------- zegar ----------
  function startTimer() {
    stopTimer();
    const el = $('.testbar__time', root);
    const tick = () => {
      if (!state) return;
      const elapsed = (Date.now() - state.startedAt) / 1000;
      if (test.timeLimitMinutes) {
        const left = test.timeLimitMinutes * 60 - elapsed;
        el.innerHTML = `${icon('clock')} pozostało ${fmtTime(left)}`;
        el.classList.toggle('is-low', left < 600);
        if (left <= 0) { toast('Koniec czasu!'); finishSolving(); }
      } else {
        el.innerHTML = `${icon('clock')} ${fmtTime(elapsed)}`;
      }
    };
    timer = setInterval(tick, 1000); // przed tick(), bo tick może od razu zakończyć test i zatrzymać zegar
    tick();
  }
  function stopTimer() { if (timer) clearInterval(timer); timer = null; }

  showIntro();
  return stopTimer; // sprzątanie po wyjściu z ekranu
}
