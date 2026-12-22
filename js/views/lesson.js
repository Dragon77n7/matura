// Lekcje powtórkowe (teoria, definicje, wzory, przykłady, pułapki)
// oraz strona „Wzory i definicje” zbierająca wzory ze wszystkich lekcji.
import { loadSubject, loadLesson, loadLessons } from '../core/data.js';
import { markLessonRead, getReadLessons } from '../core/storage.js';
import { esc, rich, blocks, $, $$, plural } from '../ui/dom.js';

/** Wzór w osobnym wierszu (pole „formula” w pliku lekcji jest zapisane bez znaków $). */
const display = (latex) => rich(`$$${latex}$$`);

/** Etykiety rodzajów sekcji (pokazywane nad tytułem). */
const KIND = {
  definition: 'Definicja',
  formulas: 'Wzory',
  example: 'Przykład',
  traps: 'Uwaga',
  summary: 'Podsumowanie',
  table: 'Tabela',
  text: 'Teoria',
};

/** Tabela z sekcji typu „table” (np. wartości funkcji trygonometrycznych) z opcjonalną notatką. */
function tableHTML(s) {
  return `<div class="table-wrap"><table class="table table--center">
      <thead><tr>${s.head.map((h) => `<th>${rich(h)}</th>`).join('')}</tr></thead>
      <tbody>${s.rows.map((r) => `<tr>${r.map((c, i) => (i === 0 ? `<th>${rich(c)}</th>` : `<td>${rich(c)}</td>`)).join('')}</tr>`).join('')}</tbody>
    </table></div>
    ${s.note ? `<p class="formula__note">${rich(s.note)}</p>` : ''}`;
}

/** HTML jednej sekcji lekcji – każdy typ sekcji ma swój wygląd. */
export function sectionHTML(s, index) {
  const head = `<p class="kind kind--${esc(s.type)}">${KIND[s.type] || ''}</p><h2 id="sekcja-${index}">${rich(s.title)}</h2>`;
  switch (s.type) {
    case 'definition':
      return `<section class="card lesson-sec lesson-sec--definition">${head}
        ${s.term ? `<p class="def-term">${rich(s.term)}</p>` : ''}${blocks(s.body)}</section>`;
    case 'formulas':
      return `<section class="card lesson-sec">${head}
        <div class="formulas">${s.items.map((f) => `<div class="formula">
          <p class="formula__name">${rich(f.name)}</p>
          <div class="formula__tex">${display(f.formula)}</div>
          ${f.note ? `<p class="formula__note">${rich(f.note)}</p>` : ''}
        </div>`).join('')}</div></section>`;
    case 'table':
      return `<section class="card lesson-sec">${head}${tableHTML(s)}</section>`;
    case 'example':
      return `<section class="card lesson-sec lesson-sec--example">${head}
        <div class="example__problem">${rich(s.problem)}</div>
        <details class="example__solution">
          <summary>Pokaż rozwiązanie krok po kroku</summary>
          <ol class="steps">${s.steps.map((st) => `<li>${rich(st)}</li>`).join('')}</ol>
          <p class="example__answer"><b>Odpowiedź:</b> ${rich(s.answer)}</p>
        </details>
        <p class="muted small">Spróbuj najpierw rozwiązać samodzielnie, dopiero potem otwórz rozwiązanie.</p></section>`;
    case 'traps':
      return `<section class="card lesson-sec lesson-sec--traps">${head}
        <ul class="traps">${s.items.map((t) => `<li>${rich(t)}</li>`).join('')}</ul></section>`;
    case 'summary':
      return `<section class="card lesson-sec lesson-sec--summary">${head}
        <ul class="summary-list">${s.items.map((t) => `<li>${rich(t)}</li>`).join('')}</ul></section>`;
    default: // 'text'
      return `<section class="card lesson-sec">${head}${blocks(s.body)}</section>`;
  }
}

// ---------------------------------------------------------------- ekran lekcji

export async function lessonView({ subject: subjectId, topic: topicId }, root) {
  const data = await loadSubject(subjectId);
  const topic = data.topicById.get(topicId);
  if (!topic) throw new Error('Nie znaleziono działu.');
  const lesson = await loadLesson(data.subject, topicId);
  if (!lesson) throw new Error('Ten dział nie ma jeszcze lekcji.');
  markLessonRead(subjectId, topicId);

  const i = data.topics.indexOf(topic);
  const prev = data.topics[i - 1];
  const next = data.topics[i + 1];
  const taskCount = data.tasks.filter((t) => t.topic === topicId).length;

  root.innerHTML = `
    <nav class="crumbs"><a href="#/">Start</a> › <a href="#/przedmiot/${esc(subjectId)}">${esc(data.subject.name)}</a> › lekcja</nav>
    <header class="lesson-head">
      <p class="kind">Lekcja ${i + 1} z ${data.topics.length} · ok. ${lesson.minutes} min czytania</p>
      <h1>${esc(lesson.title)}</h1>
      <p class="lead">${rich(lesson.intro)}</p>
    </header>

    <nav class="card toc" aria-label="Spis treści lekcji">
      <p class="toc__title">W tej lekcji:</p>
      <ol>${lesson.sections.map((s, k) => `<li><button type="button" class="link-btn" data-goto="${k}">${rich(s.title)}</button></li>`).join('')}</ol>
    </nav>

    ${lesson.sections.map(sectionHTML).join('')}

    <section class="card lesson-end">
      <h2>Sprawdź, czy rozumiesz</h2>
      <p>W tym dziale jest ${taskCount} ${plural(taskCount, 'zadanie', 'zadania', 'zadań')} ze wskazówkami i rozwiązaniami.</p>
      <div class="row">
        <a class="btn" href="#/cwicz/${esc(subjectId)}/${esc(topicId)}">Rozwiąż zadania z tego działu</a>
        <a class="btn btn--ghost" href="#/wzory/${esc(subjectId)}">Wszystkie wzory i definicje</a>
      </div>
    </section>

    <nav class="lesson-nav" aria-label="Inne lekcje">
      ${prev ? `<a class="btn btn--ghost" href="#/lekcja/${esc(subjectId)}/${esc(prev.id)}">‹ ${esc(prev.short)}</a>` : '<span></span>'}
      ${next ? `<a class="btn btn--ghost" href="#/lekcja/${esc(subjectId)}/${esc(next.id)}">${esc(next.short)} ›</a>` : '<span></span>'}
    </nav>`;

  // Spis treści: przewijanie do sekcji (zwykłe linki „#…” zmieniałyby ekran).
  for (const b of $$('[data-goto]', root)) {
    b.onclick = () => document.getElementById('sekcja-' + b.dataset.goto)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

// ---------------------------------------------------------------- wzory i definicje

export async function formulasView({ subject: subjectId }, root) {
  const data = await loadSubject(subjectId);
  const lessons = await loadLessons(data.subject, data.topics);

  // Zbieramy wszystkie wzory, definicje i tabele z lekcji – jedna „karta wzorów”.
  const groups = lessons.map((l) => {
    const items = [];
    for (const s of l.sections) {
      if (s.type === 'formulas') for (const f of s.items) items.push({ kind: 'wzór', name: f.name, html: display(f.formula) + (f.note ? `<p class="formula__note">${rich(f.note)}</p>` : ''), text: `${f.name} ${f.note || ''}` });
      if (s.type === 'definition') items.push({ kind: 'definicja', name: s.term || s.title, html: blocks(s.body), text: `${s.term || ''} ${s.title} ${s.body}` });
      if (s.type === 'table') items.push({ kind: 'tabela', name: s.title, html: tableHTML(s), text: s.title });
    }
    return { topic: l.topic, title: l.title, items };
  });

  root.innerHTML = `
    <nav class="crumbs"><a href="#/">Start</a> › <a href="#/przedmiot/${esc(subjectId)}">${esc(data.subject.name)}</a> › wzory</nav>
    <h1>Wzory i definicje</h1>
    <p class="lead">Wszystkie wzory i definicje z lekcji w jednym miejscu. Na maturze dostaniesz broszurę CKE
      „Wybrane wzory matematyczne” – warto wcześniej wiedzieć, co w niej jest i jak z niej korzystać.</p>
    <div class="search">
      <label for="szukaj" class="short__label">Szukaj wzoru lub pojęcia</label>
      <input id="szukaj" class="input" type="search" placeholder="np. delta, pole trapezu, mediana…" autocomplete="off">
    </div>
    <p class="muted small search__info" aria-live="polite"></p>
    ${groups.map((g) => `<section class="card formula-group" data-group>
      <h2>${esc(g.title)}</h2>
      <div class="formulas">${g.items.map((it) => `<div class="formula" data-text="${esc((it.text + ' ' + g.title).toLowerCase())}">
        <p class="formula__name"><span class="chip">${it.kind}</span> ${rich(it.name)}</p>
        <div class="formula__tex">${it.html}</div>
      </div>`).join('')}</div>
      <p class="small"><a href="#/lekcja/${esc(subjectId)}/${esc(g.topic)}">Pełna lekcja: ${esc(g.title)} ›</a></p>
    </section>`).join('')}`;

  // Wyszukiwanie: ukrywa wzory, które nie pasują do wpisanego tekstu.
  const input = $('#szukaj', root);
  const info = $('.search__info', root);
  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    let shown = 0;
    for (const g of $$('[data-group]', root)) {
      let any = false;
      for (const f of $$('.formula', g)) {
        const hit = !q || f.dataset.text.includes(q);
        f.hidden = !hit;
        if (hit) { any = true; shown++; }
      }
      g.hidden = !any;
    }
    info.textContent = q ? (shown ? `Znaleziono: ${shown}` : 'Nic nie znaleziono – spróbuj innego słowa.') : '';
  });
}
