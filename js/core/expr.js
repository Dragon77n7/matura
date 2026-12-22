// Czytanie zapisu matematycznego ucznia: wyrażenia ze zmiennymi, równania, nierówności,
// przedziały i zbiory. Zamienia tekst w „drzewo wyrażenia” (AST), które można:
//   - obliczyć dla podanych wartości zmiennych (evaluate),
//   - zamienić na LaTeX do ładnego wyświetlenia (toLatex).
// Czysta logika (bez DOM) – testowana w tests/sprawdz.mjs.
//
// Przykłady zapisu, które rozumie: x^2-4x+5, (x-2)², 2x(x+1), √(x+1), sqrt(2), x1=2, Δ=b^2-4ac,
// x ∈ [2,3], x∈<2;3>, (-∞,-2)∪(3,∞), {1;2}, 2<=x<=3, |x-3|<2.

const SUBSCRIPTS = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' };

/** Ujednolicenie znaków: różne minusy, potęgi ², ≥, √, „delta”, „pi” itd. */
export function prepare(raw) {
  return String(raw ?? '')
    .replace(/[−–—]/g, '-')
    .replace(/[·×⋅]/g, '*')
    .replace(/÷/g, '/')
    .replace(/²/g, '^2').replace(/³/g, '^3')
    .replace(/[₀-₉]/g, (c) => SUBSCRIPTS[c])
    .replace(/≥|⩾/g, '>=').replace(/≤|⩽/g, '<=').replace(/≠/g, '!=')
    .replace(/⟨/g, '<').replace(/⟩/g, '>')
    .replace(/°/g, '')
    .replace(/\bsqrt\b/gi, '√')
    .replace(/\bpi\b/gi, 'π')
    .replace(/\bdelta\b/gi, 'Δ')
    .replace(/\binf(?:inity)?\b|∞/gi, '∞');
}

// Krótkie słowa, które NIE są iloczynem zmiennych (np. „to” to nie t·o).
const SHORT_WORDS = new Set(['to', 'bo', 'lub', 'dla', 'gdy', 'czy', 'jest', 'nie', 'tak', 'np', 'tj', 'ze', 'co', 'na', 'do', 'po',
  'od', 'ale', 'jak', 'aby', 'sie', 'tu', 'te', 'ta', 'ten', 'min', 'max', 'pkt', 'oraz', 'mamy', 'wiec', 'jej', 'ich', 'ma', 'sa', 'odp', 'ok', 'cnd', 'cbd', 'cbdu', 'dla', 'zas', 'nad', 'pod', 'ox', 'oy', 'dwa', 'raz', 'tym', 'tej']);
// Jednoliterowe słowa po polsku („x=2 i x=3”, „w przedziale”) – gdy stoją osobno między spacjami.
const SINGLE_WORDS = new Set(['i', 'w', 'z', 'o', 'u']);
const FUNCS = new Set(['sin', 'cos', 'tg', 'tan', 'ctg']);
const CALLABLE = new Set(['f', 'g', 'h']); // f(2), g(x) – wartości funkcji (traktowane jako nieznane)
const LETTER = /[A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż]/;
const POLISH = /[ĄĆĘŁŃÓŚŹŻąćęłńóśźż]/;

/**
 * Podział linijki na elementy. Słowa (np. „więc”, „bo”, „postać”) dostają typ 'word'
 * i dzielą linijkę na kawałki matematyczne.
 */
export function tokenize(line) {
  const s = prepare(line);
  const tokens = [];
  let depth = 0;      // głębokość nawiasów – w nawiasie przecinek oddziela liczby, poza nim jest przecinkiem dziesiętnym
  let angle = 0;      // nawiasy kątowe przedziałów: <2;3>
  let i = 0;
  const prev = () => tokens[tokens.length - 1];
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    // liczba (przecinek dziesiętny tylko poza nawiasami i bez spacji: 2,5)
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(s[i + 1] || ''))) {
      let j = i;
      while (j < s.length && /[0-9.]/.test(s[j])) j++;
      if (depth === 0 && angle === 0 && s[j] === ',' && /[0-9]/.test(s[j + 1] || '')) {
        j++;
        while (j < s.length && /[0-9]/.test(s[j])) j++;
      }
      const v = Number(s.slice(i, j).replace(',', '.'));
      if (!Number.isFinite(v)) return null;
      tokens.push({ t: 'num', v, raw: s.slice(i, j) });
      i = j;
      continue;
    }
    if (LETTER.test(c)) {
      let j = i;
      while (j < s.length && LETTER.test(s[j])) j++;
      const word = s.slice(i, j);
      const lower = word.toLowerCase();
      const spaced = (i === 0 || /\s/.test(s[i - 1])) && (j === s.length || /\s/.test(s[j]));
      if (word.length === 1) {
        if (SINGLE_WORDS.has(lower) && spaced) { tokens.push({ t: 'word', raw: word }); i = j; continue; }
        // indeks dolny: x1, x_1, a_n
        let name = word;
        let k = j;
        if (s[k] === '_') k++;
        let m = k;
        while (m < s.length && /[0-9]/.test(s[m])) m++;
        if (m > k) { name += s.slice(k, m); j = m; }
        else if (s[j] === '_' && /[a-z]/.test(s[j + 1] || '')) { name += s[j + 1]; j += 2; }
        tokens.push({ t: CALLABLE.has(word) && s[j] === '(' ? 'callname' : 'id', name });
        i = j;
        continue;
      }
      if (FUNCS.has(lower)) { tokens.push({ t: 'func', name: lower === 'tan' ? 'tg' : lower }); i = j; continue; }
      // krótki ciąg liter bez polskich znaków, który nie jest słowem → iloczyn zmiennych (4ac → 4·a·c)
      if (word.length <= 3 && !POLISH.test(word) && !SHORT_WORDS.has(lower)) {
        for (const ch of word) tokens.push({ t: 'id', name: ch });
        i = j;
        continue;
      }
      tokens.push({ t: 'word', raw: word });
      i = j;
      continue;
    }
    const two = s.slice(i, i + 2);
    if (two === '<=' || two === '>=' || two === '!=') { tokens.push({ t: 'rel', op: two }); i += 2; continue; }
    if (c === '<') {
      // „<” po ∈ albo na początku kawałka to nawias przedziału, np. x∈<2;3>
      const p = prev();
      if (!p || p.t === 'in' || p.t === 'word' || p.t === 'union') { tokens.push({ t: 'open', ch: '<' }); angle++; i++; continue; }
      tokens.push({ t: 'rel', op: '<' }); i++; continue;
    }
    if (c === '>') {
      if (angle > 0) { tokens.push({ t: 'close', ch: '>' }); angle--; i++; continue; }
      tokens.push({ t: 'rel', op: '>' }); i++; continue;
    }
    if (c === '=') { tokens.push({ t: 'rel', op: '=' }); i++; continue; }
    if ('([{'.includes(c)) { tokens.push({ t: 'open', ch: c }); depth++; i++; continue; }
    if (')]}'.includes(c)) {
      tokens.push({ t: 'close', ch: c });
      // przedział <2;3) zamykany innym nawiasem niż „>”
      if (depth === 0 && angle > 0) angle--; else depth = Math.max(0, depth - 1);
      i++;
      continue;
    }
    if (c === ',' || c === ';') { tokens.push({ t: 'sep' }); i++; continue; }
    if (c === '∈') { tokens.push({ t: 'in' }); i++; continue; }
    if (c === '∪') { tokens.push({ t: 'union' }); i++; continue; }
    if ('+-*/^'.includes(c)) { tokens.push({ t: 'op', op: c }); i++; continue; }
    if (c === '√') { tokens.push({ t: 'sqrt' }); i++; continue; }
    if (c === 'π') { tokens.push({ t: 'pi' }); i++; continue; }
    if (c === '∞') { tokens.push({ t: 'inf' }); i++; continue; }
    if (c === 'Δ') { tokens.push({ t: 'id', name: 'Δ' }); i++; continue; }
    if (c === '|') { tokens.push({ t: 'bar' }); i++; continue; }
    if (c === '%') { tokens.push({ t: 'percent' }); i++; continue; }
    // dwukropek ze spacją za nim („Odp: …”) to tekst, bez spacji (6:2) – dzielenie
    if (c === ':') { tokens.push(/\s/.test(s[i + 1] || ' ') ? { t: 'word', raw: ':' } : { t: 'op', op: '/' }); i++; continue; }
    // inne znaki (kropka na końcu zdania, wykrzyknik…) traktujemy jak tekst
    tokens.push({ t: 'word', raw: c });
    i++;
  }
  return tokens;
}

/** Podział elementów linijki na kawałki: tekst (słowa) i matematyka. */
export function splitSegments(tokens) {
  const segs = [];
  let cur = null;
  for (const tk of tokens) {
    const kind = tk.t === 'word' ? 'text' : 'math';
    if (!cur || cur.kind !== kind) { cur = { kind, tokens: [] }; segs.push(cur); }
    cur.tokens.push(tk);
  }
  return segs;
}

// ---------------------------------------------------------------- parser

/**
 * Parsuje kawałek matematyczny. Zwraca jeden z węzłów:
 *   { t:'chain', items:[wyrażenia], rels:['=','<=',…] }   – równanie, nierówność albo samo wyrażenie
 *   { t:'in', name, target }                             – x ∈ przedział/zbiór
 *   { t:'intervals', list } / { t:'set', items }          – sam przedział albo zbiór
 * albo null, gdy zapisu nie da się odczytać.
 */
export function parseSegment(tokens) {
  let pos = 0;
  const peek = (k = 0) => tokens[pos + k];
  const take = () => tokens[pos++];
  const fail = (msg) => { throw new Error(msg); };
  const startsPrimary = (tk) => tk && (tk.t === 'num' || tk.t === 'id' || tk.t === 'pi' || tk.t === 'sqrt' || tk.t === 'func'
    || tk.t === 'callname' || tk.t === 'inf' || (tk.t === 'open' && tk.ch === '(') || tk.t === 'bar');

  function expr() {
    let node = term();
    while (peek() && peek().t === 'op' && (peek().op === '+' || peek().op === '-')) {
      const op = take().op;
      node = { t: 'bin', op, a: node, b: term() };
    }
    return node;
  }
  function term() {
    let node = unary();
    for (;;) {
      const tk = peek();
      if (tk && tk.t === 'op' && (tk.op === '*' || tk.op === '/')) { take(); node = { t: 'bin', op: tk.op, a: node, b: unary() }; }
      else if (startsPrimary(tk) && !(tk.t === 'bar' && inAbs > 0)) node = { t: 'bin', op: '*', implicit: true, a: node, b: power() };
      else return node;
    }
  }
  function unary() {
    const tk = peek();
    if (tk && tk.t === 'op' && tk.op === '-') { take(); return { t: 'neg', a: unary() }; }
    if (tk && tk.t === 'op' && tk.op === '+') { take(); return unary(); }
    return power();
  }
  function power() {
    let base = postfix(primary());
    if (peek() && peek().t === 'op' && peek().op === '^') { take(); return { t: 'bin', op: '^', a: base, b: unary() }; }
    return base;
  }
  function postfix(node) {
    if (peek() && peek().t === 'percent') { take(); return { t: 'percent', a: node }; }
    return node;
  }
  let inAbs = 0;
  function primary() {
    const tk = take();
    if (!tk) fail('niepełne wyrażenie');
    if (tk.t === 'num') return { t: 'num', v: tk.v, raw: tk.raw };
    if (tk.t === 'id') return { t: 'var', name: tk.name };
    if (tk.t === 'pi') return { t: 'pi' };
    if (tk.t === 'inf') return { t: 'num', v: Infinity, raw: '∞' };
    if (tk.t === 'sqrt') return { t: 'fn', name: 'sqrt', a: power() };
    if (tk.t === 'func') return { t: 'fn', name: tk.name, a: power() };
    if (tk.t === 'callname') {
      take(); // (
      const args = [expr()];
      while (peek() && peek().t === 'sep') { take(); args.push(expr()); }
      if (!peek() || peek().t !== 'close' || peek().ch !== ')') fail('brak nawiasu');
      take();
      return { t: 'call', name: tk.name, args };
    }
    if (tk.t === 'open' && tk.ch === '(') {
      const a = expr();
      if (!peek() || peek().t !== 'close' || peek().ch !== ')') fail('brak nawiasu');
      take();
      return { t: 'par', a };
    }
    if (tk.t === 'bar') {
      inAbs++;
      const a = expr();
      inAbs--;
      if (!peek() || peek().t !== 'bar') fail('brak kreski wartości bezwzględnej');
      take();
      return { t: 'abs', a };
    }
    fail('nieoczekiwany znak');
  }

  // przedział: [a,b], (a;b), <a;b>, z opcjonalną sumą ∪
  function tryIntervals() {
    const save = pos;
    const list = [];
    try {
      for (;;) {
        const o = take();
        if (!o || o.t !== 'open' || !'[(<'.includes(o.ch)) fail('to nie przedział');
        const a = expr();
        if (!peek() || peek().t !== 'sep') fail('to nie przedział');
        take();
        const b = expr();
        const c = take();
        if (!c || c.t !== 'close' || !')]>'.includes(c.ch)) fail('to nie przedział');
        list.push({ a, b, leftClosed: o.ch !== '(', rightClosed: c.ch !== ')' });
        if (peek() && (peek().t === 'union' || (peek().t === 'id' && peek().name === 'U'))) { take(); continue; }
        return list;
      }
    } catch {
      pos = save;
      return null;
    }
  }
  function trySet() {
    if (!peek() || peek().t !== 'open' || peek().ch !== '{') return null;
    take();
    const items = [expr()];
    while (peek() && peek().t === 'sep') { take(); items.push(expr()); }
    if (!peek() || peek().t !== 'close' || peek().ch !== '}') fail('brak nawiasu }');
    take();
    return items;
  }

  try {
    let node;
    if (peek()?.t === 'id' && peek(1)?.t === 'in') {
      const name = take().name;
      take();
      const set = trySet();
      const list = set ? null : tryIntervals();
      if (!set && !list) fail('po ∈ oczekiwano przedziału lub zbioru');
      node = { t: 'in', name, target: set ? { t: 'set', items: set } : { t: 'intervals', list } };
    } else if (peek()?.t === 'open' && peek().ch === '{') {
      node = { t: 'set', items: trySet() };
    } else {
      const list = peek()?.t === 'open' ? tryIntervals() : null;
      if (list && pos === tokens.length) node = { t: 'intervals', list };
      else {
        if (list) pos = 0;
        const items = [expr()];
        const rels = [];
        while (peek() && peek().t === 'rel') { rels.push(take().op); items.push(expr()); }
        node = { t: 'chain', items, rels };
      }
    }
    if (pos !== tokens.length) fail('nadmiarowe znaki');
    return node;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------- obliczanie

/** Wartość wyrażenia dla podanych wartości zmiennych (env). Nieznane rzeczy → NaN. */
export function evaluate(node, env = {}) {
  switch (node.t) {
    case 'num': return node.v;
    case 'pi': return Math.PI;
    case 'var': return node.name in env ? env[node.name] : NaN;
    case 'par': return evaluate(node.a, env);
    case 'neg': return -evaluate(node.a, env);
    case 'percent': return evaluate(node.a, env) / 100;
    case 'abs': return Math.abs(evaluate(node.a, env));
    case 'call': return NaN;
    case 'fn': {
      const a = evaluate(node.a, env);
      const r = { sqrt: a >= 0 ? Math.sqrt(a) : NaN, sin: Math.sin((a * Math.PI) / 180), cos: Math.cos((a * Math.PI) / 180), tg: Math.tan((a * Math.PI) / 180), ctg: 1 / Math.tan((a * Math.PI) / 180) }[node.name];
      return r ?? NaN;
    }
    case 'bin': {
      const a = evaluate(node.a, env), b = evaluate(node.b, env);
      switch (node.op) {
        case '+': return a + b;
        case '-': return a - b;
        case '*': return a * b;
        case '/': return b === 0 ? NaN : a / b;
        case '^': return Math.pow(a, b);
      }
    }
  }
  return NaN;
}

/** Zbiór nazw zmiennych w wyrażeniu; opaque=true, gdy są w nim wartości nieznane (np. f(2)). */
export function variables(node, out = { names: new Set(), opaque: false }) {
  if (!node) return out;
  if (node.t === 'var') out.names.add(node.name);
  if (node.t === 'call') out.opaque = true;
  for (const k of ['a', 'b']) if (node[k]) variables(node[k], out);
  return out;
}

/** Porównanie liczb z tolerancją na błędy zaokrągleń. */
export const close = (a, b) => Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(a), Math.abs(b));

// Stałe „losowe” wartości do sprawdzania tożsamości (zawsze te same, więc wyniki są powtarzalne).
const SAMPLES = [-3.7, 2.3, 0.6, -1.3, 4.1, 1.9, -0.45, 7.3, -5.2, 3.35];

/**
 * Czy dwa wyrażenia są sobie równe dla wszystkich wartości zmiennych?
 * Liczymy oba dla kilkunastu zestawów wartości. Zwraca true / false / null (nie da się sprawdzić).
 */
export function equivalent(a, b, names) {
  const list = [...names];
  let valid = 0;
  for (let k = 0; k < SAMPLES.length; k++) {
    const env = {};
    list.forEach((n, j) => { env[n] = SAMPLES[(k + j * 3) % SAMPLES.length] + j * 0.17; });
    const x = evaluate(a, env), y = evaluate(b, env);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    valid++;
    if (!close(x, y)) return false;
  }
  return valid >= 3 ? true : null;
}

/** Sprawdza relację między liczbami. */
export function relHolds(op, x, y) {
  const eq = close(x, y);
  switch (op) {
    case '=': return eq;
    case '!=': return !eq;
    case '<': return x < y && !eq;
    case '>': return x > y && !eq;
    case '<=': return x < y || eq;
    case '>=': return x > y || eq;
  }
  return false;
}

/** Czy nierówność A rel B zachodzi dla wszystkich sprawdzanych wartości zmiennych? */
export function holdsForAll(op, a, b, names) {
  const list = [...names];
  let valid = 0;
  for (let k = 0; k < SAMPLES.length; k++) {
    const env = {};
    list.forEach((n, j) => { env[n] = SAMPLES[(k + j * 3) % SAMPLES.length] + j * 0.17; });
    const x = evaluate(a, env), y = evaluate(b, env);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    valid++;
    if (!relHolds(op, x, y)) return false;
  }
  return valid >= 3;
}

// ---------------------------------------------------------------- LaTeX (podgląd zapisu)

const REL_TEX = { '=': '=', '<': '<', '>': '>', '<=': '\\le', '>=': '\\ge', '!=': '\\ne' };

function nameTex(name) {
  if (name === 'Δ') return '\\Delta';
  const m = name.match(/^([A-Za-z])(\w+)$/);
  return m ? `${m[1]}_{${m[2]}}` : name;
}
const numTex = (node) => (node.v === Infinity ? '\\infty' : String(node.raw ?? node.v).replace('.', '{,}').replace(',', '{,}'));
const unpar = (node) => (node.t === 'par' ? node.a : node);

/** Wyrażenie → LaTeX, z zachowaniem nawiasów ucznia. */
export function toLatex(node) {
  switch (node.t) {
    case 'num': return numTex(node);
    case 'pi': return '\\pi';
    case 'var': return nameTex(node.name);
    case 'par': return `\\left(${toLatex(node.a)}\\right)`;
    case 'neg': return `-${toLatex(node.a)}`;
    case 'percent': return `${toLatex(node.a)}\\%`;
    case 'abs': return `\\left|${toLatex(node.a)}\\right|`;
    case 'call': return `${node.name}\\left(${node.args.map(toLatex).join(',')}\\right)`;
    case 'fn': return node.name === 'sqrt' ? `\\sqrt{${toLatex(unpar(node.a))}}` : `\\${node.name === 'tg' ? 'operatorname{tg}' : node.name} ${toLatex(node.a)}`;
    case 'bin':
      if (node.op === '/') return `\\dfrac{${toLatex(unpar(node.a))}}{${toLatex(unpar(node.b))}}`;
      if (node.op === '^') return `${toLatex(node.a)}^{${toLatex(unpar(node.b))}}`;
      if (node.op === '*') {
        const right = toLatex(node.b);
        const needDot = !node.implicit || /^[0-9\\-]/.test(right) && !/^\\(left|sqrt|pi|Delta)/.test(right);
        return `${toLatex(node.a)}${needDot ? '\\cdot ' : ''}${right}`;
      }
      return `${toLatex(node.a)}${node.op}${toLatex(node.b)}`;
  }
  return '';
}

/** Cały odczytany kawałek (równanie, przedział, zbiór) → LaTeX. */
export function segmentLatex(seg) {
  const iv = (list) => list.map((x) => `${x.leftClosed ? '\\left[' : '\\left('}${toLatex(x.a)},\\ ${toLatex(x.b)}${x.rightClosed ? '\\right]' : '\\right)'}`).join(' \\cup ');
  const set = (items) => `\\left\\{${items.map(toLatex).join(';\\ ')}\\right\\}`;
  switch (seg.t) {
    case 'chain': return seg.items.map((it, i) => (i ? ` ${REL_TEX[seg.rels[i - 1]]} ` : '') + toLatex(it)).join('');
    case 'in': return `${nameTex(seg.name)}\\in ${seg.target.t === 'set' ? set(seg.target.items) : iv(seg.target.list)}`;
    case 'intervals': return iv(seg.list);
    case 'set': return set(seg.items);
  }
  return '';
}
