// Rysowanie zadania (treść + pola odpowiedzi) i informacji zwrotnej.
// Używane na ekranie testu, ćwiczeń i w przeglądzie wyników.
import { esc, rich, $, $$, pts } from './dom.js';
import { LETTERS, STATUS_LABEL } from '../core/checker.js';
import { evaluate, splitValues } from '../core/answer-parser.js';

const TYPE_LABEL = {
  single: 'Zadanie zamknięte',
  truefalse: 'Prawda / fałsz',
  matching: 'Dopasowanie',
  short: 'Krótka odpowiedź',
  open: 'Zadanie otwarte',
};
const DIFFICULTY = ['', 'łatwe', 'średnie', 'trudne'];

/** Wiersz nagłówka: numer zadania, typ, trudność i punkty. */
export function taskMeta(task, number, topicName) {
  return `<div class="task__meta">
    ${number ? `<span class="task__no">Zadanie ${number}.</span>` : ''}
    <span class="chip">${esc(TYPE_LABEL[task.type])}</span>
    <span class="chip chip--diff${task.difficulty}" title="Poziom trudności">${DIFFICULTY[task.difficulty]}</span>
    <span class="chip">${pts(task.points)}</span>
    ${topicName ? `<span class="task__topic">${esc(topicName)}</span>` : ''}
  </div>`;
}

/**
 * HTML treści zadania i pól odpowiedzi.
 * opts.locked  – odpowiedzi nie można już zmieniać
 * opts.reveal  – pokaż oznaczenia dobrze/źle (po sprawdzeniu)
 */
export function taskBody(task, answer, opts = {}) {
  const { locked = false, reveal = false } = opts;
  const dis = locked ? 'disabled' : '';
  let controls = '';

  switch (task.type) {
    case 'single':
      controls = `<div class="options" role="radiogroup" aria-label="Odpowiedzi">
        ${task.options.map((opt, i) => {
          const chosen = answer === i;
          let mark = '';
          if (reveal && i === task.answer) mark = 'is-correct';
          else if (reveal && chosen) mark = 'is-wrong';
          return `<button type="button" class="option ${chosen ? 'is-chosen' : ''} ${mark}" data-option="${i}"
              role="radio" aria-checked="${chosen}" ${dis}>
            <span class="option__letter">${LETTERS[i]}</span>
            <span class="option__text">${rich(opt)}</span>
          </button>`;
        }).join('')}
      </div>`;
      break;

    case 'truefalse':
      controls = `<div class="tf">
        ${task.statements.map((st, i) => {
          const v = answer?.[i];
          const mark = reveal ? (v === st.answer ? 'is-correct' : 'is-wrong') : '';
          return `<div class="tf__row ${mark}">
            <div class="tf__text"><span class="tf__no">${i + 1}.</span> ${rich(st.text)}</div>
            <div class="tf__btns" role="radiogroup" aria-label="Zdanie ${i + 1}">
              <button type="button" class="pill ${v === true ? 'is-chosen' : ''}" data-tf="${i}" data-value="true" aria-pressed="${v === true}" ${dis}>P</button>
              <button type="button" class="pill ${v === false ? 'is-chosen' : ''}" data-tf="${i}" data-value="false" aria-pressed="${v === false}" ${dis}>F</button>
            </div>
            ${reveal && v !== st.answer ? `<div class="tf__fix">Poprawnie: <b>${st.answer ? 'P' : 'F'}</b></div>` : ''}
          </div>`;
        }).join('')}
      </div>`;
      break;

    case 'matching':
      controls = `<div class="match">
        <ol class="match__right" type="A">
          ${task.right.map((r, j) => `<li><span class="option__letter">${LETTERS[j]}</span><span>${rich(r)}</span></li>`).join('')}
        </ol>
        ${task.left.map((l, i) => {
          const v = answer?.[i];
          const mark = reveal ? (v === task.answer[i] ? 'is-correct' : 'is-wrong') : '';
          return `<div class="match__row ${mark}">
            <div class="match__left"><span class="tf__no">${i + 1}.</span> ${rich(l)}</div>
            <div class="match__btns" role="radiogroup" aria-label="Dopasowanie dla ${i + 1}">
              ${task.right.map((_, j) => `<button type="button" class="pill ${v === j ? 'is-chosen' : ''}" data-match="${i}" data-value="${j}" aria-pressed="${v === j}" ${dis}>${LETTERS[j]}</button>`).join('')}
            </div>
            ${reveal && v !== task.answer[i] ? `<div class="tf__fix">Poprawnie: <b>${LETTERS[task.answer[i]]}</b></div>` : ''}
          </div>`;
        }).join('')}
      </div>`;
      break;

    case 'short':
      controls = `<div class="short">
        <label class="short__label" for="short-${esc(task.id)}">Twoja odpowiedź</label>
        <input id="short-${esc(task.id)}" class="input short__input" type="text" autocomplete="off" autocapitalize="off" spellcheck="false"
          inputmode="text" placeholder="${esc(task.inputHint || 'Wpisz odpowiedź')}" value="${esc(answer || '')}" ${dis}>
        ${locked ? '' : `<div class="keys" aria-label="Symbole matematyczne">
          ${['√', 'π', '/', '^', '(', ')', ';', '-'].map((k) => `<button type="button" class="key" data-key="${k}" aria-label="Wstaw ${k}">${k}</button>`).join('')}
        </div>`}
        <div class="short__preview" aria-live="polite">${previewText(answer)}</div>
      </div>`;
      break;

    case 'open':
      controls = `<div class="open">
        <label class="short__label" for="open-${esc(task.id)}">Twoje rozwiązanie <span class="muted">(możesz też liczyć na kartce)</span></label>
        <textarea id="open-${esc(task.id)}" class="input open__text" rows="5" placeholder="Zapisz obliczenia i odpowiedź…" ${dis}>${esc(answer?.text || '')}</textarea>
        <p class="muted small">Po zakończeniu zobaczysz rozwiązanie wzorcowe i kryteria oceniania, a punkty przyznasz sobie samodzielnie – uczciwie.</p>
      </div>`;
      break;
  }

  return `<div class="task__question">${rich(task.question)}</div>${controls}`;
}

/** „Odczytano: ≈ 3,46” – uczeń widzi, jak komputer zrozumiał jego zapis. */
function previewText(raw) {
  if (!raw || !String(raw).trim()) return '';
  const vals = splitValues(raw).map(evaluate);
  if (vals.some((v) => v === null)) return '<span class="warn-text">Nie rozumiem tego zapisu – sprawdź znaki.</span>';
  const fmt = (v) => (Number.isInteger(v) ? String(v) : '≈ ' + v.toLocaleString('pl-PL', { maximumFractionDigits: 4 }));
  return `Odczytano: ${vals.map(fmt).join('; ')}`;
}

/**
 * Podłącz obsługę kliknięć i wpisywania (taskOrGetter: zadanie albo funkcja zwracająca bieżące zadanie).
 * onChange(nowaOdpowiedź) jest wywoływane przy każdej zmianie. Odpowiedź jest kopiowana, nigdy zmieniana w miejscu.
 */
export function bindTask(root, taskOrGetter, getAnswer, onChange) {
  // Zadanie może się zmieniać (test pokazuje jedno zadanie naraz), dlatego można podać funkcję.
  const current = () => (typeof taskOrGetter === 'function' ? taskOrGetter() : taskOrGetter);
  root.addEventListener('click', (e) => {
    const task = current();
    const btn = e.target.closest('button');
    if (!btn || btn.disabled || !root.contains(btn)) return;

    if (btn.dataset.option !== undefined) {
      onChange(Number(btn.dataset.option));
    } else if (btn.dataset.tf !== undefined) {
      const arr = [...(getAnswer() || task.statements.map(() => null))];
      arr[Number(btn.dataset.tf)] = btn.dataset.value === 'true';
      onChange(arr);
    } else if (btn.dataset.match !== undefined) {
      const arr = [...(getAnswer() || task.left.map(() => null))];
      arr[Number(btn.dataset.match)] = Number(btn.dataset.value);
      onChange(arr);
    } else if (btn.dataset.key !== undefined) {
      const input = $('.short__input', root);
      const k = btn.dataset.key;
      const start = input.selectionStart ?? input.value.length;
      const end = input.selectionEnd ?? input.value.length;
      input.value = input.value.slice(0, start) + k + input.value.slice(end);
      input.focus();
      input.setSelectionRange(start + k.length, start + k.length);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
  });

  root.addEventListener('input', (e) => {
    if (e.target.classList.contains('short__input')) {
      onChange(e.target.value, { soft: true });
      const p = $('.short__preview', root);
      if (p) p.innerHTML = previewText(e.target.value);
    } else if (e.target.classList.contains('open__text')) {
      onChange({ ...(getAnswer() || {}), text: e.target.value }, { soft: true });
    }
  });
}

/** Poprawna odpowiedź jako HTML (do informacji zwrotnej). */
export function correctAnswerHTML(task) {
  switch (task.type) {
    case 'single': return `${LETTERS[task.answer]}. ${rich(task.options[task.answer])}`;
    case 'truefalse': return task.statements.map((s, i) => `${i + 1}. ${s.answer ? 'P' : 'F'}`).join(', ');
    case 'matching': return task.answer.map((j, i) => `${i + 1} – ${LETTERS[j]}`).join(', ');
    case 'short': return task.answerDisplay ? rich(task.answerDisplay) : esc(task.answer.join('; '));
    default: return '';
  }
}

/** Rozwiązanie wzorcowe z wyjaśnieniem krok po kroku. */
export function solutionHTML(task, { open = false } = {}) {
  return `<details class="solution" ${open ? 'open' : ''}>
    <summary>Rozwiązanie krok po kroku</summary>
    <ol class="steps">${(task.steps || []).map((s) => `<li>${rich(s)}</li>`).join('')}</ol>
    <p class="solution__final"><b>Podsumowanie:</b> ${rich(task.solution)}</p>
  </details>`;
}

/** Ramka z informacją zwrotną po sprawdzeniu zadania. */
export function feedbackHTML(task, result) {
  const cls = { correct: 'ok', partial: 'mid', wrong: 'bad', empty: 'bad', unreadable: 'mid' }[result.status];
  const icon = { ok: '✓', mid: '◐', bad: '✗' }[cls];
  const extra = result.status === 'unreadable'
    ? '<p>Nie udało się odczytać odpowiedzi. Używaj cyfr i symboli: √ π / ^ ( ) ; – np. <code>2√3</code>, <code>3/4</code>, <code>-2; 5</code>.</p>'
    : '';
  return `<div class="feedback feedback--${cls}" role="status">
    <p class="feedback__head"><span class="status-icon" aria-hidden="true">${icon}</span>
      <b>${STATUS_LABEL[result.status]}</b> · ${result.points}/${result.max} pkt</p>
    ${extra}
    ${task.type !== 'open' && result.status !== 'correct' ? `<p>Poprawna odpowiedź: ${correctAnswerHTML(task)}</p>` : ''}
    ${result.mistakes.map((m) => `<p class="feedback__mistake"><b>Typowy błąd:</b> ${rich(m)}</p>`).join('')}
    ${solutionHTML(task, { open: result.status !== 'correct' })}
  </div>`;
}

/** Samoocena zadania otwartego: rozwiązanie wzorcowe + kryteria do zaznaczenia. */
export function selfScoreHTML(task, answer) {
  const ticked = answer?.criteria || [];
  return `<div class="selfscore">
    ${answer?.text?.trim() ? `<div class="selfscore__own"><b>Twoje rozwiązanie:</b><pre>${esc(answer.text)}</pre></div>` : ''}
    <div class="selfscore__model"><b>Rozwiązanie wzorcowe:</b> ${rich(task.solution)}</div>
    <ol class="steps">${(task.steps || []).map((s) => `<li>${rich(s)}</li>`).join('')}</ol>
    <fieldset class="criteria">
      <legend>Kryteria oceniania – zaznacz te, które spełnia Twoje rozwiązanie:</legend>
      ${task.criteria.map((c, i) => `<label class="criterion">
        <input type="checkbox" data-criterion="${i}" ${ticked[i] ? 'checked' : ''}>
        <span><b>${pts(c.points)}</b> – ${rich(c.text)}</span>
      </label>`).join('')}
    </fieldset>
    <p class="muted small">Oceniaj uczciwie – tylko wtedy analiza pokaże, co naprawdę trzeba powtórzyć.</p>
  </div>`;
}

/** Odczytaj zaznaczone kryteria z bloku samooceny. */
export function readCriteria(root, task) {
  return task.criteria.map((_, i) => !!$(`[data-criterion="${i}"]`, root)?.checked);
}

/** Wskazówki odkrywane po kolei. */
export function hintsHTML(task, shown) {
  const hints = task.hints || [];
  if (!hints.length) return '';
  return `<div class="hints">
    ${hints.slice(0, shown).map((h, i) => `<p class="hint"><b>Wskazówka ${i + 1}:</b> ${rich(h)}</p>`).join('')}
    ${shown < hints.length ? `<button type="button" class="btn btn--ghost btn--small" data-action="hint">💡 Pokaż wskazówkę (${shown + 1}/${hints.length})</button>` : ''}
  </div>`;
}

export { $$ };
