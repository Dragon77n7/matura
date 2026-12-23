// Rozwiązanie „które uczy”: wspólny wygląd dla zadań i przykładów w lekcjach.
// Wszystkie pola poza steps są opcjonalne, więc zadania w starszym, krótszym formacie nadal działają.
import { esc, rich } from './dom.js';
import { icon } from './icons.js';
import { graphSVG } from './graph.js';
import { LETTERS } from '../core/checker.js';

/** Kroki rozwiązania. Krok to zwykły tekst albo { text, why } – co robimy i DLACZEGO wolno / warto to zrobić. */
export function stepsHTML(steps = []) {
  return `<ol class="steps">${steps.map((s) => (typeof s === 'string'
    ? `<li>${rich(s)}</li>`
    : `<li>${rich(s.text)}${s.why ? `<div class="why"><b>Dlaczego?</b> ${rich(s.why)}</div>` : ''}</li>`)).join('')}</ol>`;
}

/** Ramka z tytułem (np. „Typowy błąd”). */
const box = (kind, title, html) => `<div class="sol-box sol-box--${kind}"><p class="sol-box__title">${title}</p>${html}</div>`;

/** Wyjaśnienie każdej złej odpowiedzi, każdego zdania P/F albo każdej pary. */
function answersExplained(task) {
  const list = (title, rows) => `<div class="sol-answers"><p class="sol-box__title">${title}</p><ul>${rows.join('')}</ul></div>`;
  if (task.type === 'single' && task.mistakes) {
    const rows = task.options.map((_, i) => (task.mistakes[i] ? `<li><b>${LETTERS[i]}</b> – ${rich(task.mistakes[i])}</li>` : '')).filter(Boolean);
    return rows.length ? list('Dlaczego pozostałe odpowiedzi są złe?', rows) : '';
  }
  if (task.type === 'truefalse' && task.statements.some((s) => s.why)) {
    return list('Zdanie po zdaniu', task.statements.map((s, i) => `<li><b>${i + 1}. ${s.answer ? 'Prawda' : 'Fałsz'}</b> – ${rich(s.why)}</li>`));
  }
  if (task.type === 'matching' && task.why) {
    return list('Para po parze', task.why.map((w, i) => `<li><b>${i + 1} → ${LETTERS[task.answer[i]]}</b> – ${rich(w)}</li>`));
  }
  if (task.type === 'short' && task.idea && task.mistakes?.length) {
    return list('Skąd biorą się złe wyniki?', task.mistakes.map((m) => `<li><b>${esc(m.value.replace('-', '−'))}</b> – ${rich(m.text)}</li>`));
  }
  return '';
}

/** Całe rozwiązanie: idea → rysunek → kroki → wynik → błędy → inny sposób → sprawdzenie. */
export function solutionBody(task) {
  return `
    ${task.idea ? box('idea', `${icon('search')} Co tu się dzieje?`, `<p>${rich(task.idea)}</p>`) : ''}
    ${task.solutionGraph ? graphSVG(task.solutionGraph) : ''}
    ${stepsHTML(task.steps)}
    <p class="solution__final"><b>${task.idea ? 'Odpowiedź' : 'Podsumowanie'}:</b> ${rich(task.solution)}</p>
    ${answersExplained(task)}
    ${task.trap ? box('trap', `${icon('warning')} Typowy błąd w tym zadaniu`, `<p>${rich(task.trap)}</p>`) : ''}
    ${task.alt ? `<details class="sol-alt"><summary>Inny sposób: ${rich(task.alt.title)}</summary>${stepsHTML(task.alt.steps)}</details>` : ''}
    ${task.verify ? box('verify', `${icon('check')} Sprawdź się`, `<p>${rich(task.verify)}</p>`) : ''}`;
}
