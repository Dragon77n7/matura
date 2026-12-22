// Zamienia to, co wpisał uczeń („2√3”, „3/4”, „-2,5”, „12π”, „x = 4”), na liczbę,
// dzięki czemu krótkie odpowiedzi z matematyki da się sprawdzić automatycznie.
// Czysta logika bez DOM – można ją testować w Node (patrz tests/sprawdz.mjs).
//
// Obsługiwane: liczby całkowite, ułamki dziesiętne z „,” lub „.”, ułamki a/b, + - * · : ^,
// nawiasy, √ lub sqrt (√2, √(8), 2√3), π lub pi oraz mnożenie bez znaku (2π, 3(1+2)).

/** Oczyść tekst: usuń „x =”, jednostki, spacje i ujednolić symbole. */
export function normalizeInput(raw) {
  let s = String(raw ?? '').trim().toLowerCase();
  s = s.replace(/^[a-zżźćńółęąś]\s*(?:_?\d+)?\s*=\s*/, '');   // "x = 3", "a5 = 13", "r=3"
  s = s.replace(/\s*(%|zł|cm²|cm2|cm|°|stopni)\s*$/u, '');  // jednostki na końcu
  s = s.replace(/\s+/g, '');
  s = s.replace(/[−–—]/g, '-')  // różne rodzaje minusa
       .replace(/[·×]/g, '*')
       .replace(/:/g, '/')
       .replace(/pi/g, 'π')
       .replace(/sqrt/g, '√');
  return s;
}

/** Podziel tekst na elementy: liczby, działania, nawiasy, √, π. Zwraca null przy nieznanych znakach. */
function tokenize(s) {
  const tokens = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/[0-9.,]/.test(c)) {
      let j = i;
      while (j < s.length && /[0-9.,]/.test(s[j])) j++;
      const text = s.slice(i, j).replace(',', '.');
      if ((text.match(/\./g) || []).length > 1) return null; // „1,2,3” to nie jest jedna liczba
      const value = Number(text);
      if (!Number.isFinite(value)) return null;
      tokens.push({ type: 'num', value });
      i = j;
    } else if ('+-*/^()√π'.includes(c)) {
      tokens.push({ type: c });
      i++;
    } else {
      return null;
    }
  }
  return tokens;
}

/**
 * Parser rekurencyjny (każda funkcja obsługuje jeden poziom kolejności działań).
 * expr   = term   { (+|-) term }
 * term   = unary  { (*|/|implicit) unary }
 * unary  = -unary | +unary | power
 * power  = primary [ ^ unary ]
 * primary= number | π | ( expr ) | √ primary
 */
function parseTokens(tokens) {
  let pos = 0;
  const peek = () => tokens[pos];
  const take = () => tokens[pos++];
  const startsPrimary = (t) => t && (t.type === 'num' || t.type === 'π' || t.type === '(' || t.type === '√');

  function expr() {
    let v = term();
    while (peek() && (peek().type === '+' || peek().type === '-')) {
      const op = take().type;
      const r = term();
      v = op === '+' ? v + r : v - r;
    }
    return v;
  }
  function term() {
    let v = unary();
    for (;;) {
      const t = peek();
      if (t && (t.type === '*' || t.type === '/')) {
        take();
        const r = unary();
        v = t.type === '*' ? v * r : v / r;
      } else if (startsPrimary(t)) {
        v = v * unary(); // mnożenie bez znaku: 2π, 2√3, 3(4)
      } else return v;
    }
  }
  function unary() {
    const t = peek();
    if (t && t.type === '-') { take(); return -unary(); }
    if (t && t.type === '+') { take(); return unary(); }
    return power();
  }
  function power() {
    const base = primary();
    if (peek() && peek().type === '^') { take(); return Math.pow(base, unary()); }
    return base;
  }
  function primary() {
    const t = take();
    if (!t) throw new Error('koniec');
    if (t.type === 'num') return t.value;
    if (t.type === 'π') return Math.PI;
    if (t.type === '√') return Math.sqrt(primary());
    if (t.type === '(') {
      const v = expr();
      if (!peek() || take().type !== ')') throw new Error('nawias');
      return v;
    }
    throw new Error('nieoczekiwany znak');
  }

  const value = expr();
  if (pos !== tokens.length) throw new Error('nadmiarowe znaki');
  return value;
}

/** Oblicz jedno wyrażenie. Zwraca liczbę albo null, gdy zapisu nie da się zrozumieć. */
export function evaluate(raw) {
  const s = normalizeInput(raw);
  if (!s) return null;
  const tokens = tokenize(s);
  if (!tokens || tokens.length === 0) return null;
  try {
    const v = parseTokens(tokens);
    return Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
}

/** Rozdziel odpowiedź z kilkoma wartościami („-2; 0; 2”). Oficjalnym separatorem jest średnik. */
export function splitValues(raw) {
  const s = String(raw ?? '').trim();
  if (!s) return [];
  if (s.includes(';')) return s.split(';').map((x) => x.trim()).filter(Boolean);
  // Ułatwienie: „-2, 0, 2” (przecinek + spacja) to lista, a nie ułamek dziesiętny.
  if (/,\s/.test(s)) return s.split(/,\s+/).map((x) => x.trim()).filter(Boolean);
  // "x=2 lub x=3"
  if (/\s(lub|i|oraz)\s/i.test(s)) return s.split(/\s(?:lub|i|oraz)\s/i).map((x) => x.trim()).filter(Boolean);
  return [s];
}

/** Czy dwie liczby są równe (z dokładnością do błędów zaokrągleń komputera)? */
export function nearlyEqual(a, b) {
  return Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
}

/**
 * Porównaj odpowiedź ucznia z listą oczekiwanych wartości (kolejność nie ma znaczenia).
 * Zwraca { ok, understood } – understood=false oznacza, że nie udało się odczytać zapisu.
 */
export function compareValues(raw, expected) {
  const given = splitValues(raw).map(evaluate);
  if (given.length === 0 || given.some((v) => v === null)) return { ok: false, understood: false };
  const want = expected.map(evaluate);
  if (given.length !== want.length) return { ok: false, understood: true };
  const left = [...want];
  for (const g of given) {
    const k = left.findIndex((w) => nearlyEqual(w, g));
    if (k === -1) return { ok: false, understood: true };
    left.splice(k, 1);
  }
  return { ok: true, understood: true };
}
