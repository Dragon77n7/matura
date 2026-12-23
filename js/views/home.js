// Ekran startowy: przedmioty, ostatni wynik, seria dni nauki.
import { loadSubjects, loadSubject } from '../core/data.js';
import { reviewQueue, dueNow } from '../core/review.js';
import { getAttempts, getStreak } from '../core/storage.js';
import { esc, formatDate, plural } from '../ui/dom.js';

export async function homeView(_params, root) {
  const subjects = await loadSubjects();
  const attempts = getAttempts().filter((a) => a.mode === 'test').sort((a, b) => b.finishedAt - a.finishedAt);
  const last = attempts[0];
  const streak = getStreak();
  // Zadania wczytujemy tylko wtedy, gdy jest już jakaś historia – pierwszy start strony pozostaje szybki.
  const SUBJECT = 'matematyka-podstawowa';
  const history = getAttempts(SUBJECT);
  const due = history.length ? dueNow(reviewQueue(history, (await loadSubject(SUBJECT)).taskById)).length : 0;

  root.innerHTML = `
    <section class="hero">
      <h1>Przygotuj się do matury <span class="accent">spokojnie i skutecznie</span></h1>
      <p class="lead">Rozwiąż test diagnozujący, zobacz, które działy już umiesz, a które trzeba powtórzyć.
        Każdy dział ma lekcję z teorią, wzorami i przykładami, a zadania mają wskazówki i rozwiązania krok po kroku. Formuła 2023.</p>
      <div class="hero__actions">
        <a class="btn btn--big" href="#/test/matematyka-podstawowa/diagnoza-2">Zacznij test diagnozujący</a>
        <a class="btn btn--ghost btn--big" href="#/przedmiot/matematyka-podstawowa">Lekcje i zadania</a>
        <a class="btn btn--ghost btn--big" href="#/wzory/matematyka-podstawowa">Wzory i definicje</a>
      </div>
    </section>

    ${due ? `<a class="card due-card" href="#/powtorki/${SUBJECT}">🔁 Powtórki na dziś: <b>${due} ${plural(due, 'zadanie', 'zadania', 'zadań')}</b> ›</a>` : ''}

    ${last || streak ? `<section class="stats">
      ${last ? `<a class="stat card" href="#/wynik/${esc(last.id)}">
        <span class="stat__label">Ostatni test</span>
        <span class="stat__value">${last.percent}%</span>
        <span class="stat__sub">${esc(formatDate(last.finishedAt, false))} · ${last.passed ? 'próg 30% osiągnięty' : 'poniżej progu 30%'}</span>
      </a>` : ''}
      <div class="stat card">
        <span class="stat__label">Seria nauki</span>
        <span class="stat__value">${streak} ${plural(streak, 'dzień', 'dni', 'dni')}</span>
        <span class="stat__sub">${streak ? 'Ucz się codziennie choć 15 minut!' : 'Rozwiąż dziś coś, by zacząć serię.'}</span>
      </div>
    </section>` : ''}

    <section>
      <h2>Przedmioty</h2>
      <div class="grid">
        ${subjects.map((s) => `
          <${s.available ? `a href="#/przedmiot/${esc(s.id)}"` : 'div aria-disabled="true"'} class="subject card ${s.available ? '' : 'subject--soon'}">
            <span class="subject__icon" aria-hidden="true">${esc(s.icon)}</span>
            <span class="subject__name">${esc(s.name)}</span>
            <span class="subject__level">poziom ${esc(s.level)}</span>
            <span class="subject__desc">${esc(s.description)}</span>
            ${s.available ? '' : '<span class="chip">wkrótce</span>'}
          </${s.available ? 'a' : 'div'}>`).join('')}
      </div>
    </section>

    <section class="card note">
      <h2>Ćwicz też na prawdziwych arkuszach</h2>
      <p>Zadania w MaturaPro są autorskie, napisane w stylu matury. Oficjalne arkusze i zasady oceniania z poprzednich lat
      znajdziesz na stronie CKE.</p>
      <a class="btn btn--ghost" href="#/arkusze">Arkusze CKE – linki</a>
    </section>`;
}
