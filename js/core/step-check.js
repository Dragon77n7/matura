// Asystent sprawdzania zadań otwartych.
// Czyta rozwiązanie ucznia linijka po linijce i dla każdego zapisu sprawdza:
//   - rachunki na liczbach (16-20 = -4 ✓),
//   - przekształcenia wyrażeń (x²-4x+4 = (x-2)² ✓, (x-2)² = x²-4 ✗),
//   - nierówności prawdziwe dla każdego x ((x-2)² ≥ 0 ✓),
//   - czy podany pierwiastek spełnia równanie (x₁ = 2 ✓),
//   - czy podany zbiór rozwiązań jest poprawny (x ∈ [2,3] ✓).
// Na końcu porównuje to, co znalazł, z kryteriami oceniania zadania i proponuje punkty.
// Komputer nie rozumie słów, dlatego ostateczną ocenę zawsze zatwierdza uczeń.
// Czysta logika (bez DOM) – testowana w tests/sprawdz.mjs.

import {
  tokenize, splitSegments, parseSegment, evaluate, variables, equivalent, holdsForAll, relHolds, close,
  toLatex, segmentLatex,
} from './expr.js';

const FREE = /^[xy]$/;          // niewiadome – nigdy nie są stałymi
const ROOT_NAME = /^x(\d+|0)$/; // x1, x2, x0 – nazwy pierwiastków
const REL_TEX = { '=': '=', '<': '<', '>': '>', '<=': '\\le', '>=': '\\ge', '!=': '\\ne' };
const REVERSE = { '=': '=', '<': '>', '>': '<', '<=': '>=', '>=': '<=', '!=': '!=' };

/** Liczba do pokazania uczniowi (LaTeX, przecinek dziesiętny). */
export function numTex(v) {
  if (v === Infinity) return '\\infty';
  if (v === -Infinity) return '-\\infty';
  if (!Number.isFinite(v)) return '?';
  const r = Math.round(v * 10000) / 10000;
  return String(Object.is(r, -0) ? 0 : r).replace('.', '{,}');
}

const unknownNames = (nodes, env) => {
  const out = { names: new Set(), opaque: false };
  for (const n of nodes) variables(n, out);
  for (const k of Object.keys(env)) out.names.delete(k);
  return out;
};
const withEnv = (node, env, extra = {}) => evaluate(node, { ...env, ...extra });
const pairTex = (a, op, b) => `${toLatex(a)} ${REL_TEX[op]} ${toLatex(b)}`;

/** Czy dwa wyrażenia znaczą to samo (przy znanych stałych)? */
function same(a, b, env) {
  const { names, opaque } = unknownNames([a, b], env);
  if (opaque) return false;
  if (!names.size) return close(withEnv(a, env), withEnv(b, env));
  // znane stałe wstawiamy jako liczby, pozostałe zmienne losujemy
  return equivalent(bindEnv(a, env), bindEnv(b, env), names) === true;
}
/** Wstawia znane stałe do drzewa wyrażenia (żeby equivalent() nie traktował ich jak zmiennych). */
function bindEnv(node, env) {
  if (!node) return node;
  if (node.t === 'var' && node.name in env) return { t: 'num', v: env[node.name] };
  const out = { ...node };
  for (const k of ['a', 'b']) if (node[k]) out[k] = bindEnv(node[k], env);
  return out;
}

/** Łączna relacja między pierwszym a ostatnim elementem łańcucha a = b < c ≤ d. */
function combine(rels) {
  const strict = { '<': '<', '>': '>' };
  let dir = null;
  let isStrict = false;
  for (const r of rels) {
    if (r === '=') continue;
    if (r === '!=') return null;
    const d = r[0];
    if (dir && dir !== d) return null;
    dir = d;
    if (strict[r]) isStrict = true;
  }
  if (!dir) return '=';
  return isStrict ? dir : dir + '=';
}

/** Czy relacja ucznia jest co najmniej tak mocna jak wymagana (np. > wystarcza tam, gdzie trzeba ≥)? */
const implies = (have, need) => have === need || (need === '>=' && have === '>') || (need === '<=' && have === '<');

// ---------------------------------------------------------------- zbiory rozwiązań

/** Pierwiastki funkcji jednej zmiennej g(v) w przedziale [-100, 100]. */
function findRoots(g) {
  const roots = [];
  const add = (r) => { if (!roots.some((x) => Math.abs(x - r) < 1e-6)) roots.push(r); };
  const N = 20000;
  const at = (k) => k / 100 - 100;
  let prevV = at(0), prevG = g(prevV);
  const vals = [prevG];
  for (let k = 1; k <= N; k++) {
    const v = at(k), y = g(v);
    vals.push(y);
    if (Number.isFinite(y) && Math.abs(y) < 1e-12) add(v);
    else if (Number.isFinite(y) && Number.isFinite(prevG) && Math.sign(y) !== Math.sign(prevG) && prevG !== 0) {
      let lo = prevV, hi = v, glo = prevG;
      for (let it = 0; it < 80; it++) {
        const mid = (lo + hi) / 2, gm = g(mid);
        if (Math.sign(gm) === Math.sign(glo)) { lo = mid; glo = gm; } else hi = mid;
      }
      // przy funkcjach z „przeskokiem” (1/x) zmiana znaku nie musi być pierwiastkiem
      if (Math.abs(g((lo + hi) / 2)) < 1e-6) add((lo + hi) / 2);
    }
    prevV = v; prevG = y;
  }
  // pierwiastki podwójne (wykres dotyka osi): minimum |g| blisko zera
  for (let k = 1; k < N; k++) {
    const a = Math.abs(vals[k - 1]), b = Math.abs(vals[k]), c = Math.abs(vals[k + 1]);
    if (b <= a && b <= c && b < 0.05 && b > 1e-12) {
      let lo = at(k - 1), hi = at(k + 1);
      for (let it = 0; it < 100; it++) {
        const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3;
        if (Math.abs(g(m1)) < Math.abs(g(m2))) hi = m2; else lo = m1;
      }
      const r = (lo + hi) / 2;
      if (Math.abs(g(r)) < 1e-9) add(r);
    }
  }
  return roots.sort((x, y) => x - y);
}

/**
 * Problem (równanie lub nierówność z jedną niewiadomą) → { name, roots, member(v) }.
 * Zwraca null, gdy niewiadomych jest więcej niż jedna.
 */
function solveProblem(p, env) {
  const { names, opaque } = unknownNames([p.L, p.R], env);
  if (opaque || names.size !== 1) return null;
  const name = [...names][0];
  const g = (v) => withEnv(p.L, env, { [name]: v }) - withEnv(p.R, env, { [name]: v });
  const roots = findRoots(g);
  const member = (v) => {
    const a = withEnv(p.L, env, { [name]: v }), b = withEnv(p.R, env, { [name]: v });
    return Number.isFinite(a) && Number.isFinite(b) && relHolds(p.op, a, b);
  };
  return { name, roots, member };
}

/** Czy dwa zbiory liczb są równe? Sprawdzamy ważne punkty i punkty pomiędzy nimi. */
function sameSet(memberA, memberB, points) {
  const pts = [...new Set(points.filter(Number.isFinite).map((v) => Math.round(v * 1e9) / 1e9))].sort((a, b) => a - b);
  const tests = [];
  if (!pts.length) tests.push(-7.3, 0, 0.5, 8.1);
  pts.forEach((p, i) => {
    tests.push(p);
    if (i === 0) tests.push(p - 1, p - 1000);
    if (i === pts.length - 1) tests.push(p + 1, p + 1000);
    else tests.push((p + pts[i + 1]) / 2);
  });
  return tests.every((v) => memberA(v) === memberB(v));
}

// ---------------------------------------------------------------- analiza rozwiązania

/** Podział elementów kawałka matematycznego na osobne zapisy w miejscach „,” i „;” poza nawiasami. */
function splitStatements(tokens) {
  const out = [[]];
  const next = (tk) => tokens[tokens.indexOf(tk) + 1];
  let depth = 0;
  for (const tk of tokens) {
    if (tk.t === 'open') depth++;
    if (tk.t === 'close') depth = Math.max(0, depth - 1);
    if (tk.t === 'sep' && depth === 0) { out.push([]); continue; }
    // „x1=2 x2=3”: nowa nazwa z „=” po zakończonym zapisie zaczyna nowy zapis (zamiast mnożenia 2·x2)
    const cur = out[out.length - 1];
    const last = cur[cur.length - 1];
    if (depth === 0 && tk.t === 'id' && next(tk)?.t === 'rel' && cur.some((x) => x.t === 'rel') && last && ['num', 'id', 'close', 'pi'].includes(last.t)) out.push([]);
    out[out.length - 1].push(tk);
  }
  return out.filter((x) => x.length);
}

/** Zapis elementów z powrotem jako tekst (gdy nie da się ich odczytać). */
function tokensText(tokens) {
  return tokens.map((t) => t.raw ?? t.name ?? t.op ?? t.ch ?? { sep: ',', in: '∈', union: '∪', sqrt: '√', pi: 'π', inf: '∞', bar: '|', percent: '%', func: '' }[t.t] ?? '').join(' ');
}

/**
 * Analiza całego rozwiązania.
 * task.check (opcjonalnie): { target: "x^2-5x+6<=0", env: { a: 1, b: -5, c: 6 } }
 * Wynik: { lines: [{ parts, marks, status }], facts, summary }
 */
export function analyzeSolution(text, task = {}) {
  const cfg = task.check || {};
  const env = { ...(cfg.env || {}) };
  const taskNames = new Set(Object.keys(cfg.env || {})); // stałe podane w zadaniu (a, b, c)
  const facts = { exprs: [], pairs: [], roots: [], claims: [], text: String(text || '').toLowerCase(), errors: 0 };
  let lastEq = null;    // ostatnie równanie z niewiadomą
  let lastIneq = null;  // ostatnia nierówność z niewiadomą
  let taskExpr = null;  // wyrażenie z treści zadania, które uczeń przekształca (np. x²-4x+5)
  if (cfg.target) {
    const t = parseProblem(cfg.target);
    if (t) (t.op === '=' ? (lastEq = t) : (lastIneq = t));
    if (t) taskExpr = t.L;
  }
  let prevLast = null;  // ostatnie wyrażenie poprzedniego zapisu (do linii zaczynających się od „=”)
  const lines = [];

  for (const raw of String(text || '').split(/\r?\n/)) {
    if (!raw.trim()) continue;
    const line = { raw, parts: [], marks: [] };
    const mark = (status, msg) => { if (!line.marks.some((m) => m.msg === msg)) line.marks.push({ status, msg }); if (status === 'bad') facts.errors++; };
    const lineClaims = [];
    let joinAnd = false;
    const tokens = tokenize(raw) || [];

    for (const seg of splitSegments(tokens)) {
      if (seg.kind === 'text') {
        line.parts.push({ kind: 'text', text: seg.tokens.map((t) => t.raw).join(' ').replace(/ ([.,:;!?])/g, '$1') });
        if (seg.tokens.some((t) => /^(i|oraz)$/i.test(t.raw))) joinAnd = true;
        continue;
      }
      splitStatements(seg.tokens).forEach((stmt, si) => {
        if (si > 0) line.parts.push({ kind: 'text', text: ',' });
        let toks = stmt;
        const continued = toks[0]?.t === 'rel' && prevLast;
        if (continued) toks = [{ t: 'id', name: '§' }, ...toks];
        const node = parseSegment(toks);
        if (!node) {
          line.parts.push({ kind: 'raw', text: tokensText(stmt) });
          if (stmt.some((t) => t.t === 'op' || t.t === 'rel' || t.t === 'open')) {
            mark('warn', `Nie rozumiem zapisu „${tokensText(stmt)}”. Sprawdź nawiasy i znaki (zobacz „Jak zapisywać matematykę”).`);
          }
          return;
        }
        if (continued) node.items[0] = prevLast;
        line.parts.push({ kind: 'math', latex: continued ? node.rels.map((r, i) => `${REL_TEX[r]} ${toLatex(node.items[i + 1])}`).join(' ') : segmentLatex(node) });
        const known = [taskExpr, prevLast].filter(Boolean);
        const claim = analyzeNode(node, { env, facts, mark, known, taskNames, getEq: () => lastEq, getIneq: () => lastIneq, setProblem });
        if (claim) lineClaims.push(claim);
        if (node.t === 'chain') prevLast = node.items[node.items.length - 1];
      });
    }

    // zbiór podany w tej linii (np. „x ≤ 1 lub x ≥ 4”, „x ∈ [2,3]”)
    if (lineClaims.length) {
      const sets = lineClaims;
      const member = joinAnd ? (v) => sets.every((c) => c.member(v)) : (v) => sets.some((c) => c.member(v));
      const kind = sets.every((c) => c.kind === 'points') ? 'points' : 'range';
      const points = sets.flatMap((c) => c.points);
      const claim = { kind, member, points };
      facts.claims.push(claim);
      checkClaim(claim, { env, mark, lastEq, lastIneq });
    }

    line.status = line.marks.some((m) => m.status === 'bad') ? 'bad'
      : line.marks.some((m) => m.status === 'warn') ? 'warn'
        : line.marks.some((m) => m.status === 'ok') ? 'ok' : 'none';
    lines.push(line);
  }

  function setProblem(p, markFn) {
    const prev = p.op === '=' ? lastEq : lastIneq;
    if (prev && !prev.fromTask) {
      const a = solveProblem(prev, env), b = solveProblem(p, env);
      if (a && b && a.name === b.name) {
        const ok = p.op === '='
          ? a.roots.length === b.roots.length && a.roots.every((r, i) => Math.abs(r - b.roots[i]) < 1e-5)
          : sameSet(a.member, b.member, [...a.roots, ...b.roots]);
        if (ok) markFn('ok', 'przekształcenie równoważne – te same rozwiązania co wyżej');
        else markFn('warn', `Ten zapis ma inne rozwiązania niż $${pairTex(prev.L, prev.op, prev.R)}$ wyżej. Jeśli to przekształcenie tamtego zapisu – jest w nim błąd.`);
      }
    }
    if (p.op === '=') lastEq = p; else lastIneq = p;
  }

  const ok = lines.filter((l) => l.status === 'ok').length;
  const bad = lines.filter((l) => l.status === 'bad').length;
  return { lines, facts, summary: { ok, bad, warn: lines.filter((l) => l.status === 'warn').length, total: lines.length } };
}

/** „x^2-5x+6<=0” → { L, op, R }. */
export function parseProblem(src) {
  const node = parseSegment(tokenize(src) || []);
  if (!node || node.t !== 'chain' || node.items.length !== 2) return null;
  return { L: node.items[0], op: node.rels[0], R: node.items[1], fromTask: true };
}

/** Analiza jednego odczytanego zapisu. Zwraca „deklarację zbioru”, jeśli zapis nią jest (x ∈ …, x ≥ 3, x = 2). */
function analyzeNode(node, ctx) {
  const { env, facts, mark } = ctx;

  if (node.t === 'in' || node.t === 'intervals' || node.t === 'set') {
    const target = node.t === 'in' ? node.target : node;
    if (target.t === 'set') {
      const vals = target.items.map((it) => withEnv(it, env));
      return { kind: 'points', points: vals, member: (v) => vals.some((x) => close(x, v)) };
    }
    const list = target.list.map((iv) => ({ ...iv, a: withEnv(iv.a, env), b: withEnv(iv.b, env) }));
    if (list.some((iv) => Number.isNaN(iv.a) || Number.isNaN(iv.b))) return null;
    for (const iv of list) {
      if (iv.a > iv.b) mark('bad', 'Lewy koniec przedziału musi być mniejszy od prawego.');
      if ((iv.a === -Infinity && iv.leftClosed) || (iv.b === Infinity && iv.rightClosed)) mark('warn', 'Przy $\\infty$ nawias jest zawsze okrągły (nieskończoność nie należy do przedziału).');
    }
    return {
      kind: 'range',
      points: list.flatMap((iv) => [iv.a, iv.b]),
      member: (v) => list.some((iv) => (iv.leftClosed ? v >= iv.a || close(v, iv.a) : v > iv.a && !close(v, iv.a))
        && (iv.rightClosed ? v <= iv.b || close(v, iv.b) : v < iv.b && !close(v, iv.b))),
    };
  }

  // ---- łańcuch: wyrażenie, równanie, nierówność, a = b = c < d …
  const { items, rels } = node;
  facts.exprs.push(...items);
  if (!rels.length) return null;

  // Deklaracja: x = 2, x₁ = (5-1)/2 = 2, 2 ≤ x ≤ 3, x > -1 (dokładnie jedna niewiadoma stoi sama, reszta to liczby)
  const lone = items.map((it, i) => (it.t === 'var' && (FREE.test(it.name) || ROOT_NAME.test(it.name)) && !(it.name in env) ? i : -1)).filter((i) => i >= 0);
  const others = items.filter((_, i) => !lone.includes(i));
  if (lone.length === 1 && others.every((it) => !unknownNames([it], env).names.size && !unknownNames([it], env).opaque)) {
    const name = items[lone[0]].name;
    // najpierw rachunki między liczbami w łańcuchu
    for (let i = 0; i < rels.length; i++) {
      if (i === lone[0] || i + 1 === lone[0]) continue;
      checkNumeric(items[i], rels[i], items[i + 1], env, mark);
    }
    const values = others.map((it) => withEnv(it, env));
    if (rels.every((r) => r === '=')) {
      const v = values[values.length - 1];
      checkRoot(name, v, ctx);
      return { kind: 'points', points: [v], member: (x) => close(x, v) };
    }
    if (ROOT_NAME.test(name)) return null;
    const member = (x) => {
      const vals = items.map((it, i) => (i === lone[0] ? x : withEnv(it, env)));
      return rels.every((r, i) => relHolds(r, vals[i], vals[i + 1]));
    };
    return { kind: 'range', points: values, member };
  }

  // Zwykły łańcuch – sprawdzamy kolejne pary
  const status = [];
  let defineName = null;
  for (let i = 0; i < rels.length; i++) {
    const A = items[i], op = rels[i], B = items[i + 1];
    const { names, opaque } = unknownNames([A, B], env);
    if (opaque) { status.push('skip'); continue; }

    // definicja: Δ = b² - 4ac, p = -b/(2a)
    // (stałą zdefiniowaną wcześniej przez ucznia można policzyć jeszcze raz – np. po poprawieniu błędu)
    if (i === 0 && op === '=' && A.t === 'var' && !FREE.test(A.name) && !ROOT_NAME.test(A.name) && !ctx.taskNames.has(A.name)) {
      defineName = A.name;
      status.push('def');
      continue;
    }
    const namesNoDef = [...names].filter((n) => n !== defineName);
    if (!namesNoDef.length && !names.has(defineName)) {
      status.push(checkNumeric(A, op, B, env, mark) ? 'ok' : 'bad');
      continue;
    }
    if (names.has(defineName) && !namesNoDef.length) {
      // np. „Δ = 1, √Δ = 1” w jednym łańcuchu – policzymy po zdefiniowaniu
      status.push('later');
      continue;
    }

    // wyrażenia z niewiadomą
    const a = bindEnv(A, env), b = bindEnv(B, env);
    const isLast = i === rels.length - 1;
    const prevOk = status.every((s) => s === 'ok' || s === 'def' || s === 'skip');
    if (op === '=') {
      const eq = equivalent(a, b, new Set(namesNoDef));
      if (eq === true) { status.push('ok'); mark('ok', 'przekształcenie poprawne'); continue; }
      if (eq === null) { status.push('skip'); continue; }
    } else if (op !== '!=') {
      if (holdsForAll(op, a, b, new Set(namesNoDef))) {
        status.push('ok');
        mark('ok', `prawdziwe dla każdej wartości $${namesNoDef.map((n) => toLatex({ t: 'var', name: n })).join(',')}$`);
        continue;
      }
    }
    // „wyrażenie z zadania = coś z x” to przekształcenie, a nie równanie do rozwiązania
    const transforming = op === '=' && unknownNames([B], env).names.size > 0
      && ctx.known.some((k) => same(k, A, env) || same(k, B, env));
    if (isLast && prevOk && !transforming && op === '=' && looksLikeExpansion(a, b, namesNoDef)) {
      // (x-2)² = x²-4: obie strony „kwadratowe” z tym samym x² – to raczej źle rozwinięty wzór niż równanie
      status.push('problem');
      mark('warn', counterexample(A, op, B, env, namesNoDef).replace('Te wyrażenia nie są równe – sprawdź przekształcenie.', 'Jeśli to przekształcenie (np. wzór skróconego mnożenia), to jest w nim błąd – obie strony nie są równe.')
        + ' Jeśli to równanie do rozwiązania – zignoruj tę uwagę.');
      continue;
    }
    if (isLast && prevOk && !transforming) {
      // to jest równanie / nierówność do rozwiązania, a nie przekształcenie
      status.push('problem');
      ctx.setProblem({ L: A, op, R: B }, mark);
      continue;
    }
    status.push('bad');
    mark('bad', counterexample(A, op, B, env, namesNoDef));
  }

  // zapamiętaj zdefiniowaną stałą (ostatnia wartość liczbowa w łańcuchu)
  if (defineName) {
    let val = NaN;
    for (let i = items.length - 1; i >= 1 && !Number.isFinite(val); i--) {
      if (i < rels.length + 1 && rels.slice(0, i).every((r) => r === '=')) val = withEnv(items[i], env);
    }
    if (Number.isFinite(val)) {
      env[defineName] = val;
      for (let i = 0; i < rels.length; i++) {
        if (status[i] !== 'later') continue;
        status[i] = checkNumeric(items[i], rels[i], items[i + 1], env, mark) ? 'ok' : 'bad';
      }
    }
  }

  // Zapamiętaj sprawdzone fakty (pary elementów łańcucha) – potrzebne do kryteriów.
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const span = status.slice(i, j);
      if (!span.every((s) => s === 'ok' || s === 'def')) continue;
      const op = combine(rels.slice(i, j));
      if (op) facts.pairs.push({ A: items[i], op, B: items[j] });
    }
  }
  return null;
}

/** Stopień wielomianu (NaN, gdy to nie wielomian). */
function degree(n) {
  switch (n.t) {
    case 'num': case 'pi': return 0;
    case 'var': return 1;
    case 'par': case 'neg': return degree(n.a);
    case 'bin':
      if (n.op === '+' || n.op === '-') return Math.max(degree(n.a), degree(n.b));
      if (n.op === '*') return degree(n.a) + degree(n.b);
      if (n.op === '/') return degree(n.b) === 0 ? degree(n.a) : NaN;
      if (n.op === '^' && n.b.t === 'num' && Number.isInteger(n.b.v) && n.b.v >= 0) return degree(n.a) * n.b.v;
      return NaN;
  }
  return NaN;
}

/** Obie strony to wielomiany jednej zmiennej stopnia ≥ 2 z tym samym najwyższym wyrazem? */
function looksLikeExpansion(a, b, names) {
  if (names.length !== 1) return false;
  const da = degree(a), db = degree(b);
  if (!(da >= 2) || da !== db) return false;
  const T = 1e4, n = names[0];
  const ratio = evaluate(a, { [n]: T }) / evaluate(b, { [n]: T });
  return Math.abs(ratio - 1) < 1e-2;
}

/** Rachunek na liczbach: czy lewa i prawa strona się zgadzają? */
function checkNumeric(A, op, B, env, mark) {
  const x = withEnv(A, env), y = withEnv(B, env);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return true;
  if (relHolds(op, x, y)) { mark('ok', op === '=' ? 'rachunek się zgadza' : 'porównanie liczb poprawne'); return true; }
  mark('bad', op === '='
    ? `Błąd rachunkowy: $${toLatex(A)}$ to $${numTex(x)}$, a nie $${numTex(y)}$.`
    : `To nieprawda: $${numTex(x)} ${REL_TEX[op]} ${numTex(y)}$ jest fałszywe.`);
  return false;
}

/** Komunikat z przykładem liczby, dla której przekształcenie nie działa. */
function counterexample(A, op, B, env, names) {
  const tries = [1, 2, 3, -1, 0.5, 5];
  for (const v of tries) {
    const extra = Object.fromEntries(names.map((n, k) => [n, v + k]));
    const x = withEnv(A, env, extra), y = withEnv(B, env, extra);
    if (Number.isFinite(x) && Number.isFinite(y) && !relHolds(op, x, y)) {
      const at = names.map((n, k) => `${toLatex({ t: 'var', name: n })}=${numTex(v + k)}`).join(',\\ ');
      return op === '='
        ? `Te wyrażenia nie są równe – sprawdź przekształcenie. Np. dla $${at}$: lewa strona $=${numTex(x)}$, prawa $=${numTex(y)}$.`
        : `Ta nierówność nie zachodzi zawsze – np. dla $${at}$: $${numTex(x)} ${REL_TEX[op]} ${numTex(y)}$ jest fałszywe.`;
    }
  }
  return 'Ten zapis wygląda na błędny – sprawdź przekształcenie.';
}

/** Czy podana liczba jest rozwiązaniem ostatniego równania (albo miejscem zerowym w nierówności)? */
function checkRoot(name, v, ctx) {
  const { env, facts, mark } = ctx;
  const p = ctx.getEq() || ctx.getIneq();
  const entry = { name, value: v, ok: null };
  facts.roots.push(entry);
  if (!p || !Number.isFinite(v)) return;
  const sol = solveProblem(p, env);
  if (!sol) return;
  const a = withEnv(p.L, env, { [sol.name]: v }), b = withEnv(p.R, env, { [sol.name]: v });
  const eqTex = p.op === '=' ? pairTex(p.L, '=', p.R) : `${toLatex(p.L)} = ${toLatex(p.R)}`;
  entry.ok = Number.isFinite(a) && Number.isFinite(b) && close(a, b);
  const who = `$${toLatex({ t: 'var', name })}=${numTex(v)}$`;
  if (entry.ok) mark('ok', `${who} spełnia równanie $${eqTex}$`);
  else mark('bad', `${who} nie spełnia równania $${eqTex}$: po wstawieniu wychodzi $${numTex(a)}$ i $${numTex(b)}$.`);
}

/** Porównanie podanego zbioru z prawdziwym zbiorem rozwiązań. */
function checkClaim(claim, { env, mark, lastEq, lastIneq }) {
  if (claim.kind === 'points') {
    const p = lastEq || (lastIneq && { ...lastIneq, op: '=' });
    const sol = p && solveProblem({ ...p, op: '=' }, env);
    if (sol && sol.roots.length && sol.roots.length <= 6 && sol.roots.every((r) => claim.member(r)) && claim.points.length >= sol.roots.length) {
      mark('ok', sol.roots.length > 1 ? 'znaleziono wszystkie rozwiązania równania' : 'to jedyne rozwiązanie równania');
    }
    return;
  }
  if (!lastIneq) return;
  const sol = solveProblem(lastIneq, env);
  if (!sol) return;
  const probTex = pairTex(lastIneq.L, lastIneq.op, lastIneq.R);
  if (sameSet(claim.member, sol.member, [...claim.points, ...sol.roots])) {
    mark('ok', `poprawny zbiór rozwiązań nierówności $${probTex}$`);
    return;
  }
  // te same przedziały, inne tylko końce → podpowiedź o nawiasach
  const pts = [...claim.points, ...sol.roots].filter(Number.isFinite);
  const almost = pts.length && sameSet((v) => pts.some((p) => close(p, v)) ? true : claim.member(v), (v) => pts.some((p) => close(p, v)) ? true : sol.member(v), pts);
  mark('bad', almost
    ? `Przedziały są dobre, ale sprawdź końce: przy nierówności ${/=/.test(lastIneq.op) ? 'nieostrej ($\\le$, $\\ge$) końce NALEŻĄ do zbioru – nawias kwadratowy' : 'ostrej ($<$, $>$) końce NIE należą do zbioru – nawias okrągły'}.`
    : `To nie jest zbiór rozwiązań nierówności $${probTex}$. Sprawdź miejsca zerowe i kierunek ramion paraboli (szkic!).`);
}

// ---------------------------------------------------------------- propozycja punktów

/**
 * Sprawdza kryteria zadania (pole „auto” przy kryterium) i proponuje punkty.
 * auto = lista wariantów; wariant = lista warunków, które muszą zajść jednocześnie:
 *   { "claim": "Δ<0" }          – uczeń poprawnie zapisał taką zależność (także w łańcuchu, np. Δ = 16-20 = -4 < 0)
 *   { "form": "(x-2)^2+1" }     – uczeń zapisał wyrażenie równe temu i o takiej samej budowie (kwadrat nawiasu)
 *   { "roots": [2, 3] }         – uczeń podał te pierwiastki
 *   { "solution": "x^2-5x+6<=0" } – uczeń podał poprawny zbiór rozwiązań tej nierówności
 *   { "text": ["ramiona w gór"] } – w rozwiązaniu jest któryś z tych fragmentów tekstu
 */
export function proposeScore(task, analysis) {
  const env = { ...(task.check?.env || {}) };
  const met = (task.criteria || []).map((c) => !!c.auto && c.auto.some((variant) => variant.every((cond) => condition(cond, analysis.facts, env))));
  const points = (task.criteria || []).reduce((s, c, i) => s + (met[i] ? c.points : 0), 0);
  return { met, points, available: (task.criteria || []).some((c) => c.auto) };
}

const hasSquareOfPar = (n) => !!n && ((n.t === 'bin' && n.op === '^' && n.a.t === 'par') || ['a', 'b'].some((k) => hasSquareOfPar(n[k])));

function condition(cond, facts, env) {
  if (cond.claim) {
    const p = parseProblem(cond.claim);
    if (!p) return false;
    return facts.pairs.some((f) =>
      (implies(f.op, p.op) && same(f.A, p.L, env) && same(f.B, p.R, env))
      || (implies(REVERSE[f.op], p.op) && same(f.B, p.L, env) && same(f.A, p.R, env)));
  }
  if (cond.form) {
    const target = parseSegment(tokenize(cond.form) || []);
    if (!target || target.t !== 'chain') return false;
    const t = target.items[0];
    return facts.exprs.some((e) => hasSquareOfPar(e) === hasSquareOfPar(t) && same(e, t, env));
  }
  if (cond.roots) return cond.roots.every((r) => facts.roots.some((x) => close(x.value, r) && x.ok !== false));
  if (cond.solution) {
    const p = parseProblem(cond.solution);
    const sol = p && solveProblem(p, env);
    if (!sol) return false;
    return facts.claims.some((c) => c.kind === 'range' && sameSet(c.member, sol.member, [...c.points, ...sol.roots]));
  }
  if (cond.text) return cond.text.some((t) => facts.text.includes(t.toLowerCase()));
  return false;
}
