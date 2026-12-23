// Rysowanie zadania (treść + pola odpowiedzi) i informacji zwrotnej.
// Używane na ekranie testu, ćwiczeń i w przeglądzie wyników.
import { esc, rich, $, $$, pts } from './dom.js';
import { LETTERS, STATUS_LABEL } from '../core/checker.js';
import { evaluate, splitValues } from '../core/answer-parser.js';
import { analyzeSolution, proposeScore } from '../core/step-check.js';
import { tokenize, parseSegment, segmentLatex } from '../core/expr.js';
import { icon } from './icons.js';
import { graphSVG } from './graph.js';
import { solutionBody } from './solution.js';

export const TYPE_LABEL = {
  single: 'Zadanie zamknięte',
  truefalse: 'Prawda / fałsz',
  matching: 'Dopasowanie',
  short: 'Krótka odpowiedź',
  open: 'Zadanie otwarte',
};
export const DIFFICULTY = ['', 'łatwe', 'średnie', 'trudne'];

/** Etykieta treści spoza informatora CKE (pole „extra” w danych). Takich zadań nie ma w próbnych maturach. */
export const EXTRA_CHIP = ' <span class="chip chip--extra" title="Tego tematu nie ma w wymaganiach CKE dla poziomu podstawowego">ponad wymagania CKE</span>';

/** Wiersz nagłówka: numer zadania, typ, trudność i punkty. exam – próbna matura: bez trudności (na maturze też jej nie widać). */
export function taskMeta(task, number, topicName, { exam = false } = {}) {
  return `<div class="task__meta">
    ${number ? `<span class="task__no">Zadanie ${number}.</span>` : ''}
    <span class="chip">${esc(TYPE_LABEL[task.type])}</span>
    ${exam ? '' : `<span class="chip chip--diff${task.difficulty}" title="Poziom trudności">${DIFFICULTY[task.difficulty]}</span>`}
    <span class="chip">${pts(task.points)}</span>${task.extra ? EXTRA_CHIP : ''}
    ${topicName ? `<span class="task__topic">${esc(topicName)}</span>` : ''}
  </div>`;
}

/**
 * HTML treści zadania i pól odpowiedzi.
 * opts.locked  – odpowiedzi nie można już zmieniać
 * opts.reveal  – pokaż oznaczenia dobrze/źle (po sprawdzeniu)
 * opts.assist  – zadania otwarte: 'full' (asystent sprawdza kroki na bieżąco – ćwiczenia)
 *                albo 'preview' (tylko podgląd odczytanego zapisu – test, żeby nie podpowiadać)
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

    case 'open': {
      const mode = locked ? 'none' : (opts.assist || 'preview');
      controls = `<div class="open">
        <label class="short__label" for="open-${esc(task.id)}">Twoje rozwiązanie <span class="muted">(jeden krok w jednej linii)</span></label>
        <textarea id="open-${esc(task.id)}" class="input open__text" rows="6" spellcheck="false" autocapitalize="off" data-assist="${mode}"
          placeholder="Pisz każdy krok w nowej linii, np.&#10;Δ = 25 - 24 = 1&#10;x1 = (5-1)/2 = 2&#10;x ∈ [2, 3]" ${dis}>${esc(answer?.text || '')}</textarea>
        ${locked ? '' : keysHTML(OPEN_KEYS)}
        ${mode === 'none' ? '' : `<div class="assist-live" aria-live="polite">${assistHTML(analyzeSolution(answer?.text, task), { marks: mode === 'full' })}</div>`}
        ${locked ? '' : howtoHTML()}
        <p class="muted small">${mode === 'full'
          ? 'Asystent na bieżąco sprawdza rachunki i przekształcenia. Na końcu porównasz rozwiązanie z wzorcowym i zatwierdzisz punkty.'
          : 'Pod polem widzisz, jak komputer odczytał Twój zapis. Sprawdzenie kroków i propozycję punktów zobaczysz po zakończeniu testu.'}</p>
      </div>`;
      break;
    }
  }

  return `<div class="task__question">${rich(task.question)}</div>${task.graph ? graphSVG(task.graph) : ''}${controls}`;
}

// Przyciski symboli pod polem rozwiązania zadania otwartego.
const OPEN_KEYS = ['²', '^', '√', '/', 'π', 'Δ', '≤', '≥', '≠', '∈', '∪', '∞', '[', ']', '|'];
const keysHTML = (keys) => `<div class="keys" aria-label="Symbole matematyczne">
  ${keys.map((k) => `<button type="button" class="key" data-key="${esc(k)}" aria-label="Wstaw ${esc(k)}">${esc(k)}</button>`).join('')}
</div>`;

// Ściąga „jak zapisywać” – kolumna „komputer odczyta” jest liczona przez ten sam program, który sprawdza rozwiązania.
const HOWTO = [
  ['Potęga', 'x^2', 'albo x² (przycisk ²)'],
  ['Potęga z dłuższym wykładnikiem', '2^(n+1)', 'wykładnik w nawiasie'],
  ['Pierwiastek', '√(x+1)', 'albo sqrt(x+1); krótko: √2'],
  ['Ułamek', '(5-1)/2', 'licznik i mianownik w nawiasach'],
  ['Mnożenie', '4ac - 2*x', 'można bez znaku: 2x, 4ac; znak: * albo ·'],
  ['Ułamek dziesiętny', '2,5 + 0.5', 'przecinek albo kropka'],
  ['Indeks dolny', 'x1 + x2 + a_n', ''],
  ['Delta', 'Δ = b^2 - 4ac', 'albo słowo delta'],
  ['Nierówności', 'x <= 3, x >= -1', 'albo przyciski ≤ ≥ ≠'],
  ['Przedział', 'x ∈ [2, 3]', 'albo x ∈ <2; 3>'],
  ['Nieskończoność i suma', 'x ∈ (-∞, 1) ∪ (3, ∞)', '∞ możesz pisać jako inf, ∪ jako U'],
  ['Kilka rozwiązań', 'x = 2 lub x = 3', 'albo: x1 = 2, x2 = 3'],
  ['Wartość bezwzględna', '|x - 3| < 2', ''],
  ['Trygonometria (stopnie)', 'sin30 + cos(60)', ''],
];
function howtoHTML() {
  const show = (src) => {
    const node = parseSegment(tokenize(src) || []);
    return node ? rich(`$${segmentLatex(node)}$`) : '';
  };
  return `<details class="howto">
    <summary>${icon('pencil')} Jak zapisywać matematykę, żeby komputer zrozumiał</summary>
    <div class="table-wrap"><table class="howto__table">
      <thead><tr><th>Pisz tak</th><th>Komputer odczyta</th></tr></thead>
      <tbody>${HOWTO.map(([what, src, note]) => `<tr>
        <td><span class="howto__what">${esc(what)}</span><br><code>${esc(src)}</code>${note ? `<br><span class="muted small">${esc(note)}</span>` : ''}</td>
        <td>${show(src)}</td></tr>`).join('')}</tbody>
    </table></div>
    <ul class="howto__tips">
      <li><b>Jeden krok = jedna linia.</b> Linia może zaczynać się od „=” albo „&lt;” – wtedy jest dalszym ciągiem poprzedniej.</li>
      <li>Kilka wyników w jednej linii oddziel przecinkiem albo słowem „lub”.</li>
      <li>Komentarze pisz zwykłymi słowami (więc, bo, czyli, ramiona w górę) – komputer je pokaże, ale ich nie liczy.</li>
      <li>Pod polem widzisz, jak komputer odczytał zapis. Jeśli wygląda inaczej, niż chcesz – dodaj nawiasy.</li>
    </ul>
  </details>`;
}

/**
 * Wynik asystenta jako HTML: każda linia ucznia ładnie zapisana + oznaczenia ✓ ✗ !.
 * marks=false – sam podgląd odczytanego zapisu (bez oceniania, np. w trakcie testu).
 */
export function assistHTML(analysis, { marks = true } = {}) {
  if (!analysis.lines.length) return '';
  const ICON = { ok: '✓', bad: '✗', warn: '!', none: '•' };
  const SR = { ok: 'poprawne', bad: 'błąd', warn: 'uwaga', none: '' };
  const { ok, bad, warn } = analysis.summary;
  const head = marks
    ? `${icon('assistant')} Asystent: <b>${ok}</b> ${ok === 1 ? 'linia poprawna' : 'linie poprawne'}${bad ? `, <b>${bad}</b> z błędem` : ''}${warn ? `, <b>${warn}</b> do sprawdzenia` : ''}`
    : 'Tak komputer odczytał Twój zapis:';
  return `<p class="assist__head">${head}</p>
  <ol class="assist">${analysis.lines.map((l) => {
    const st = marks ? l.status : 'none';
    // części linii łączymy spacją – oprócz znaków interpunkcyjnych, które przyklejamy do poprzedniej części
    const body = l.parts.map((p, i) => (i && !(p.kind === 'text' && /^[.,:;!?]/.test(p.text)) ? ' ' : '')
      + (p.kind === 'math' ? rich(`$${p.latex}$`) : p.kind === 'raw' ? `<code>${esc(p.text)}</code>` : esc(p.text))).join('');
    const notes = marks ? l.marks.filter((m) => m.status !== 'ok' || l.status === 'ok') : l.marks.filter((m) => m.status === 'warn' && m.msg.startsWith('Nie rozumiem'));
    return `<li class="assist__line assist__line--${st}">
      <span class="assist__icon" aria-label="${SR[st]}">${ICON[st]}</span>
      <div class="assist__body"><div class="assist__math">${body}</div>
        ${notes.length ? `<ul class="assist__notes">${notes.map((m) => `<li class="assist__note--${m.status}">${rich(m.msg)}</li>`).join('')}</ul>` : ''}
      </div></li>`;
  }).join('')}</ol>`;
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
      const input = btn.closest('.short, .open')?.querySelector('.short__input, .open__text');
      if (!input) return;
      const k = btn.dataset.key;
      const start = input.selectionStart ?? input.value.length;
      const end = input.selectionEnd ?? input.value.length;
      input.value = input.value.slice(0, start) + k + input.value.slice(end);
      input.focus();
      input.setSelectionRange(start + k.length, start + k.length);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
  });

  let assistTimer = 0;
  root.addEventListener('input', (e) => {
    if (e.target.classList.contains('short__input')) {
      onChange(e.target.value, { soft: true });
      const p = $('.short__preview', root);
      if (p) p.innerHTML = previewText(e.target.value);
    } else if (e.target.classList.contains('open__text')) {
      onChange({ ...(getAnswer() || {}), text: e.target.value }, { soft: true });
      // podgląd / asystent – z małym opóźnieniem, żeby nie liczyć przy każdym klawiszu
      const live = $('.assist-live', root);
      const area = e.target;
      if (live) {
        clearTimeout(assistTimer);
        assistTimer = setTimeout(() => {
          live.innerHTML = assistHTML(analyzeSolution(area.value, current()), { marks: area.dataset.assist === 'full' });
        }, 250);
      }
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
export function solutionHTML(task, { open = false, lessonBase = '' } = {}) {
  return `<details class="solution" ${open ? 'open' : ''}>
    <summary>Rozwiązanie krok po kroku</summary>
    ${solutionBody(task)}
    ${lessonLink(task, lessonBase)}
  </details>`;
}

/** Link do fragmentu lekcji, którego dotyczy zadanie (nowa karta, żeby nie stracić miejsca w ćwiczeniach). */
function lessonLink(task, lessonBase) {
  if (!task.lesson || !lessonBase) return '';
  return `<p class="solution__lesson"><a href="${esc(`${lessonBase}/${task.topic}/${task.lesson}`)}" target="_blank" rel="noopener">${icon('book')} Powtórz ten fragment lekcji</a></p>`;
}

/** Ramka z informacją zwrotną po sprawdzeniu zadania. */
/** lessonBase – początek adresu lekcji przedmiotu, np. „#/lekcja/matematyka-podstawowa” (opcjonalnie). */
export function feedbackHTML(task, result, { lessonBase = '' } = {}) {
  const cls = { correct: 'ok', partial: 'mid', wrong: 'bad', empty: 'bad', unreadable: 'mid' }[result.status];
  const mark = { ok: '✓', mid: '≈', bad: '✗' }[cls];
  const extra = result.status === 'unreadable'
    ? '<p>Nie udało się odczytać odpowiedzi. Używaj cyfr i symboli: √ π / ^ ( ) ; – np. <code>2√3</code>, <code>3/4</code>, <code>-2; 5</code>.</p>'
    : '';
  return `<div class="feedback feedback--${cls}" role="status">
    <p class="feedback__head"><span class="status-icon" aria-hidden="true">${mark}</span>
      <b>${STATUS_LABEL[result.status]}</b> · ${result.points}/${result.max} pkt</p>
    ${extra}
    ${task.type !== 'open' && result.status !== 'correct' ? `<p>Poprawna odpowiedź: ${correctAnswerHTML(task)}</p>` : ''}
    ${result.mistakes.map((m) => `<p class="feedback__mistake"><b>Typowy błąd:</b> ${rich(m)}</p>`).join('')}
    ${solutionHTML(task, { open: result.status !== 'correct', lessonBase })}
  </div>`;
}

/** Samoocena zadania otwartego: rozwiązanie wzorcowe + kryteria do zaznaczenia. */
export function selfScoreHTML(task, answer) {
  // Asystent sprawdza zapis i zaznacza kryteria, które znalazł – uczeń to zatwierdza albo poprawia.
  const analysis = answer?.text?.trim() ? analyzeSolution(answer.text, task) : null;
  const proposal = analysis ? proposeScore(task, analysis) : null;
  const ticked = answer?.criteria || (proposal?.available ? proposal.met : []);
  return `<div class="selfscore">
    ${analysis ? `<div class="selfscore__own"><b>Twoje rozwiązanie – sprawdzone przez asystenta:</b>${assistHTML(analysis)}</div>` : ''}
    ${proposal?.available ? `<p class="assist__proposal">${icon('assistant')} Propozycja asystenta: <b>${proposal.points}/${task.points} pkt</b>.
      Kryteria, które znalazł w Twoim zapisie, są już zaznaczone. Sprawdź je i popraw, jeśli czegoś nie zrozumiał
      (np. rozumowania opisanego słowami albo rysunku na kartce).</p>` : ''}
    <h3>Rozwiązanie wzorcowe</h3>
    ${solutionBody(task)}
    <fieldset class="criteria">
      <legend>Zasady oceniania (0–${task.points} pkt) – zaznacz to, co jest w Twoim rozwiązaniu:</legend>
      ${task.criteria.map((c, i) => `<label class="criterion">
        <input type="checkbox" data-criterion="${i}" ${ticked[i] ? 'checked' : ''}>
        <span><b>${c.points === 1 ? `${i + 1}. punkt` : pts(c.points)}</b> – ${rich(c.text)}${proposal?.met[i] ? ` <span class="chip chip--auto">${icon('assistant')} wykrył asystent</span>` : ''}</span>
      </label>`).join('')}
    </fieldset>
    ${task.noPoints?.length ? `<div class="no-points"><p class="sol-box__title">Za to nie ma punktu:</p>
      <ul>${task.noPoints.map((x) => `<li>${rich(x)}</li>`).join('')}</ul></div>` : ''}
    ${task.idea ? '<p class="muted small">Inna poprawna metoda daje tyle samo punktów – liczy się, jak daleko doprowadza do wyniku.</p>' : ''}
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
    ${shown < hints.length ? `<button type="button" class="btn btn--ghost btn--small" data-action="hint">${icon('bulb')} Pokaż wskazówkę (${shown + 1}/${hints.length})</button>` : ''}
  </div>`;
}

export { $$ };
