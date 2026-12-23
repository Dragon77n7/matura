// Niezależne rozwiązania: wyrażenia algebraiczne. Równość wyrażeń sprawdzamy, wstawiając wiele liczb.
import { sameSet } from '../latex.mjs';
const near = (a, b) => Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(a), Math.abs(b));
const XS = [-7.3, -4.5, -1.7, 0.3, 1.1, 3.7, 6.2, 9.9];
/** Odpowiedź jest tym samym wyrażeniem co f (dla wszystkich próbnych liczb). */
const same = (f) => ({ fn }) => (o) => { const g = fn(o); return XS.every((x) => near(g(x), f(x))); };
const value = (v) => ({ num }) => (o) => near(num(o), v);
const always = (cond) => XS.every((x) => XS.every((y) => cond(x, y)));
const prime = (n) => { for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return n > 1; };
const X = (3 + Math.sqrt(5)) / 2; // rozwiązanie równania x + 1/x = 3

export default {
  'mp-wy-01': same((x) => (x - 3) ** 2),
  'mp-wy-02': () => [always((a, b) => near((a + b) ** 2, a * a + b * b)), always((a, b) => near(a * a - b * b, (a - b) * (a + b))), always((x) => near((2 * x + 1) ** 2, 4 * x * x + 4 * x + 1))],
  'mp-wy-03': () => { for (let x = -50; x <= 50; x += 0.01) if (x * x - 4 * x + 5 <= 0) return false; return true; },
  'mp-wy-04': same((x) => 2 * x * (x - 3) - x * (x + 1)),
  'mp-wy-05': () => [(-3) * (-3) - 2 * -3],
  'mp-wy-06': same((x) => x * x - 25),
  'mp-wy-07': same((x) => 6 * x * x - 9 * x),
  'mp-wy-08': () => [always((a, b) => near(-(a - b), b - a)), always((x) => near(2 * (x + 3), 2 * x + 3))],
  'mp-wy-09': () => [(1 + 4) ** 2 - 1 - 16],
  'mp-wy-10': same((x) => (3 * x) ** 2 * 2 * x),
  'mp-wy-11': same((x) => (2 * x - 3) * (2 * x + 3) - (2 * x - 3) ** 2),
  'mp-wy-12': same((x) => (x * x - 4 * x + 4) / (x * x - 4)),
  'mp-wy-13': () => { for (let a = 0; a <= 7; a++) if (a * (7 - a) === 10) return [a * a + (7 - a) ** 2]; },
  'mp-wy-14': () => { const r = []; for (let x = -100; x <= 100; x++) if (x * x - 5 * x === 0) r.push(x); return r; },
  'mp-wy-15': ({ fn, task }) => task.left.map((l) => task.right.map((r) => XS.every((x) => near(fn(l)(x), fn(r)(x))))),
  'mp-wy-16': () => XS.every((x) => near((x + 2) ** 2 - (x - 1) * (x + 5), 9)),
  'mp-wy-17': () => [(x) => 1 / x + 2 / (x + 1)],
  'mp-wy-18': value((6 - (8 - 8)) / 2),
  'mp-wy-19': () => [always((x, y) => near((x - y) ** 2, (y - x) ** 2)), always((x) => near(Math.sqrt(x * x), x))],
  'mp-wy-20': value(101 * 101 - 99 * 99),
  'mp-wy-21': same((x) => x ** 3 + 2 * x * x - 9 * x - 18),
  'mp-wy-22': () => { let x = 5; while ((x + 4) * (x - 4) !== 84) x++; return [x * x - (x + 4) * (x - 4), x]; },
  'mp-wy-23': () => { for (let n = -200; n <= 200; n++) if ((n ** 3 - n) % 6 !== 0) return false; return true; },
  'mp-wy-24': () => [X ** 2 + X ** -2, X ** 3 + X ** -3],
  'mp-wy-25': () => [(x) => x * (30 - 2 * x) * (20 - 2 * x), { test: (s) => sameSet(s, (x) => x > 0 && 30 - 2 * x > 0 && 20 - 2 * x > 0) }, 5 * 20 * 10, 20 * 10 + 2 * 5 * (20 + 10)],
  'mp-wy-26': value((() => { const d = Math.sqrt(5), b = (-d + Math.sqrt(d * d + 12)) / 2; return (2 * b + d) ** 2; })()), // a=b+√5, b(b+√5)=3
  'mp-wy-27': () => { let even = true, primes = true; for (let n = 0; n < 200; n++) { even &&= (n * n + n) % 2 === 0; primes &&= prime(n * n + n + 11); } return [even, primes]; },
  quiz: [
    same((x) => 5 - (x - 2)), value(4 - 2), same((x) => (x + 5) ** 2),
    ({ fn }) => (o) => { const [l, r] = o.replace(/\$/g, '').split('='); return XS.every((x) => near(fn(l)(x), fn(r)(x))); },
    () => (o) => o.includes('5x'), value(-4), () => (o) => o.includes('x(x+1)'),
    () => (o) => o.includes('iloczyn'), ({ fn }) => (o) => { const f = fn(o); for (let k = -400; k <= 400; k++) if (f(k / 8) <= 0) return false; return true; },
  ],
};
