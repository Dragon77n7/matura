// Czytanie LaTeX-a z plików danych przez testy: „$\dfrac{1}{2}$” → 0.5, „$(-\infty,4]$” → zbiór itd.
import { tokenize, parseSegment, evaluate } from '../js/core/expr.js';

/** Zawartość nawiasu klamrowego zaczynającego się na pozycji i. Zwraca [tekst, pozycja za nawiasem]. */
function braces(s, i) {
  let depth = 0;
  for (let j = i; j < s.length; j++) {
    if (s[j] === '{') depth++;
    if (s[j] === '}' && --depth === 0) return [s.slice(i + 1, j), j + 1];
  }
  throw new Error('Niedomknięty nawias { w: ' + s);
}

/** Wartość prostego zapisu bez niewiadomych (NaN, gdy się nie da). */
const value = (t) => { try { return evaluate(parseSegment(tokenize(t)).items[0]); } catch { return NaN; } };
/** Liczba bez notacji „1e-7”, której parser nie czyta. */
const decimal = (v) => v.toFixed(12);

/** LaTeX → zapis, który czyta js/core/expr.js (taki, jaki wpisuje uczeń). */
export function plain(latex) {
  let s = String(latex).replace(/\$/g, '')
    .replace(/\{,\}/g, '.').replace(/(\d)\\,(\d)/g, '$1$2') // 0{,}5 oraz 64\\,000
    .replace(/\\log_\{?([\w.]+)\}?/g, '\\log[$1] ')
    // sin 30° itp. → od razu wartość; pozostałe stopnie to zwykłe liczby
    .replace(/\\(sin|cos|operatorname\{tg\})\s*(\d+)\^(?:\{\\circ\}|\\circ)/g, (_, f, d) => `(${decimal({ s: Math.sin, c: Math.cos, o: Math.tan }[f[0]]((d * Math.PI) / 180))})`)
    .replace(/\^(?:\{\\circ\}|\\circ)/g, '')
    .replace(/\\left|\\right|\\operatorname|\\displaystyle/g, '')
    .replace(/\\text\{[^}]*\}/g, '')
    .replace(/\\(,|;|!|quad|qquad| )/g, ' ')
    .replace(/\\cdot/g, '*').replace(/\\infty/g, '∞').replace(/\\cup/g, '∪').replace(/\\in\b/g, '∈')
    .replace(/\\leq?\b/g, '<=').replace(/\\geq?\b/g, '>=').replace(/\\neq?\b/g, '!=')
    .replace(/\\Delta/g, 'Δ').replace(/\\pi/g, 'π')
    .replace(/_\{(\w)\}|_(\w)/g, (_, a, b) => a ?? b);
  // ułamki i pierwiastki – od lewej, z zagnieżdżeniami; też krótki zapis \frac12
  for (let m; (m = s.match(/\\[dt]?frac/));) {
    const start = m.index + m[0].length;
    const part = (i) => (s[i] === '{' ? braces(s, i) : [s[i], i + 1]);
    const [a, i] = part(start);
    const [b, j] = part(i);
    s = `${s.slice(0, m.index)}((${a})/(${b}))${s.slice(j)}`;
  }
  // \sqrt[3]{-27} → od razu wartość (pierwiastek nieparzystego stopnia istnieje też dla liczb ujemnych)
  for (let m; (m = s.match(/\\sqrt\[(\d)\]/));) {
    const [a, j] = braces(s, m.index + m[0].length);
    const v = value(a), n = Number(m[1]);
    s = `${s.slice(0, m.index)}${Number.isFinite(v) ? `(${decimal(Math.sign(v) * Math.abs(v) ** (1 / n))})` : 'niewiadoma'}${s.slice(j)}`;
  }
  for (let m; (m = s.match(/\\sqrt/));) {
    const i = m.index + 5;
    const [a, j] = s[i] === '{' ? braces(s, i) : [s[i], i + 1];
    s = `${s.slice(0, m.index)}√(${a})${s.slice(j)}`;
  }
  s = s.replace(/\^\{([^{}]*)\}/g, '^($1)').replace(/\\%/g, '%');
  // logarytmy z liczb → wartość dziesiętna; z niewiadomą – zapis nieczytelny dla testu, więc pomijany
  s = s.replace(/\\log(?:\[([\d.]+)\])?\s*(\(\(?[^()]*\)(?:\/\([^()]*\)\))?|\d[\d.]*(?:\^\(?-?\d+\)?)?)/g, (_, base, arg) => {
    const v = Math.log(value(arg)) / Math.log(base ? value(base) : 10);
    return Number.isFinite(v) ? `(${decimal(v)})` : 'niewiadoma';
  });
  return s.replace(/\\log.*/g, 'niewiadoma').trim();
}

const single = (latex) => {
  const node = parseSegment(tokenize(plain(latex)) || []);
  if (!node || node.t !== 'chain') throw new Error('Nie rozumiem: ' + latex);
  return node.items[node.items.length - 1]; // „m=8” → 8, „f(x)=x^2” → x^2
};

/** Liczba, np. „$m=-4$” → -4. */
export const num = (latex) => evaluate(single(latex));
/** Funkcja jednej zmiennej, np. „$y=(x-3)^{2}$” → x => (x-3)². */
export const fn = (latex) => { const n = single(latex); return (x) => evaluate(n, { x }); };

/** Zbiór: przedziały i ich suma. Zwraca funkcję należenia x => true/false. */
export function set(latex) {
  const end = (t) => (t.includes('∞') ? (t.trim().startsWith('-') ? -Infinity : Infinity) : num(t));
  const parts = plain(latex).replace(/.*∈/, '').split('∪').map((p) => p.trim()).filter((p) => /^[[(].*[\])]$/.test(p));
  if (!parts.length) throw new Error('To nie jest przedział: ' + latex);
  const intervals = parts.map((p) => {
    const [a, b] = p.slice(1, -1).split(/[,;]/);
    return { a: end(a), b: end(b), l: p[0] === '[', r: p.at(-1) === ']' };
  });
  return (x) => intervals.some((i) => (i.l ? x >= i.a : x > i.a) && (i.r ? x <= i.b : x < i.b));
}

/** Oczekiwany zbiór podany jako warunek: porównanie na gęstej siatce liczb od -50 do 50 (co 1/8). */
export const sameSet = (member, condition) => {
  for (let k = -400; k <= 400; k++) if (member(k / 8) !== condition(k / 8)) return false;
  return true;
};
