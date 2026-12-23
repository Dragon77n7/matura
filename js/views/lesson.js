// Lekcje powtórkowe (teoria, definicje, wzory, przykłady, pułapki)
// oraz strona „Wzory i definicje” zbierająca wzory ze wszystkich lekcji.
import { loadSubject, loadLesson, loadLessons } from '../core/data.js';
import { markLessonRead, setLast } from '../core/storage.js';
import { esc, rich, blocks, $, $$, plural } from '../ui/dom.js';
import { crumbs, LINKS } from '../ui/nav.js';
import { graphSVG } from '../ui/graph.js';
import { icon } from '../ui/icons.js';
import { stepsHTML } from '../ui/solution.js';
import { EXTRA_CHIP } from '../ui/task-view.js';
import { widgetHTML, bindWidgets } from '../ui/widgets.js';
import { LETTERS } from '../core/checker.js';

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
  widget: 'Sprawdź na wykresie',
  quiz: 'Mini-sprawdzian',
  exam: 'Na maturze',
};
const LEVEL = ['', 'łatwy', 'średni', 'maturalny – trudny'];

/** Mini-sprawdzian: pytania z odpowiedziami do kliknięcia (sprawdzanie: bindQuizzes). */
function quizHTML(s, index) {
  return s.items.map((it, q) => `<div class="quiz__item" data-quiz="${index}" data-question="${q}">
      <div><b>${q + 1}.</b> ${rich(it.question)}</div>
      <div class="options">${it.options.map((o, i) => `<button type="button" class="option" data-pick="${i}">
        <span class="option__letter">${LETTERS[i]}</span><span class="option__text">${rich(o)}</span></button>`).join('')}</div>
      <div class="quiz__why" role="status"></div>
    </div>`).join('');
}

/** Kliknięcie odpowiedzi od razu pokazuje, czy jest dobra i dlaczego. Złą można poprawić. */
function bindQuizzes(root, lesson) {
  root.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-pick]');
    if (!btn) return;
    const box = btn.closest('[data-quiz]');
    const item = lesson.sections[Number(box.dataset.quiz)].items[Number(box.dataset.question)];
    const i = Number(btn.dataset.pick);
    const good = i === item.answer;
    btn.classList.add(good ? 'is-correct' : 'is-wrong');
    if (good) for (const b of $$('[data-pick]', box)) b.disabled = true;
    else btn.disabled = true;
    $('.quiz__why', box).innerHTML = `<b>${good ? '✓ Dobrze!' : '✗ Jeszcze nie.'}</b> ${rich(item.why[i])}`;
  });
}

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
  const head = `<p class="kind kind--${esc(s.type)}">${KIND[s.type] || ''}</p><h2 id="sekcja-${index}">${rich(s.title)}</h2>${s.extra ? `<p>${EXTRA_CHIP}</p>` : ''}`;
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
        ${s.level ? `<p><span class="chip chip--diff${s.level}">${LEVEL[s.level]}</span></p>` : ''}
        <div class="example__problem">${rich(s.problem)}</div>
        ${s.problemGraph ? graphSVG(s.problemGraph) : ''}
        <details class="example__solution">
          <summary>Pokaż rozwiązanie krok po kroku</summary>
          ${s.idea ? `<p><b>Pomysł:</b> ${rich(s.idea)}</p>` : ''}
          ${s.graph ? graphSVG(s.graph) : ''}
          ${stepsHTML(s.steps)}
          <p class="example__answer"><b>Odpowiedź:</b> ${rich(s.answer)}</p>
        </details>
        <p class="muted small">Spróbuj najpierw rozwiązać samodzielnie, dopiero potem otwórz rozwiązanie.</p></section>`;
    case 'traps':
      return `<section class="card lesson-sec lesson-sec--traps">${head}
        <ul class="traps">${s.items.map((t) => `<li>${icon('warning')}${rich(t)}</li>`).join('')}</ul></section>`;
    case 'summary':
      return `<section class="card lesson-sec lesson-sec--summary">${head}
        <ul class="summary-list">${s.items.map((t) => `<li>${rich(t)}</li>`).join('')}</ul></section>`;
    case 'widget':
      return `<section class="card lesson-sec">${head}${blocks(s.body)}${widgetHTML(s.widget)}</section>`;
    case 'quiz':
      return `<section class="card lesson-sec lesson-sec--quiz">${head}${quizHTML(s, index)}</section>`;
    case 'exam':
      return `<section class="card lesson-sec lesson-sec--exam">${head}${blocks(s.body)}</section>`;
    default: // 'text' – opcjonalnie z wykresem i tekstem pod nim
      return `<section class="card lesson-sec">${head}${blocks(s.body)}${s.graph ? graphSVG(s.graph) : ''}${s.after ? blocks(s.after) : ''}</section>`;
  }
}

// ---------------------------------------------------------------- ekran lekcji

export async function lessonView({ subject: subjectId, topic: topicId, section: sectionId }, root) {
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
    ${crumbs(['Nauka', LINKS.learn], ['Lekcja'])}
    <header class="lesson-head">
      <p class="kind">Lekcja ${i + 1} z ${data.topics.length} · ok. ${lesson.minutes} min czytania</p>
      <h1>${esc(lesson.title)}</h1>
      <p class="lead">${rich(lesson.intro)}</p>
    </header>

    <nav class="card toc" aria-label="Spis treści lekcji">
      <p class="toc__title">W tej lekcji:</p>
      <ol>${lesson.sections.map((s, k) => (s.type === 'quiz' ? '' : `<li><button type="button" class="link-btn" data-goto="${k}">${rich(s.title)}</button></li>`)).join('')}</ol>
    </nav>

    <div class="lesson">${lesson.sections.map(sectionHTML).join('')}</div>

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

  bindWidgets(root);
  bindQuizzes($('.lesson', root), lesson);

  // Adres z nazwą sekcji (np. z rozwiązania zadania) – przewiń do niej, gdy router skończy rysować ekran.
  const at = lesson.sections.findIndex((s) => s.id && s.id === sectionId);
  if (at >= 0) setTimeout(() => document.getElementById('sekcja-' + at)?.scrollIntoView({ block: 'start' }), 50);

  // Zapamiętuj miejsce czytania dla karty „Kontynuuj”: ostatnią sekcję z własnym id, która jest już na ekranie.
  const base = `#/lekcja/${subjectId}/${topicId}`;
  let saved = null;
  const remember = (path) => { if (path !== saved) { saved = path; setLast({ kind: 'lesson', topicId, path }); } };
  remember(at >= 0 ? `${base}/${sectionId}` : base);
  let wait = null;
  const onScroll = () => {
    clearTimeout(wait);
    wait = setTimeout(() => {
      const seen = lesson.sections.filter((s, k) => s.id && document.getElementById('sekcja-' + k)?.getBoundingClientRect().top < window.innerHeight / 2);
      remember(seen.length ? `${base}/${seen.at(-1).id}` : base);
    }, 300);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  return () => { clearTimeout(wait); window.removeEventListener('scroll', onScroll); }; // sprzątanie po wyjściu z lekcji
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
    ${crumbs(['Wzory'])}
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
