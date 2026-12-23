// Wyniki i analiza zakończonego testu (lub sesji ćwiczeń).
import { loadSubject, loadLesson } from '../core/data.js';
import { getAttempt, getAttempts } from '../core/storage.js';
import { analyzeAttempt, describeChange, describeDifficulty } from '../core/analysis.js';
import { buildPlan, mistakeKinds } from '../core/plan.js';
import { MISTAKE_ADVICE } from '../core/mistakes.js';
import { STATUS_LABEL } from '../core/checker.js';
import { esc, rich, formatDate, plural } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { crumbs, LINKS } from '../ui/nav.js';
import { topicBars, progressLine } from '../ui/charts.js';
import { taskMeta, taskBody, feedbackHTML } from '../ui/task-view.js';

const minutes = (sec) => {
  if (sec < 60) return 'mniej niż minuta';
  const m = Math.round(sec / 60);
  return `${m} ${plural(m, 'minuta', 'minuty', 'minut')}`;
};

export async function resultsView({ id }, root) {
  const attempt = getAttempt(id);
  if (!attempt) throw new Error('Nie znaleziono tego wyniku. Może dane przeglądarki zostały wyczyszczone?');
  const data = await loadSubject(attempt.subjectId);
  const isTest = attempt.mode === 'test';
  const all = getAttempts(attempt.subjectId);
  const a = analyzeAttempt(attempt, {
    taskById: data.taskById,
    topics: data.topics,
    passPercent: attempt.passPercent ?? 30,
    // Próbne matury mają tę samą budowę, więc porównujemy je także między sobą.
    history: isTest ? all.filter((h) => h.testId === attempt.testId || (attempt.testType === 'mock' && h.testType === 'mock')) : [],
  });
  const testExists = data.tests.some((t) => t.id === attempt.testId);

  // Plan: sekcje lekcji (z tytułami) i numery zadań. Bez działów poniżej 80% bierzemy te, w których uciekły jakieś punkty.
  const repeat = a.recommendation.repeat.length ? a.recommendation.repeat : a.byTopic.filter((t) => t.score < t.max).slice(0, 2);
  const plan = await Promise.all(buildPlan(attempt, { repeat, tasks: data.tasks, taskById: data.taskById, history: all }).map(async (p) => {
    const lesson = await loadLesson(data.subject, p.topic.id);
    return { ...p, sections: p.sections.map((id) => ({ id, title: lesson?.sections.find((x) => x.id === id)?.title })).filter((x) => x.title) };
  }));
  const planHTML = plan.map((p, k) => {
    const lesson = `#/lekcja/${esc(attempt.subjectId)}/${esc(p.topic.id)}`;
    const practice = `#/cwicz/${esc(attempt.subjectId)}/${esc(p.topic.id)}`;
    return `<div class="plan__row">
      <span class="plan__no">${k + 1}</span><span class="plan__name">${esc(p.topic.name)} <span class="level level--${p.topic.level.key}">${p.topic.percent}%</span></span>
      <div class="plan__steps">
        <p>Powtórz lekcję${p.sections.length ? `, ${p.sections.length === 1 ? 'sekcja' : 'sekcje'}: ${p.sections.map((x) => `<a href="${lesson}/${esc(x.id)}">${rich(x.title)}</a>`).join(' · ')}` : ''}.</p>
        ${p.tasks.length ? `<p>Potem zrób zadania: <b>${p.tasks.map((t) => t.no).join(', ')}</b>.</p>` : '<p>Wszystkie zadania z tego działu masz już zrobione dobrze – zostały powtórki.</p>'}
        <a class="btn btn--small" href="${lesson}${p.sections[0] ? `/${esc(p.sections[0].id)}` : ''}">${icon('book')} Lekcja</a>
        <a class="btn btn--ghost btn--small" href="${practice}${p.tasks.length ? `/${p.tasks.map((t) => t.no).join('-')}` : ''}">${icon('pencil')} Zadania</a>
      </div>
    </div>`;
  }).join('');

  // Rodzaje błędów z całej dotychczasowej nauki (do chwili zakończenia tego testu).
  const kinds = mistakeKinds(all.filter((h) => h.finishedAt <= attempt.finishedAt), data.taskById, data.topics).filter((k) => k.count >= 2).slice(0, 3);
  const inExam = (t) => t.score + '/' + t.max + ' pkt';

  const passBadge = a.passed
    ? `<span class="badge badge--ok"><span aria-hidden="true">✓</span> Próg ${a.passPercent}% osiągnięty</span>`
    : `<span class="badge badge--bad"><span aria-hidden="true">✗</span> Poniżej progu ${a.passPercent}%</span>`;

  const topicLinks = (list) => list.map((t) => `<li>
      <a href="#/cwicz/${esc(attempt.subjectId)}/${esc(t.id)}">${esc(t.name)}</a>
      <span class="level level--${t.level.key}">${t.percent}%</span>
    </li>`).join('');

  root.innerHTML = `
    ${crumbs(['Testy', LINKS.tests], ['Historia', LINKS.history], ['Wynik'])}

    <section class="card result-head">
      <h1>${esc(attempt.testName)}</h1>
      <p class="muted">${esc(formatDate(attempt.finishedAt))}${attempt.durationSec ? ' · czas: ' + minutes(attempt.durationSec) : ''}</p>
      <div class="score">
        <div class="score__big">${a.percent}%</div>
        <div class="score__side">
          <div class="score__pts">${a.score} / ${a.max} pkt</div>
          ${isTest ? passBadge : ''}
        </div>
      </div>
      ${attempt.testType === 'mock' ? `<p>${a.byForm.map((f) => `Zadania ${f.name}: <b>${inExam(f)}</b>`).join(' · ')}</p>` : ''}
      ${isTest ? `<p>${esc(describeChange(a.change))}</p>` : ''}
      ${a.skipped ? `<p class="muted">Bez odpowiedzi: ${a.skipped} ${plural(a.skipped, 'zadanie', 'zadania', 'zadań')}.</p>` : ''}
    </section>

    <section class="card recommend">
      <h2>Twój plan na teraz</h2>
      <p>${esc(a.recommendation.text)}</p>
      ${plan.length ? `<div class="plan">${planHTML}</div>` : ''}
      <p class="muted small">Zadania, w których był błąd, wrócą same w <a href="#/powtorki/${esc(attempt.subjectId)}">powtórkach</a>, od jutra.</p>
    </section>

    <section class="card">
      <h2>Wyniki według działów</h2>
      ${topicBars(a.byTopic, a.passPercent)}
    </section>

    <section class="card by-difficulty">
      <h2>Wyniki według trudności</h2>
      <p>${esc(describeDifficulty(a.byDifficulty))}</p>
      ${topicBars(a.byDifficulty, a.passPercent, 'Trudność')}
    </section>

    <div class="grid grid--2">
      <section class="card">
        <h2>Najmocniejsze strony</h2>
        ${a.strongest.length ? `<ul class="topic-list">${topicLinks(a.strongest)}</ul>` : '<p class="muted">Jeszcze żaden dział nie przekroczył 80%. Będzie lepiej!</p>'}
      </section>
      <section class="card">
        <h2>Do poprawy</h2>
        ${a.weakest.length ? `<ul class="topic-list">${topicLinks(a.weakest)}</ul>` : '<p class="muted">Brak – wszystko powyżej 80%.</p>'}
      </section>
    </div>

    ${kinds.length ? `<section class="card kinds">
      <h2>Błędy, które się powtarzają</h2>
      <p class="muted small">Z testów i ćwiczeń razem, w zadaniach sprawdzanych przez komputer.</p>
      <ul class="mistakes">${kinds.map((k) => `<li><b>${esc(k.label)}</b> – ${k.count} ${plural(k.count, 'zadanie', 'zadania', 'zadań')} <span class="muted small">(${esc(k.topics.join(', '))})</span><br>${esc(MISTAKE_ADVICE[k.kind])}</li>`).join('')}</ul>
    </section>` : ''}

    <section class="card">
      <h2>Typowe błędy w tym teście</h2>
      ${a.mistakes.length ? `<ul class="mistakes">${a.mistakes.map((m) => `<li><span class="muted small">${esc(m.topic)}</span><br>${rich(m.text)}</li>`).join('')}</ul>`
        : '<p class="muted">Nie wykryto typowych błędów. Sprawdź jednak rozwiązania zadań, za które nie ma pełnych punktów.</p>'}
    </section>

    ${isTest ? `<section class="card">
      <h2>Postęp w czasie</h2>
      ${progressLine(a.progress, { passPercent: a.passPercent, currentId: attempt.id })}
    </section>` : ''}

    <section class="card">
      <h2>Przegląd zadań</h2>
      <div class="review">
        ${attempt.taskIds.map((tid, i) => {
          const t = data.taskById.get(tid);
          const r = attempt.results[tid];
          if (!t || !r) return '';
          const cls = { correct: 'ok', partial: 'mid', unreadable: 'mid' }[r.status] || 'bad';
          return `<details class="review__item">
            <summary><span class="dot-status dot-status--${cls}" aria-hidden="true"></span>
              Zadanie ${i + 1} · ${esc(data.topicById.get(t.topic)?.short || '')} · <b>${r.points}/${r.max} pkt</b> · ${STATUS_LABEL[r.status]}</summary>
            <div class="task task--review">
              ${taskMeta(t, 0, data.topicById.get(t.topic)?.name)}
              ${taskBody(t, attempt.answers[tid], { locked: true, reveal: t.type !== 'open' })}
              ${feedbackHTML(t, r, { lessonBase: `#/lekcja/${attempt.subjectId}` })}
            </div>
          </details>`;
        }).join('')}
      </div>
    </section>

    <div class="row row--center">
      ${isTest && testExists ? `<a class="btn btn--ghost" href="#/test/${esc(attempt.subjectId)}/${esc(attempt.testId)}">Powtórz test</a>` : ''}
      <a class="btn btn--ghost" href="${LINKS.tests}">Wróć do testów</a>
    </div>`;
}
