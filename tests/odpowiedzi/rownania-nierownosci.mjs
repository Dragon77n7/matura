// Niezależne rozwiązania: równania i nierówności – podstawianie wielu liczb do treści zadania.
import { sameSet } from '../latex.mjs';
const near = (a, b) => Math.abs(a - b) < 1e-9;
const STEP = 1 / 24; // siatka zawiera połówki, trzecie, czwarte i ósme części
/** Wszystkie liczby z siatki od -30 do 30 spełniające równanie L(x) = P(x). */
const roots = (L, P = () => 0) => { const r = []; for (let k = -720; k <= 720; k++) if (near(L(k * STEP), P(k * STEP))) r.push(Number((k * STEP).toFixed(9)) + 0); return r; };
const only = (list) => { if (list.length !== 1) throw new Error('Oczekiwano jednego rozwiązania: ' + list); return list[0]; };
const value = (v) => ({ num }) => (o) => near(num(o), v);
const interval = (cond) => ({ set }) => (o) => { const s = set(o); for (let k = -240; k <= 240; k++) if (s(k / 8) !== cond(k / 8)) return false; return true; };
/** Pary liczb całkowitych spełniające układ. */
const pairs = (cond, m = 60) => { const r = []; for (let x = -m; x <= m; x++) for (let y = -m; y <= m; y++) if (cond(x, y)) r.push([x, y]); return r; };
const nums = (o) => (o.match(/-?\d+/g) || []).map(Number);
const eqSet = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
const { abs } = Math;

export default {
  'mp-rn-01': value(only(roots((x) => 3 * x - 7, (x) => 2 * x + 5))),
  'mp-rn-02': interval((x) => -2 * x + 4 >= 10),
  'mp-rn-03': () => roots((x) => x ** 3 - 4 * x),
  'mp-rn-04': () => roots((x) => 2 * (x - 3), (x) => 5 * x + 6),
  'mp-rn-05': interval((x) => 3 * x - 6 < 0),
  'mp-rn-06': () => { const [p] = pairs((x, y) => x + y === 5 && x - y === 1); return (o) => nums(o).join() === p.join(); },
  'mp-rn-07': () => roots((x) => (x - 1) * (x + 4)),
  'mp-rn-08': () => { const r = roots((x) => x * x, () => 4); return [r.includes(-2), r.length === 1]; },
  'mp-rn-09': value(only(roots((x) => (x + 2) / 3, () => 4))),
  'mp-rn-10': () => { let n = -100; while (!(2 * n - 1 > 6)) n++; return [n]; },
  'mp-rn-11': () => { const r = roots((x) => (x * x - 9) / (x - 3)); return (o) => eqSet(nums(o), r); }, // 0/0 = NaN, więc 3 odpada samo
  'mp-rn-12': () => roots((x) => (2 * x) / (x - 1), () => 3),
  'mp-rn-13': () => { const r = roots((x) => abs(x - 2), () => 5); return (o) => eqSet(nums(o), r); },
  'mp-rn-14': () => [roots((x) => x * x + 1), roots((x) => abs(x), () => 3), roots((x) => 2 * (x + 1), (x) => 2 * x + 2)].map((r) => [r.length === 0, r.length === 1, r.length === 2, r.length > 1000]),
  'mp-rn-15': () => roots((x) => 3 * x ** 3, (x) => 12 * x * x),
  'mp-rn-16': () => only(pairs((x, y) => 2 * x + 3 * y === 12 && 3 * x - y === 7)),
  'mp-rn-17': () => [{ test: (s) => sameSet(s, (x) => (x - 1) / 2 - (x + 2) / 3 <= 1 + 1e-12) }],
  'mp-rn-18': ({ num }) => (o) => pairs((x, y) => x + 2 * y === 3 && 2 * x + 4 * y === num(o)).length > 1,
  'mp-rn-19': () => [roots((x) => (x * x + 4) * (x - 1)).length === 1, eqSet(roots((x) => x * x, (x) => 2 * x), [2])],
  'mp-rn-20': () => { const [n, u] = only(pairs((n, u) => 3 * n + 2 * u === 104 && 2 * n + 5 * u === 128)); return [n, u, 4 * n + 3 * u]; },
  'mp-rn-21': interval((x) => -3 < 2 * x + 1 && 2 * x + 1 <= 7),
  'mp-rn-22': value(roots((x) => x * (x - 5) * (2 * x + 6)).reduce((a, b) => a + b, 0)),
  'mp-rn-23': () => { for (let v = 1; v < 400; v++) if (near(240 / v - 240 / (v + 20), 1)) return [v, 240 / v]; },
  'mp-rn-24': () => roots((x) => (2 * x) / (x + 1), (x) => x / (x - 2)),
  'mp-rn-25': () => { for (let a = 0.01; a < 100; a += 0.01) if (a + 1 / a < 2 - 1e-12) return false; return true; },
  'mp-rn-26': ({ num }) => (o) => { const m = num(o); return m - 2 === 0 && m + 1 !== 0; },
  'mp-rn-27': () => { let a = true, b = true; for (let x = -0.1; x > -50; x -= 0.1) { a &&= near(abs(x), -x); b &&= near(abs(x - 3), x - 3); } return [a, b]; },
  quiz: [
    () => (o) => o.startsWith('nie ma'), () => (o) => { const [, z, c] = o.match(/x([<>])(-?\d+)/); for (let x = -9.5; x < 10; x++) if ((-x < 4) !== (z === '>' ? x > c : x < c)) return false; return true; },
    () => (o) => eqSet(nums(o), roots((x) => x * x, (x) => 5 * x)), () => (o) => eqSet(nums(o), roots((x) => (x - 2) / (x + 3))),
    () => (o) => { const c = nums(o)[0] ?? 0; return [-5, 0, 4].every((x) => abs(x + 3) === abs(x - c)); },
    () => (o) => ({ zero: 0, jedno: 1, dwa: 2 })[o] === roots((x) => abs(x)).length,
    () => (o) => o.startsWith('nie ma'), () => (o) => o.includes('b-4'), () => (o) => o.includes('sprzeczny'),
  ],
};
