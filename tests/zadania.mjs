// Sprawdzanie MATEMATYKI w rozbudowanych działach – uruchom:  npm run test:zadania
//
// 1) Każde zadanie jest rozwiązywane drugi raz przez program (pliki tests/odpowiedzi/<dział>.mjs):
//    zadanie zamknięte musi mieć DOKŁADNIE jedną poprawną odpowiedź – i to tę wpisaną w danych.
// 2) Każda równość liczbowa w rozwiązaniach i lekcjach (np. $9-18+5=-4$) jest przeliczana.
// 3) Każdy punkt zaznaczony na wykresie musi leżeć na narysowanej krzywej albo na osi.
// 4) Każde zadanie musi mieć komplet wyjaśnień, a dział – odpowiednią mieszankę zadań.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tokenize, parseSegment, evaluate, variables, relHolds } from '../js/core/expr.js';
import { evaluate as evaluateShort } from '../js/core/answer-parser.js';
import { compile, graphSVG } from '../js/ui/graph.js';
import { WIDGETS } from '../js/ui/widgets.js';
import { MISTAKE_KINDS } from '../js/core/mistakes.js';
import { plain, num, set, fn } from './latex.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const FOLDER = 'data/matematyka-podstawowa';
const readJSON = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));

let passed = 0, failed = 0;
const ok = (cond, message) => { if (cond) passed++; else { failed++; console.log('  ✗ ' + message); } };

// ---------------------------------------------------------------- pomocnicze

/** Przelicza równości i nierówności między samymi liczbami w jednym wzorze. Zwraca liczbę sprawdzonych par. */
function checkFormula(latex, where) {
  let count = 0;
  for (const part of plain(latex).split(/;|\\\\/)) {
    let node = null;
    try { node = parseSegment(tokenize(part) || []); } catch { /* zapis, którego program nie czyta – pomijamy */ }
    if (!node || node.t !== 'chain') continue;
    for (let i = 0; i < node.rels.length; i++) {
      const A = node.items[i], B = node.items[i + 1];
      const v = variables(B, variables(A));
      if (v.opaque || v.names.size) continue;
      const a = evaluate(A), b = evaluate(B);
      if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
      count++;
      ok(relHolds(node.rels[i], a, b), `${where}: fałszywy rachunek $${latex}$ (${a} ${node.rels[i]} ${b})`);
    }
  }
  return count;
}

let equalities = 0;
/** Sprawdza wszystkie wzory w tekście albo na liście kroków. */
function checkText(value, where) {
  if (!value) return;
  if (Array.isArray(value)) { value.forEach((v) => checkText(v, where)); return; }
  if (typeof value === 'object') { Object.values(value).forEach((v) => checkText(v, where)); return; }
  for (const m of String(value).matchAll(/\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g)) {
    // „$1\ge 5$ (fałsz)” – taki zapis jest celowo nieprawdziwy
    if (!/^\s*\(fałsz/.test(m.input.slice(m.index + m[0].length))) equalities += checkFormula(m[1] ?? m[2], where);
  }
}

let graphs = 0;
/** Punkty muszą leżeć na krzywej lub na osi, a rysunek musi dać się narysować. */
function checkGraph(g, where) {
  if (!g) return;
  graphs++;
  ok(typeof g.alt === 'string' && g.alt.length > 10, `${where}: rysunek bez opisu alt`);
  try { ok(!/NaN|undefined/.test(graphSVG(g)), `${where}: rysunek zawiera błędne współrzędne`); } catch (e) { ok(false, `${where}: ${e.message}`); }
  if (g.kind === 'figure' || g.kind === 'axis') return;
  const curves = (g.curves || []).map((c) => ({ ...c, fn: compile(c.f) }));
  for (const p of g.points || []) {
    const onCurve = curves.some((c) => Math.abs(c.fn(p.x) - p.y) < 1e-6);
    ok(onCurve || p.y === 0, `${where}: punkt (${p.x}, ${p.y}) nie leży na wykresie`);
    ok(p.x >= g.x[0] && p.x <= g.x[1] && p.y >= g.y[0] && p.y <= g.y[1], `${where}: punkt (${p.x}, ${p.y}) poza rysunkiem`);
  }
}

// ---------------------------------------------------------------- działy

const topics = readJSON(`${FOLDER}/topics.json`).topics;
let solved = 0;
/** Pełne sprawdzenie jednego zadania: niezależny wynik, rachunki, rysunki i komplet wyjaśnień. */
function verifyTask(t, answers, sectionIds) {
  const check = answers[t.id];
  if (!check) { ok(false, `${t.id}: brak niezależnego rozwiązania w tests/odpowiedzi/`); return; }
  const before = failed;
  const result = check({ num, set, fn, task: t });
  if (t.type === 'single') {
    // result(odpowiedź) → czy ta odpowiedź jest poprawna
    const good = t.options.map((o, i) => (result(o) ? i : -1)).filter((i) => i >= 0);
    ok(good.length === 1 && good[0] === t.answer, `${t.id}: poprawne odpowiedzi wg programu: [${good}], w danych: ${t.answer}`);
  } else if (t.type === 'truefalse') {
    ok(JSON.stringify(result) === JSON.stringify(t.statements.map((s) => s.answer)), `${t.id}: P/F wg programu: ${result}`);
  } else if (t.type === 'matching') {
    // result[i](j) → czy opis j pasuje do pozycji i
    t.left.forEach((_, i) => {
      const good = t.right.map((_, j) => j).filter((j) => result[i][j]);
      ok(good.length === 1 && good[0] === t.answer[i], `${t.id}: pozycja ${i + 1} pasuje do [${good}], w danych: ${t.answer[i]}`);
    });
  } else if (t.type === 'short') {
    const want = t.answer.map(evaluateShort).sort((a, b) => a - b);
    ok(want.length === result.length && [...result].sort((a, b) => a - b).every((v, i) => Math.abs(v - want[i]) < 1e-9), `${t.id}: program obliczył ${result}, w danych ${t.answer}`);
  } else {
    // otwarte: lista wyników do porównania z polem final albo true dla dowodu
    if (result === true) ok(t.final.length === 0, `${t.id}: dowód nie powinien mieć pola final`);
    else {
      ok(result.length === t.final.length, `${t.id}: inna liczba wyników końcowych`);
      result.forEach((r, i) => {
        const f = t.final[i] ?? '';
        const same = typeof r === 'number' ? Math.abs(num(f) - r) < 1e-9
          : typeof r === 'function' ? [-3, -1, 0, 0.5, 2, 7].every((x) => !Number.isFinite(r(x)) || Math.abs(fn(f)(x) - r(x)) < 1e-9)
            : r.test(set(f));
        ok(same, `${t.id}: wynik ${i + 1} nie zgadza się z obliczeniem programu (${f})`);
        ok(plain(t.solution).replace(/\s/g, '').includes(plain(f).replace(/\s/g, '')), `${t.id}: wyniku ${f} nie ma w odpowiedzi wzorcowej`);
      });
    }
    ok(t.final !== undefined, `${t.id}: zadanie otwarte bez pola final`);
  }
  if (failed === before) solved++;

  // ---- 2) i 3) rachunki i rysunki w wyjaśnieniach (opisy błędów pomijamy – tam rachunki są celowo złe)
  checkText([t.idea, t.steps, t.solution, t.alt, t.verify], t.id);
  checkGraph(t.graph, t.id);
  checkGraph(t.solutionGraph, t.id);

  // ---- 4) komplet wyjaśnień
  ok(t.idea && t.trap && t.verify, `${t.id}: brakuje idea / trap / verify`);
  ok(t.steps.every((s) => s.text && s.why), `${t.id}: krok bez wyjaśnienia „dlaczego”`);
  ok(sectionIds.has(t.lesson), `${t.id}: w lekcji nie ma sekcji „${t.lesson}”`);
  if (t.type === 'single') t.options.forEach((_, i) => ok(i === t.answer || (t.mistakes[i] && t.mistakeKinds[i] in MISTAKE_KINDS), `${t.id}: brak wyjaśnienia złej odpowiedzi ${i}`));
  if (t.type === 'truefalse') ok(t.statements.every((s) => s.why), `${t.id}: zdanie bez wyjaśnienia`);
  if (t.type === 'matching') ok(t.why?.length === t.left.length, `${t.id}: para bez wyjaśnienia`);
  if (t.type === 'short') ok(t.mistakes.length > 0 && t.mistakes.every((m) => m.kind in MISTAKE_KINDS), `${t.id}: błędy bez rodzaju (kind)`);
  if (t.type === 'open') ok(t.points >= 2 && t.noPoints?.length > 0, `${t.id}: zadanie otwarte musi mieć ≥ 2 pkt i listę noPoints`);
  }

for (const topic of topics.filter((t) => t.tasksFile)) {
  console.log(`\n• ${topic.name}`);
  const tasks = readJSON(`${FOLDER}/${topic.tasksFile}`).tasks;
  const lesson = readJSON(`${FOLDER}/lekcje/${topic.id}.json`);
  const sectionIds = new Set(lesson.sections.map((s) => s.id).filter(Boolean));
  const answers = (await import(pathToFileURL(path.join(ROOT, 'tests/odpowiedzi', topic.id + '.mjs')))).default;

  for (const t of tasks) verifyTask(t, answers, sectionIds);

  // ---- mieszanka zadań
  const share = (d) => Math.round((tasks.filter((t) => t.difficulty === d).length / tasks.length) * 100);
  const [easy, mid, hard] = [1, 2, 3].map(share);
  const open = tasks.filter((t) => t.type === 'open');
  ok(tasks.length >= 25, `za mało zadań: ${tasks.length}`);
  ok(Math.abs(easy - 30) <= 7 && Math.abs(mid - 45) <= 7 && Math.abs(hard - 25) <= 7, `proporcje trudności ${easy}/${mid}/${hard}`);
  for (const p of [2, 3, 4]) ok(open.some((t) => t.points === p), `brak zadania otwartego za ${p} pkt`);
  for (const type of ['single', 'truefalse', 'matching', 'short']) ok(tasks.some((t) => t.type === type), `brak zadań typu ${type}`);
  const letters = [0, 1, 2, 3].map((k) => tasks.filter((t) => t.type === 'single' && t.answer === k).length);
  ok(letters.every((n) => n >= 2), `poprawne odpowiedzi ABCD rozłożone nierówno: ${letters}`);
  console.log(`  ${tasks.length} zadań (łatwe ${easy}%, średnie ${mid}%, trudne ${hard}%), w tym ${open.length} otwartych; poprawne A/B/C/D: ${letters.join('/')}`);

  // ---- lekcja
  let questions = 0;
  lesson.sections.forEach((s) => {
    const where = `lekcja ${topic.id}, „${s.title}”`;
    if (s.type !== 'traps' && s.type !== 'quiz') checkText([s.body, s.after, s.idea, s.steps, s.answer], where);
    checkGraph(s.graph, where); checkGraph(s.problemGraph, where);
    if (s.type === 'widget') ok(s.widget in WIDGETS, `${where}: nie ma widżetu ${s.widget}`);
    if (s.type === 'quiz') s.items.forEach((q) => {
      questions++;
      ok(q.answer < q.options.length && q.why.length === q.options.length && new Set(q.options).size === q.options.length, `${where}: błędne pytanie „${q.question}”`);
      checkText(q.why[q.answer], where);
    });
  });
  const count = (type) => lesson.sections.filter((s) => s.type === type).length;
  ok(count('example') >= 6, `lekcja: za mało przykładów (${count('example')})`);
  ok(count('exam') === 1 && count('quiz') >= 4, 'lekcja: brak sekcji „Na maturze” albo mini-sprawdzianów');
  console.log(`  lekcja: ${count('example')} przykładów, ${questions} pytań w mini-sprawdzianach, ${count('widget')} interaktywne wykresy`);

  // odpowiedzi w mini-sprawdzianach – też liczone niezależnie, w kolejności z lekcji
  const quizAnswers = lesson.sections.filter((s) => s.type === 'quiz').flatMap((s) => s.items.map((q) => q));
  ok(answers.quiz.length === quizAnswers.length, `mini-sprawdziany: ${quizAnswers.length} pytań, niezależnych rozwiązań ${answers.quiz.length}`);
  quizAnswers.forEach((q, i) => {
    const good = q.options.map((o, k) => (answers.quiz[i]?.({ num, set, fn })(o) ? k : -1)).filter((k) => k >= 0);
    ok(good.length === 1 && good[0] === q.answer, `mini-sprawdzian „${q.question}”: poprawne wg programu [${good}], w danych ${q.answer}`);
  });
}

// ---------------------------------------------------------------- próbne matury
const sections = new Map(topics.map((t) => [t.id, new Set(readJSON(`${FOLDER}/lekcje/${t.id}.json`).sections.filter((s) => s.id && !s.extra).map((s) => s.id))]));
for (const test of readJSON(`${FOLDER}/tests.json`).tests.filter((t) => t.tasksFile)) {
  const tasks = readJSON(`${FOLDER}/${test.tasksFile}`).tasks;
  const answers = (await import(pathToFileURL(path.join(ROOT, 'tests/odpowiedzi', test.id + '.mjs')))).default;
  console.log(`\n• ${test.name}`);
  for (const t of tasks) verifyTask(t, answers, sections.get(t.topic));
  // struktura arkusza z informatora CKE: 20–25 zadań zamkniętych za 25 pkt, 7–14 otwartych za 25 pkt, 180 minut
  const isOpen = (t) => t.type === 'open' || t.type === 'short';
  const sum = (list) => list.reduce((s, t) => s + t.points, 0);
  const open = tasks.filter(isOpen), closed = tasks.filter((t) => !isOpen(t));
  ok(sum(closed) === 25 && closed.length >= 20 && closed.length <= 25, `${test.id}: zamknięte ${closed.length} zadań, ${sum(closed)} pkt`);
  ok(sum(open) === 25 && open.length >= 7 && open.length <= 14, `${test.id}: otwarte ${open.length} zadań, ${sum(open)} pkt`);
  ok(test.timeLimitMinutes === 180 && test.passPercent === 30, `${test.id}: czas lub próg inny niż na maturze`);
  ok(new Set(tasks.map((t) => t.topic)).size === topics.length, `${test.id}: brakuje któregoś działu`);
  ok(tasks.every((t) => !t.extra), `${test.id}: zadanie spoza wymagań CKE`);
  const letters = [0, 1, 2, 3].map((k) => tasks.filter((t) => t.type === 'single' && t.answer === k).length);
  ok(letters.every((n) => n >= 2 && n <= 5), `${test.id}: rozkład poprawnych odpowiedzi ${letters}`);
  console.log(`  ${closed.length} zamkniętych (${sum(closed)} pkt) + ${open.length} otwartych (${sum(open)} pkt); A/B/C/D: ${letters.join('/')}`);
}

// ---------------------------------------------------------------- widżety: wszystkie ustawienia suwaków
for (const [name, w] of Object.entries(WIDGETS)) {
  const combos = w.params.reduce((list, p) => list.flatMap((v) => {
    const out = [];
    for (let x = p.min; x <= p.max + 1e-9; x += p.step) out.push({ ...v, [p.key || p.name]: x });
    return out;
  }), [{}]);
  const all = (w.choices || []).reduce((list, c) => list.flatMap((v) => c.options.map(([o]) => ({ ...v, [c.name]: o }))), combos);
  const bad = all.filter((v) => { try { return /NaN|undefined/.test(graphSVG(w.graph(v)) + w.info(v).join('')); } catch { return true; } });
  ok(bad.length === 0, `widżet ${name}: błąd dla ustawień ${JSON.stringify(bad[0])}`);
}

console.log(`\nZadania rozwiązane niezależnie i zgodne: ${solved}. Przeliczone równości w wyjaśnieniach: ${equalities}. Sprawdzone rysunki: ${graphs}.`);
console.log(`${failed ? '❌' : '✅'} Zaliczone: ${passed}, błędy: ${failed}`);
process.exit(failed ? 1 : 0);
