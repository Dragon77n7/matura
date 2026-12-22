// Wyniki i analiza zakończonego testu (lub sesji ćwiczeń).
import { loadSubject } from '../core/data.js';
import { getAttempt, getAttempts } from '../core/storage.js';
import { analyzeAttempt, describeChange } from '../core/analysis.js';
import { STATUS_LABEL } from '../core/checker.js';
import { esc, rich, formatDate, plural } from '../ui/dom.js';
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
  const a = analyzeAttempt(attempt, {
    taskById: data.taskById,
    topics: data.topics,
    passPercent: attempt.passPercent ?? 30,
    history: isTest ? getAttempts(attempt.subjectId).filter((h) => h.testId === attempt.testId) : [],
  });

  const passBadge = a.passed
    ? `<span class="badge badge--ok"><span aria-hidden="true">✓</span> Próg ${a.passPercent}% osiągnięty</span>`
    : `<span class="badge badge--bad"><span aria-hidden="true">✗</span> Poniżej progu ${a.passPercent}%</span>`;

  const topicLinks = (list) => list.map((t) => `<li>
      <a href="#/cwicz/${esc(attempt.subjectId)}/${esc(t.id)}">${esc(t.name)}</a>
      <span class="level level--${t.level.key}">${t.percent}%</span>
    </li>`).join('');

  root.innerHTML = `
    <nav class="crumbs"><a href="#/">Start</a> › <a href="#/przedmiot/${esc(attempt.subjectId)}">${esc(data.subject.name)}</a> › wynik</nav>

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
      ${isTest ? `<p>${esc(describeChange(a.change))}</p>` : ''}
      ${a.skipped ? `<p class="muted">Bez odpowiedzi: ${a.skipped} ${plural(a.skipped, 'zadanie', 'zadania', 'zadań')}.</p>` : ''}
    </section>

    <section class="card recommend">
      <h2>Twój plan na teraz</h2>
      <p>${esc(a.recommendation.text)}</p>
      ${a.recommendation.repeat.length ? `<div class="plan">${a.recommendation.repeat.map((t, k) => `<div class="plan__row">
          <span class="plan__no">${k + 1}</span><span class="plan__name">${esc(t.name)}</span>
          <a class="btn btn--small" href="#/lekcja/${esc(attempt.subjectId)}/${esc(t.id)}">📖 Lekcja</a>
          <a class="btn btn--ghost btn--small" href="#/cwicz/${esc(attempt.subjectId)}/${esc(t.id)}">✏️ Zadania</a>
        </div>`).join('')}</div>` : ''}
    </section>

    <section class="card">
      <h2>Wyniki według działów</h2>
      ${topicBars(a.byTopic, a.passPercent)}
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
              ${taskMeta(t)}
              ${taskBody(t, attempt.answers[tid], { locked: true, reveal: t.type !== 'open' })}
              ${feedbackHTML(t, r)}
            </div>
          </details>`;
        }).join('')}
      </div>
    </section>

    <div class="row row--center">
      ${isTest ? `<a class="btn btn--ghost" href="#/test/${esc(attempt.subjectId)}/${esc(attempt.testId)}">Powtórz test</a>` : ''}
      <a class="btn btn--ghost" href="#/przedmiot/${esc(attempt.subjectId)}">Wróć do przedmiotu</a>
    </div>`;
}
