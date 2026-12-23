// Ekran przedmiotu: testy, ćwiczenia według działów, historia.
import { loadSubject } from '../core/data.js';
import { getAttempts, getReadLessons } from '../core/storage.js';
import { topicMastery } from '../core/plan.js';
import { reviewQueue, dueNow } from '../core/review.js';
import { esc, formatDate, plural } from '../ui/dom.js';

export async function subjectView({ subject: subjectId }, root) {
  const data = await loadSubject(subjectId);
  const attempts = getAttempts(subjectId).filter((a) => a.finishedAt);
  const tests = attempts.filter((a) => a.mode === 'test').sort((a, b) => b.finishedAt - a.finishedAt);
  const latest = topicMastery(attempts, data.taskById);
  const read = getReadLessons(subjectId);
  const queue = reviewQueue(attempts, data.taskById);
  const due = dueNow(queue).length;

  const topicRows = data.topics.map((t) => {
    const n = data.tasks.filter((k) => k.topic === t.id).length;
    const r = latest.get(t.id);
    return `<div class="topic card">
      <span class="topic__name">${esc(t.name)}</span>
      <span class="topic__count">${n} ${plural(n, 'zadanie', 'zadania', 'zadań')}${read.has(t.id) ? ' · lekcja przeczytana ✓' : ''}</span>
      ${r ? `<span class="level level--${r.level.key}">${r.percent}% · ${esc(r.level.label)}</span>` : '<span class="level">jeszcze nie ćwiczono</span>'}
      <span class="topic__actions">
        <a class="btn btn--small" href="#/lekcja/${esc(subjectId)}/${esc(t.id)}">📖 Lekcja</a>
        <a class="btn btn--ghost btn--small" href="#/cwicz/${esc(subjectId)}/${esc(t.id)}">✏️ Zadania</a>
      </span>
    </div>`;
  }).join('');

  root.innerHTML = `
    <nav class="crumbs"><a href="#/">Start</a> › ${esc(data.subject.name)}</nav>
    <h1>${esc(data.subject.name)} <span class="muted">– poziom ${esc(data.subject.level)}</span></h1>

    <section>
      <h2>Testy i próbne matury</h2>
      <div class="grid">
        ${data.tests.map((t) => `<div class="card test-card">
          <h3>${esc(t.name)}</h3>
          <p>${esc(t.description)}</p>
          <p class="muted small">${t.taskIds.length} ${plural(t.taskIds.length, 'zadanie', 'zadania', 'zadań')} · ${t.timeLimitMinutes ? `${t.timeLimitMinutes} min` : 'bez limitu czasu'} · próg ${t.passPercent}%</p>
          <a class="btn" href="#/test/${esc(subjectId)}/${esc(t.id)}">Rozpocznij</a>
        </div>`).join('')}
      </div>
    </section>

    <section class="card review-card">
      <h2>Powtórki</h2>
      <p>${due ? `Na dziś czeka <b>${due}</b> ${plural(due, 'zadanie', 'zadania', 'zadań')}, w których wcześniej był błąd.`
        : queue.length ? 'Na dziś wszystko powtórzone. Zadania wrócą w kolejnych dniach.' : 'Zadania, w których zrobisz błąd, wrócą tu po 1, 3, 7, 14 i 30 dniach.'}</p>
      <a class="btn ${due ? '' : 'btn--ghost'}" href="#/powtorki/${esc(subjectId)}">${due ? 'Zacznij powtórki' : 'Zobacz powtórki'}</a>
    </section>

    <section>
      <h2>Nauka według działów</h2>
      <p class="muted">Każdy dział ma <b>lekcję</b> (definicje, wzory, przykłady krok po kroku, typowe pułapki)
        i <b>zadania</b> z natychmiastowym sprawdzaniem i wskazówkami. Najlepiej: najpierw lekcja, potem zadania.</p>
      <p><a class="btn btn--ghost" href="#/wzory/${esc(subjectId)}">∑ Wszystkie wzory i definicje</a></p>
      <div class="topics">${topicRows}</div>
    </section>

    <section>
      <h2>Historia testów</h2>
      ${tests.length ? `<table class="table">
        <thead><tr><th>Test</th><th>Wynik</th><th></th></tr></thead>
        <tbody>${tests.map((a) => `<tr>
          <td>${esc(a.testName || 'Test')}<br><span class="muted small">${esc(formatDate(a.finishedAt))}</span></td>
          <td>${a.score}/${a.max} pkt · <b>${a.percent}%</b></td>
          <td><a href="#/wynik/${esc(a.id)}">analiza ›</a></td>
        </tr>`).join('')}</tbody>
      </table>` : '<p class="muted">Nie masz jeszcze żadnego testu. Zacznij od testu diagnozującego.</p>'}
    </section>`;
}
