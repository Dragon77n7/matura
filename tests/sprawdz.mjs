// Testy automatyczne – uruchom:  npm test   (albo: node tests/sprawdz.mjs)
// 1) Czy pliki z danymi są poprawne? (uruchamiaj po dodaniu nowych zadań!)
// 2) Czy sprawdzanie odpowiedzi działa?
// 3) Czy analiza liczy dobre wartości?
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluate, compareValues } from '../js/core/answer-parser.js';
import { checkTask } from '../js/core/checker.js';
import { analyzeAttempt } from '../js/core/analysis.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJSON = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));

/** Wszystkie zadania przedmiotu: wspólny plik + osobne pliki działów i próbnych matur (tasksFile). */
const readTasks = (folder) => [
  ...readJSON(`${folder}/tasks.json`).tasks,
  ...readJSON(`${folder}/topics.json`).topics.filter((t) => t.tasksFile).flatMap((t) => readJSON(`${folder}/${t.tasksFile}`).tasks),
  ...readJSON(`${folder}/tests.json`).tests.filter((t) => t.tasksFile).flatMap((t) => readJSON(`${folder}/${t.tasksFile}`).tasks),
];

let passed = 0, failed = 0;
function ok(cond, message) {
  if (cond) passed++;
  else { failed++; console.log('  ✗ ' + message); }
}
const section = (name) => console.log('\n• ' + name);

// ---------------------------------------------------------------- dane
section('Pliki z danymi');
const TYPES = ['single', 'truefalse', 'matching', 'short', 'open'];
const subjects = readJSON('data/subjects.json').subjects;
for (const s of subjects.filter((x) => x.available)) {
  const topics = readJSON(`${s.folder}/topics.json`).topics;
  const tasks = readTasks(s.folder);
  const tests = readJSON(`${s.folder}/tests.json`).tests;
  const topicIds = new Set(topics.map((t) => t.id));
  const ids = new Set();
  ok(topicIds.size === topics.length, `${s.id}: powtórzone id działu`);

  for (const t of tasks) {
    const where = `${s.id}/${t.id}`;
    ok(!ids.has(t.id), `${where}: powtórzone id zadania`);
    ids.add(t.id);
    ok(topicIds.has(t.topic), `${where}: nieznany dział "${t.topic}"`);
    ok(TYPES.includes(t.type), `${where}: nieznany typ "${t.type}"`);
    ok([1, 2, 3].includes(t.difficulty), `${where}: trudność musi być 1, 2 lub 3`);
    ok(Number.isInteger(t.points) && t.points > 0, `${where}: punkty muszą być liczbą całkowitą > 0`);
    ok(typeof t.question === 'string' && t.question.length > 5, `${where}: brak treści`);
    ok(typeof t.solution === 'string' && t.solution.length > 3, `${where}: brak rozwiązania`);
    ok(Array.isArray(t.steps) && t.steps.length > 0, `${where}: brak wyjaśnienia krok po kroku (steps)`);
    if (t.type === 'single') {
      ok(Array.isArray(t.options) && t.options.length >= 2, `${where}: brak odpowiedzi do wyboru`);
      ok(Number.isInteger(t.answer) && t.answer >= 0 && t.answer < t.options.length, `${where}: zły indeks odpowiedzi`);
      ok(new Set(t.options).size === t.options.length, `${where}: powtórzone odpowiedzi`);
      for (const k of Object.keys(t.mistakes || {})) ok(Number(k) !== t.answer && Number(k) < t.options.length, `${where}: opis błędu dla poprawnej/nieistniejącej odpowiedzi ${k}`);
    }
    if (t.type === 'truefalse') {
      ok(Array.isArray(t.statements) && t.statements.every((x) => typeof x.answer === 'boolean'), `${where}: zdania muszą mieć answer true/false`);
    }
    if (t.type === 'matching') {
      ok(Array.isArray(t.left) && Array.isArray(t.right) && t.answer.length === t.left.length, `${where}: zła liczba dopasowań`);
      ok(t.answer.every((j) => Number.isInteger(j) && j >= 0 && j < t.right.length), `${where}: zły indeks dopasowania`);
      if (t.scoring === 'perItem') ok(t.points === t.left.length, `${where}: przy scoring perItem punkty = liczba par`);
    }
    if (t.type === 'short') {
      ok(Array.isArray(t.answer) && t.answer.length > 0, `${where}: answer musi być listą wartości`);
      ok(t.answer.every((v) => evaluate(v) !== null), `${where}: komputer nie rozumie zapisu odpowiedzi ${t.answer}`);
      ok(checkTask(t, t.answer.join('; ')).status === 'correct', `${where}: wzorcowa odpowiedź nie przechodzi sprawdzania`);
      for (const m of t.mistakes || []) {
        ok(checkTask(t, m.value).status !== 'correct', `${where}: „typowy błąd” ${m.value} jest uznawany za poprawny`);
        ok(checkTask(t, m.value).mistakes.includes(m.text), `${where}: typowy błąd ${m.value} nie jest rozpoznawany`);
      }
    }
    if (t.type === 'open') {
      ok(Array.isArray(t.criteria) && t.criteria.length > 0, `${where}: brak kryteriów oceniania`);
      ok(t.criteria.reduce((x, c) => x + c.points, 0) === t.points, `${where}: suma punktów kryteriów ≠ punkty zadania`);
    }
  }
  for (const test of tests) {
    for (const id of test.taskIds || []) ok(ids.has(id), `${s.id}/${test.id}: brak zadania ${id}`);
    if (test.type === 'diagnostic') {
      const covered = new Set(test.taskIds.map((id) => tasks.find((t) => t.id === id)?.topic));
      ok(topics.every((t) => covered.has(t.id)), `${s.id}/${test.id}: test diagnozujący nie obejmuje wszystkich działów`);
      for (const tp of topics) {
        const own = test.taskIds.map((id) => tasks.find((t) => t.id === id)).filter((t) => t?.topic === tp.id);
        ok(own.length >= 2 && own.length <= 3 && new Set(own.map((t) => t.difficulty)).size === own.length, `${test.id}: dział ${tp.id} musi mieć 2–3 zadania na różnych poziomach`);
        ok(own.every((t) => !t.extra), `${test.id}: zadanie spoza wymagań CKE w dziale ${tp.id}`);
      }
    }
  }
  for (const tp of topics) ok(tasks.some((t) => t.topic === tp.id), `${s.id}: dział ${tp.id} nie ma zadań`);
  console.log(`  ${s.name}: ${topics.length} działów, ${tasks.length} zadań, ${tests.length} test(y)`);
}

// ---------------------------------------------------------------- lekcje
section('Lekcje powtórkowe');
const SECTION_TYPES = ['text', 'definition', 'formulas', 'table', 'example', 'traps', 'summary', 'widget', 'quiz', 'exam'];
const allLessons = [];
for (const s of subjects.filter((x) => x.available)) {
  const topics = readJSON(`${s.folder}/topics.json`).topics;
  for (const t of topics) {
    const file = `${s.folder}/lekcje/${t.id}.json`;
    if (!fs.existsSync(path.join(ROOT, file))) { ok(false, `${s.id}: brak lekcji dla działu ${t.id}`); continue; }
    const l = readJSON(file);
    allLessons.push(l);
    const where = `lekcja ${t.id}`;
    ok(l.topic === t.id, `${where}: pole topic musi być "${t.id}"`);
    ok(l.title && l.intro && Number.isInteger(l.minutes), `${where}: brak title/intro/minutes`);
    ok(Array.isArray(l.sections) && l.sections.length >= 5, `${where}: za mało sekcji`);
    for (const sec of l.sections) {
      ok(SECTION_TYPES.includes(sec.type), `${where}: nieznany typ sekcji "${sec.type}"`);
      ok(typeof sec.title === 'string' && sec.title.length > 0, `${where}: sekcja bez tytułu`);
      if (sec.type === 'formulas') for (const f of sec.items) {
        ok(f.name && f.formula, `${where}: wzór bez nazwy lub treści`);
        ok(!f.formula.includes('$'), `${where}: pole formula piszemy BEZ znaków $ (${f.name})`);
      }
      if (sec.type === 'example') ok(sec.problem && sec.steps?.length && sec.answer, `${where}: przykład musi mieć problem, steps i answer`);
      if (sec.type === 'traps' || sec.type === 'summary') ok(sec.items?.length > 0, `${where}: pusta lista`);
      if (sec.type === 'table') ok(sec.rows.every((r) => r.length === sec.head.length), `${where}: zła liczba kolumn w tabeli`);
      if (sec.type === 'text' || sec.type === 'definition') ok(typeof sec.body === 'string' && sec.body.length > 20, `${where}: pusta treść`);
    }
    for (const kind of ['definition', 'formulas', 'example', 'traps', 'summary']) {
      ok(l.sections.some((x) => x.type === kind), `${where}: brak sekcji typu ${kind}`);
    }
  }
  console.log(`  ${s.name}: ${allLessons.length} lekcji`);
}

// ---------------------------------------------------------------- wzory (KaTeX)
section('Każdy wzór da się wyświetlić (KaTeX)');
// KaTeX z folderu vendor (plik UMD) – uruchamiamy go w Node bez przeglądarki.
const katexModule = { exports: {} };
new Function('module', 'exports', fs.readFileSync(path.join(ROOT, 'vendor/katex/katex.min.js'), 'utf8'))(katexModule, katexModule.exports);
const katex = katexModule.exports.default || katexModule.exports;
let formulasChecked = 0;
const checkTex = (latex, display, where) => {
  formulasChecked++;
  try { katex.renderToString(latex, { displayMode: display, throwOnError: true, strict: 'ignore' }); }
  catch (e) { ok(false, `${where}: błąd we wzorze „${latex}” → ${e.message.split('\n')[0]}`); }
};
// Przechodzi przez wszystkie teksty obiektu i sprawdza wzory w $...$ / $$...$$ (jak funkcja rich()).
const walk = (value, where, key = '') => {
  if (typeof value === 'string') {
    if (key === 'formula') return checkTex(value, true, where);
    ok((value.match(/\$/g) || []).length % 2 === 0, `${where}: nieparzysta liczba znaków $ w: ${value.slice(0, 80)}`);
    for (const m of value.matchAll(/\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g)) checkTex(m[1] ?? m[2], !!m[1], where);
  } else if (Array.isArray(value)) value.forEach((v) => walk(v, where, key));
  else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) walk(v, where, k);
};
for (const t of readTasks('data/matematyka-podstawowa')) walk(t, `zadanie ${t.id}`);
for (const l of allLessons) walk(l, `lekcja ${l.topic}`);
console.log(`  sprawdzono wzorów: ${formulasChecked}`);

// ---------------------------------------------------------------- asystent zadań otwartych
section('Asystent sprawdzania zadań otwartych');
const { analyzeSolution, proposeScore } = await import('../js/core/step-check.js');
const { tokenize: tok, parseSegment: parseSeg } = await import('../js/core/expr.js');
const openTasks = readTasks('data/matematyka-podstawowa');
const taskOf = (id) => openTasks.find((x) => x.id === id);
// Każde zadanie otwarte: dane dla asystenta muszą być poprawne.
for (const t of openTasks.filter((x) => x.type === "open")) {
  if (t.check?.target) ok(!!parseSeg(tok(t.check.target)), `${t.id}: nie da się odczytać check.target`);
  for (const c of t.criteria) for (const variant of c.auto || []) for (const cond of variant) {
    const src = cond.claim || cond.form || cond.solution;
    if (src) ok(!!parseSeg(tok(src)), `${t.id}: nie da się odczytać warunku „${src}”`);
    ok(['claim', 'form', 'roots', 'solution', 'text'].some((k) => k in cond), `${t.id}: nieznany warunek ${JSON.stringify(cond)}`);
  }
}
// Rozwiązania przykładowe → oczekiwana propozycja punktów.
const SOLUTIONS = [
  ['mp-wy-03', 'x^2-4x+5 = x^2-4x+4+1 = (x-2)^2+1\n(x-2)^2 >= 0, więc (x-2)^2+1 >= 1 > 0', 2],
  ['mp-wy-03', 'x²-4x+5 = (x-2)²+1', 1],
  ['mp-wy-03', 'Δ = 16-20 = -4 < 0\na = 1 > 0', 2],
  ['mp-wy-03', 'delta = 16 - 20 = -4\nramiona w górę i Δ<0 więc nad osią', 2],
  ['mp-wy-03', 'Δ = 16-20 = -4', 1],
  ['mp-wy-03', 'x^2-4x+5 = (x-2)^2-1 > 0', 0],
  ['mp-wy-03', 'nie wiem', 0],
  ['mp-wy-03', '', 0],
  ['mp-fk-03', 'Δ = 25-24 = 1\nx1 = 2, x2 = 3\nx ∈ [2,3]', 2],
  ['mp-fk-03', 'x1=2 x2=3\nx∈<2;3>', 2],
  ['mp-fk-03', 'Odp: 2 ≤ x ≤ 3, bo x=2 lub x=3', 2],
  ['mp-fk-03', 'Δ=1\nx1=2, x2=3\nx ∈ (2,3)', 1],
  ['mp-fk-03', '2 ≤ x ≤ 3', 1],
  ['mp-fk-03', 'x1 = 1, x2 = 6\nx ∈ [1,6]', 0],
  ['mp-fk-03', 'x ∈ (-∞,2] ∪ [3,∞)', 0],
  ['mp-fk-19', 'Δ = 25+24 = 49\nx1 = 3, x2 = -1/2\nx ∈ (-1/2, 3)', 2],
  ['mp-fk-19', 'x1 = 3, x2 = -0,5\nx ∈ [-1/2, 3]', 1],
  ['mp-fk-20', 'f(x) = a(x-1)^2-8\n4a - 8 = 0\na = 2\nf(x) = 2(x-1)^2-8 = 2x^2-4x-6', 2],
  ['mp-fk-20', 'a = 2\nf(x) = 2(x-1)^2-8', 1],
  ['mp-fk-22', '2x + y = 40\ny = 40-2x\nP = x(40-2x) = 40x-2x^2\np = -40/(-4) = 10\nx = 10\ny = 40-2*10 = 20\nP = 10*20 = 200', 3],
  ['mp-fk-24', '4x^2-12x+9 >= 0\n(2x-3)^2 >= 0', 2],
  ['mp-fk-24', 'x=1: 4+9 = 13 >= 12', 0],
  ['mp-fk-28', '(x+3)^2 = 4x^2\nx^2-2x-3 = 0\nx1 = -1, x2 = 3', 2],
  ['mp-fk-32', 'x(8-x) <= 16\nx^2-8x+16 >= 0\n(x-4)^2 >= 0', 2],
];
for (const [id, text, want] of SOLUTIONS) {
  const got = proposeScore(taskOf(id), analyzeSolution(text, taskOf(id))).points;
  ok(got === want, `asystent ${id}: „${text.replace(/\n/g, ' | ')}” → ${got} pkt, oczekiwano ${want}`);
}
// Oznaczenia pojedynczych linii.
const lineStatus = (text, task = {}) => analyzeSolution(text, task).lines.map((l) => l.status).join(',');
const LINES = [
  ['16 - 20 = -4', 'ok'], ['16 - 20 = 4', 'bad'], ['2,5 * 2 = 5', 'ok'], ['√16 = 4', 'ok'], ['sin30 = 1/2', 'ok'],
  ['(x-2)^2 = x^2-4x+4', 'ok'], ['(x+3)^2 = x^2+9', 'warn'], ['(x-2)^2 >= 0', 'ok'], ['x^2 + 1 > 0', 'ok'],
  ['2x+3 = 7\n2x = 4\nx = 2', 'none,ok,ok'], ['2x+3 = 7\nx = 3', 'none,bad'],
  ['x^2-5x+6=0\nx1 = 2, x2 = 3', 'none,ok'], ['Δ = 25 - 24 = 2\nΔ = 25 - 24 = 1', 'bad,ok'],
  ['x^2-4x+5\n= x^2-4x+4+1\n= (x-2)^2+1', 'none,ok,ok'], ['x ∈ [3, 2]', 'bad'],
  ['Odp: x = 2', 'none'], ['f(2) = 4 - 10 + 6 = 0', 'ok'], ['2(x+1 = 4', 'warn'],
];
for (const [text, want] of LINES) {
  const got = lineStatus(text);
  ok(got === want, `asystent: „${text.replace(/\n/g, ' | ')}” → ${got}, oczekiwano ${want}`);
}
console.log(`  sprawdzono ${SOLUTIONS.length} rozwiązań i ${LINES.length} zapisów`);

// ---------------------------------------------------------------- odczyt odpowiedzi
section('Odczyt krótkich odpowiedzi');
const near = (a, b) => a !== null && Math.abs(a - b) < 1e-9;
ok(near(evaluate('3/4'), 0.75), '3/4');
ok(near(evaluate('-2,5'), -2.5), '-2,5 (przecinek dziesiętny)');
ok(near(evaluate('2√3'), 2 * Math.sqrt(3)), '2√3');
ok(near(evaluate('2sqrt(3)'), 2 * Math.sqrt(3)), '2sqrt(3)');
ok(near(evaluate('√(8)/2'), Math.sqrt(2)), '√(8)/2');
ok(near(evaluate('12π'), 12 * Math.PI), '12π');
ok(near(evaluate('12pi'), 12 * Math.PI), '12pi');
ok(near(evaluate('x = 4'), 4), 'x = 4');
ok(near(evaluate('250%'), 250), '250%');
ok(near(evaluate('2^10'), 1024), '2^10');
ok(near(evaluate('-2^2'), -4), '-2^2 = -4 (jak w matematyce)');
ok(near(evaluate('(1+2)(3)'), 9), 'mnożenie bez znaku');
ok(near(evaluate('3·4'), 12), 'kropka mnożenia');
ok(near(evaluate('−3'), -3), 'minus typograficzny');
ok(evaluate('abc') === null, 'tekst nie jest liczbą');
ok(evaluate('2++') === null, 'niepełne wyrażenie');
ok(evaluate('(2') === null, 'niezamknięty nawias');
ok(compareValues('2; -2; 0', ['-2', '0', '2']).ok, 'zbiór w dowolnej kolejności');
ok(compareValues('-2, 0, 2', ['-2', '0', '2']).ok, 'lista z przecinkami i spacjami');
ok(compareValues('x=2 lub x=3', ['2', '3']).ok, '„lub” jako separator');
ok(!compareValues('2; 0', ['-2', '0', '2']).ok, 'brakujące rozwiązanie');
ok(!compareValues('2; 2; 0', ['-2', '0', '2']).ok, 'powtórzona wartość');
ok(compareValues('0,75', ['3/4']).ok, 'ułamek dziesiętny = zwykły');
ok(compareValues('10/40', ['1/4']).ok, 'nieskrócony ułamek');

// ---------------------------------------------------------------- sprawdzanie
section('Sprawdzanie zadań');
const allTasks = readTasks('data/matematyka-podstawowa');
const byId = new Map(allTasks.map((t) => [t.id, t]));
const single = byId.get('mp-ppl-01');
ok(checkTask(single, 0).status === 'correct' && checkTask(single, 0).points === 1, 'ABCD poprawna');
ok(checkTask(single, 1).status === 'wrong' && checkTask(single, 1).mistakes.length === 1, 'ABCD błędna + opis błędu');
ok(checkTask(single, null).status === 'empty', 'brak odpowiedzi');
const tf = byId.get('mp-wy-02');
ok(checkTask(tf, [false, true, true]).points === 1, 'P/F wszystkie dobrze');
ok(checkTask(tf, [true, true, true]).points === 0, 'P/F jeden błąd → 0 pkt (scoring all)');
ok(checkTask(tf, [true, true, true]).mistakes.length === 1, 'P/F: opis typowego błędu');
ok(checkTask(tf, [false, null, true]).points === 0, 'P/F niepełna odpowiedź');
const match = byId.get('mp-fl-03');
ok(checkTask(match, [1, 0, 2]).points === 3, 'dopasowanie 3/3');
ok(checkTask(match, [1, 0, 3]).points === 2 && checkTask(match, [1, 0, 3]).status === 'partial', 'dopasowanie 2/3 → częściowo');
const short = byId.get('mp-sm-03');
ok(checkTask(short, '12π').status === 'correct', 'krótka: 12π');
ok(checkTask(short, '36π').mistakes[0].includes('walca'), 'krótka: rozpoznany typowy błąd 36π');
ok(checkTask(short, '37.7').mistakes[0]?.includes('przybliżenie'), 'krótka: przybliżenie dziesiętne');
ok(checkTask(short, 'dwanaście').status === 'unreadable', 'krótka: nieczytelny zapis');
const open = byId.get('mp-fk-03');
ok(checkTask(open, { text: '', criteria: [true, false] }).points === 1, 'otwarte: samoocena 1/2');
ok(checkTask(open, { text: 'x', criteria: [true, true] }).status === 'correct', 'otwarte: samoocena 2/2');

// ---------------------------------------------------------------- analiza
section('Analiza wyników');
const topics = readJSON('data/matematyka-podstawowa/topics.json').topics;
const mk = (id, finishedAt, answers, taskIds) => {
  const results = Object.fromEntries(taskIds.map((t) => [t, checkTask(byId.get(t), answers[t])]));
  const score = taskIds.reduce((s, t) => s + results[t].points, 0);
  const max = taskIds.reduce((s, t) => s + results[t].max, 0);
  return { id, subjectId: 'matematyka-podstawowa', testId: 'x', mode: 'test', finishedAt, taskIds, answers, results, score, max, percent: Math.round((score / max) * 100) };
};
const ids = ['mp-ppl-01', 'mp-ppl-02', 'mp-pr-01', 'mp-fl-03', 'mp-fk-03'];
const first = mk('a1', 1000, { 'mp-ppl-01': 1, 'mp-ppl-02': 1, 'mp-pr-01': 1, 'mp-fl-03': [1, 0, 3], 'mp-fk-03': { criteria: [false, false] } }, ids);
const second = mk('a2', 2000, { 'mp-ppl-01': 0, 'mp-ppl-02': 0, 'mp-pr-01': 1, 'mp-fl-03': [1, 0, 2], 'mp-fk-03': { criteria: [true, false] } }, ids);
const a = analyzeAttempt(first, { taskById: byId, topics, history: [] });
ok(a.score === 3 && a.max === 8, `wynik 3/8 (jest ${a.score}/${a.max})`);
ok(a.percent === 38 && a.passed, 'procent 38% i zdany próg 30%');
ok(a.byTopic.length === 4, 'cztery działy w wynikach');
ok(a.byTopic.find((t) => t.id === 'procenty').percent === 100, 'procenty 100%');
ok(a.byTopic.find((t) => t.id === 'potegi-pierwiastki-logarytmy').percent === 0, 'potęgi 0%');
ok(a.strongest[0].id === 'procenty', 'najmocniejszy dział: procenty');
ok(a.weakest[0].percent === 0, 'najsłabszy dział ma 0%');
ok(a.mistakes.length === 3, `trzy typowe błędy (jest ${a.mistakes.length})`);
ok(a.recommendation.text.startsWith('Masz już dobrą bazę.') && a.recommendation.text.includes('Powtórz:'), 'zalecenie zawiera „Powtórz:”');
ok(a.change === null, 'pierwsze podejście – brak porównania');
const b = analyzeAttempt(second, { taskById: byId, topics, history: [first, second] });
ok(b.progress.length === 2 && b.change === b.percent - first.percent, 'postęp względem poprzedniego');
ok(b.percent === 88, `drugie podejście 7/8 = 88% (jest ${b.percent})`);

section('Trudność, rodzaje błędów, plan i powtórki');
const { reviewQueue, dueNow, INTERVALS } = await import('../js/core/review.js');
const { buildPlan, mistakeKinds, practiceOrder, topicMastery } = await import('../js/core/plan.js');
ok(a.byDifficulty.reduce((s, d) => s + d.max, 0) === a.max && a.byForm.reduce((s, d) => s + d.score, 0) === a.score, 'podziały według trudności i formy sumują się do wyniku');
// plan: sekcje z zadań z błędem, numery jak w ćwiczeniach, bez zadań z testu i bez zrobionych dobrze
const bank = allTasks.filter((t) => !t.id.startsWith('mp-m'));
const plan = buildPlan(first, { repeat: a.weakest, tasks: bank, taskById: byId, history: [first] });
const pplPlan = plan.find((p) => p.topic.id === 'potegi-pierwiastki-logarytmy');
ok(pplPlan.sections.includes(byId.get('mp-ppl-01').lesson) && pplPlan.sections.includes(byId.get('mp-ppl-02').lesson), 'plan wskazuje sekcje zadań z błędem');
ok(plan.every((p) => p.tasks.length >= 3 && p.tasks.every((t) => practiceOrder(bank, p.topic.id)[t.no - 1].id === t.id && !first.taskIds.includes(t.id))), 'plan: numery zadań zgodne z ćwiczeniami, bez zadań z testu');
const solvedOne = { ...mk('p1', 1500, { [pplPlan.tasks[0].id]: byId.get(pplPlan.tasks[0].id).answer }, [pplPlan.tasks[0].id]), mode: 'practice' };
solvedOne.results[pplPlan.tasks[0].id].points = solvedOne.results[pplPlan.tasks[0].id].max;
ok(!buildPlan(first, { repeat: a.weakest, tasks: bank, taskById: byId, history: [first, solvedOne] }).some((p) => p.tasks.some((t) => t.id === pplPlan.tasks[0].id)), 'plan pomija zadania już zrobione dobrze');
const kinds = mistakeKinds([first, { ...first, id: 'x' }], byId, topics);
ok(kinds.length > 0 && kinds.reduce((s, k) => s + k.count, 0) === mistakeKinds([first], byId, topics).reduce((s, k) => s + k.count, 0), 'ten sam błąd w tym samym zadaniu liczony raz');
ok(topicMastery([first, second], byId).get('potegi-pierwiastki-logarytmy').percent === 100, 'opanowanie działu: liczy się ostatni wynik zadania');
// powtórki
const DAY = 86400000, start = new Date(2026, 0, 5, 18).getTime();
const one = (day, good, more = {}) => ({ finishedAt: start + day * DAY, results: { 'mp-ppl-01': { points: good ? 1 : 0, max: 1, status: good ? 'correct' : 'wrong', ...more } } });
const queue = (...list) => reviewQueue(list, byId);
ok(queue(one(0, true)).length === 0, 'powtórki: dobre zadanie nie trafia do kolejki');
ok(queue(one(0, false, { status: 'empty' })).length === 0, 'powtórki: pominięte zadanie nie trafia do kolejki');
ok(dueNow(queue(one(0, false)), start + 3600000).length === 0 && dueNow(queue(one(0, false)), new Date(2026, 0, 6, 7).getTime()).length === 1, 'powtórki: błąd wraca następnego dnia, od rana');
ok(queue(one(0, false), one(0.01, true))[0].step === 0, 'powtórki: dobra odpowiedź przed terminem nie wydłuża przerwy');
ok(queue(one(0, true, { failedBefore: true })).length === 1, 'powtórki: poprawienie w tej samej sesji nie usuwa zadania');
ok(queue(one(0, false), one(1, true))[0].due === new Date(2026, 0, 9).getTime(), 'powtórki: po pierwszej udanej – 3 dni przerwy');
ok(queue(one(0, false), one(1, true), one(4, false))[0].step === 0, 'powtórki: nowy błąd cofa na początek');
const path5 = [one(0, false)]; let when = 0;
for (const gap of INTERVALS) { when += gap; path5.push(one(when, true)); }
ok(queue(...path5).length === 0 && queue(...path5.slice(0, -1)).length === 1, 'powtórki: po pięciu udanych zadanie znika');

section('Menu: grupy działów, statusy, następny krok, odliczanie');
const cfg = await import('../js/config.js');
const { topicStates, nextStep, daysUntil, bestScore } = await import('../js/core/progress.js');
const { ICON_NAMES } = await import('../js/ui/icons.js');
const grouped = cfg.GROUPS.flatMap((g) => g.topics);
ok(grouped.length === topics.length && topics.every((t) => grouped.filter((id) => id === t.id).length === 1), 'każdy dział jest dokładnie w jednej grupie');
ok(topics.every((t) => ICON_NAMES.includes(cfg.TOPIC_ICON[t.id])) && cfg.GROUPS.every((g) => ICON_NAMES.includes(g.icon)), 'każdy dział i grupa ma istniejącą ikonę');
const testList = readJSON('data/matematyka-podstawowa/tests.json').tests;
ok(testList.some((t) => t.id === cfg.DIAGNOSTIC_TEST && t.type === 'diagnostic'), 'DIAGNOSTIC_TEST wskazuje test diagnozujący');
ok(/^\d{4}-\d{2}-\d{2}$/.test(cfg.MATURA_DATE) && /^\d{2}:\d{2}$/.test(cfg.MATURA_TIME), 'data i godzina matury w dobrym zapisie');
ok(daysUntil('2027-05-05', new Date(2027, 4, 5, 23)) === 0 && daysUntil('2027-05-05', new Date(2027, 2, 1, 12)) === 65 && daysUntil('2027-05-05', new Date(2027, 4, 6)) === -1, 'odliczanie dni (także przez zmianę czasu)');

const PROC = 'procenty', procTasks = practiceOrder(bank, PROC);
const now = start + 40 * DAY;
/** Podejście z odpowiedziami na n pierwszych zadań działu; good(i) – czy i-te jest dobre. */
const work = (topicId, n, good, at, more = {}) => ({ id: topicId + at, mode: 'practice', finishedAt: at, results: Object.fromEntries(practiceOrder(bank, topicId).slice(0, n).map((t, i) => [t.id, { points: good(i) ? t.points : 0, max: t.points, status: good(i) ? 'correct' : 'wrong' }])), ...more });
const states = (attempts, read = []) => topicStates({ subjectId: 'S', topics, tasks: bank, taskById: byId, attempts, read: new Set(read), now });
const proc = (...args) => states(...args).find((s) => s.topic.id === PROC);
ok(states([]).every((s) => s.status === 'new' && s.percent === 0 && s.main.label === 'Zacznij lekcję'), 'nowa osoba: wszystkie działy nowe');
ok(proc([], [PROC]).status === 'progress' && proc([], [PROC]).main.label === 'Ćwicz', 'po lekcji: „Ćwicz”');
const two = proc([work(PROC, 2, () => true, now)], [PROC]);
ok(two.percent === 25 && !two.mastered && two.main.href.endsWith('/od-3'), 'dwa dobre zadania to 25%, a ćwiczenia zaczynają się od trzeciego');
const full = proc([work(PROC, 8, () => true, now)]);
ok(full.status === 'done' && full.mastered && full.main.label === 'Powtórz', 'osiem dobrych zadań: opanowane, „Powtórz”');
const withDue = proc([work(PROC, 8, (i) => i !== 4, now - 2 * DAY)]);
ok(withDue.status === 'review' && withDue.due === 1 && withDue.main.href === '#/cwicz/S/procenty/5', 'błąd sprzed dwóch dni: „do powtórki” i link do tego zadania');
ok(states([{ ...work(PROC, 0, () => true, now - 2 * DAY), results: { 'mp-m1-01': { points: 0, max: 1, status: 'wrong' } } }]).find((s) => s.due).main.href === '#/powtorki/S', 'błąd z próbnej matury prowadzi do powtórek');

const step = (attempts, more = {}) => nextStep({ subjectId: 'S', attempts, states: states(attempts), tests: testList, dueCount: 0, diagnosticId: cfg.DIAGNOSTIC_TEST, ...more });
ok(step([]).kind === 'diagnosis' && step([], { drafts: { [cfg.DIAGNOSTIC_TEST]: {} } }).label === 'Dokończ test', 'krok: nowa osoba → test diagnozujący');
const everything = (percent, good) => topics.map((t, k) => ({ ...work(t.id, 3, (i) => good(k, i), now), mode: 'test', testId: cfg.DIAGNOSTIC_TEST, percent }));
const weakOne = step(everything(60, (k, i) => k !== 4 || i === 0));
ok(weakOne.kind === 'topic' && weakOne.topicId === topics[4].id, 'krok: po teście → najsłabszy dział');
ok(step(everything(60, () => false), { dueCount: 3 }).kind === 'review', 'krok: zaległe powtórki → powtórki');
const strong = everything(95, () => true);
ok(step(strong).kind === 'mock' && step(strong).href.endsWith('/matura-1'), 'krok: mocne wyniki → próbna matura');
const mocks = testList.filter((t) => t.type === 'mock').map((t) => ({ ...strong[0], id: t.id, testId: t.id, percent: 90 }));
ok(step([...strong, mocks[0]]).href.endsWith('/matura-2') && step([...strong, ...mocks]).kind === 'cke', 'krok: kolejne matury, a na końcu arkusze CKE');
ok(bestScore([...strong, { ...strong[0], percent: 40 }], cfg.DIAGNOSTIC_TEST) === 95 && bestScore(strong, 'matura-1') === null, 'najlepszy wynik testu');

// ---------------------------------------------------------------- lista plików PWA
section('Lista plików offline (sw.js)');
const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
const listed = [...sw.matchAll(/'([^']+\.(?:js|css|json|html|svg|png|webmanifest))'/g)].map((m) => m[1]);
for (const f of listed) ok(fs.existsSync(path.join(ROOT, f)), `sw.js: plik ${f} nie istnieje`);
const jsFiles = (dir) => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? jsFiles(`${dir}/${e.name}`) : e.name.endsWith('.js') ? [`${dir}/${e.name}`] : []));
for (const f of jsFiles('js')) ok(listed.includes(f), `sw.js: brak ${f} na liście PRECACHE`);
const dataFiles = (dir) => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? dataFiles(`${dir}/${e.name}`) : e.name.endsWith('.json') ? [`${dir}/${e.name}`] : []));
for (const f of dataFiles('data')) ok(listed.includes(f), `sw.js: brak ${f} na liście PRECACHE (nie zadziała offline)`);

console.log(`\n${failed ? '❌' : '✅'} Zaliczone: ${passed}, błędy: ${failed}`);
process.exit(failed ? 1 : 0);
