// Niezależne rozwiązania: funkcja liniowa i podstawy funkcji.
import { sameSet } from '../latex.mjs';
const near = (a, b) => Math.abs(a - b) < 1e-7;
const value = (v) => ({ num }) => (o) => near(num(o), v);
const XS = [-5, -2.5, -1, 0, 0.7, 2, 4];
const pt = (o) => o.replace(/\$|\\left|\\right/g, '').slice(1, -1).split(/,(?![^{]*\})/);
/** Funkcja liniowa przez dwa punkty (z układu równań). */
const through = ([x1, y1], [x2, y2]) => { const D = x1 - x2, a = (y1 - y2) / D, b = (x1 * y2 - x2 * y1) / D; return (x) => a * x + b; };
/** Miejsce zerowe metodą połowienia. */
const zero = (f, l = -1000, r = 1000) => { for (let i = 0; i < 100; i++) { const m = (l + r) / 2; if (f(l) * f(m) <= 0) r = m; else l = m; } return (l + r) / 2; };
const sameFn = (f) => ({ fn }) => (o) => { const g = fn(o); return XS.every((x) => near(g(x), f(x))); };
const search = (cond, from = -50, to = 50, step = 0.25) => { for (let v = from; v <= to; v += step) if (cond(v)) return v; };

export default {
  'mp-fl-01': value(zero((x) => 2 * x - 6)),
  'mp-fl-02': value(through([1, 2], [3, 8])(1) - through([1, 2], [3, 8])(0)),
  'mp-fl-03': ({ fn, task }) => task.left.map((l) => {
    const f = fn(l), a = f(1) - f(0);
    return [a === 0, a < 0, a > 0 && f(0) === -1, a > 0 && near(f(-2), 0)];
  }),
  'mp-fl-04': ({ num }) => (o) => { const [x, y] = pt(o).map(num); return x === 0 && y === -3 * 0 + 5; },
  'mp-fl-05': () => [4 * -2 - 1],
  'mp-fl-06': ({ fn }) => (o) => { const f = fn(o); return f(5) < f(1); },
  'mp-fl-07': () => { const f = (x) => 2 * x + 1; return [f(3) === 7, f(11) === 5]; },
  'mp-fl-08': () => [search((m) => near(m - 1, 3))],
  'mp-fl-09': () => (o) => { const f = (x) => x * x * x - x; const g = (x) => (o.includes('f(x+3)') ? f(x + 3) : o.includes('f(x-3)') ? f(x - 3) : f(x) + (o.includes(')+3') ? 3 : -3)); return XS.every((x) => near(g(x), f(x) + 3)); },
  'mp-fl-10': sameFn((x) => 8 + 3 * x),
  'mp-fl-11': () => [through([-1, 5], [2, -4])],
  'mp-fl-12': ({ fn }) => (o) => { const f = fn(o); return near(1 * 1 + (2 / 3) * (f(1) - f(0)), 0) && near(f(0), 4); }, // iloczyn skalarny wektorów kierunkowych
  'mp-fl-13': () => [(0 - 6) / (4 - 0)],
  'mp-fl-14': () => { const g = (x) => 2 * (x - 3); return [XS.every((x) => near(g(x), 2 * x + 3)), g(3) === 0]; },
  'mp-fl-15': () => { const A = (x) => 20 + 6 * x, B = (x) => 10 * x; return [A, B, zero((x) => A(x) - B(x)), Math.abs(A(8) - B(8))].map((v) => (typeof v === 'number' ? Number(v.toFixed(9)) : v)); },
  'mp-fl-16': ({ set }) => (o) => { const ys = []; for (let x = -3; x <= 4 + 1e-9; x += 1 / 64) ys.push(x <= 1 ? -x - 1 : 2 * x - 4); const lo = Math.min(...ys), hi = Math.max(...ys); return sameSet(set(o), (y) => y >= lo && y <= hi); },
  'mp-fl-17': () => [search((x) => near(12 / x, -4))],
  'mp-fl-18': () => (o) => { const a = o.includes('a>0') ? 1 : -1, b = o.includes('b>0') ? 2 : -2; const q = new Set(); for (let x = -9.5; x < 10; x++) { const y = a * x + b; q.add(x > 0 ? (y > 0 ? 1 : 4) : y > 0 ? 2 : 3); } return q.size === 3 && !q.has(3); },
  'mp-fl-19': () => { const f = (x) => 6 - 0.75 * x; let s = 0; for (let x = 0.0005; x < 8; x += 0.001) s += f(x) * 0.001; return [Number(s.toFixed(6))]; }, // pole jako suma cienkich pasków
  'mp-fl-20': value(through([2, 1], [6, 3])(10)),
  'mp-fl-21': ({ set }) => (o) => sameSet(set(o), (x) => x + 2 >= -1 && x + 2 <= 5),
  'mp-fl-22': ({ fn }) => (o) => { const f = fn(o); return near((Math.atan(f(1)) * 180) / Math.PI, 60) && f(0) === 0; },
  'mp-fl-23': () => { const A = (t) => 24 - 2 * t, B = (t) => 30 - 3 * t; const t = search((v) => near(A(v), B(v)), 0); return [t, A(t), search((v) => near(A(v), 0), 0) - search((v) => near(B(v), 0), 0)]; },
  'mp-fl-24': () => { // punkty równo odległe od A i B: szukamy y dla danego x
    const d = (x, y) => (x + 2) ** 2 + (y - 1) ** 2 - (x - 4) ** 2 - (y - 5) ** 2;
    return [(x) => zero((y) => d(x, y))];
  },
  'mp-fl-25': () => { const [x, y] = [3, 5]; if (x + 2 !== y || -2 * x + 11 !== y) return [NaN]; const l = zero((v) => v + 2), r = zero((v) => -2 * v + 11); return [Number((((r - l) * y) / 2).toFixed(9))]; },
  'mp-fl-26': () => { for (let m = -100; m <= 100; m += 0.5) if (!near(m * 2 - 2 * m + 3, 3)) return false; return true; },
  'mp-fl-27': () => (o) => { const ok = (m) => 4 - 2 * m > 0 && m - 5 < 0; const t = o.replace(/\$/g, ''); const c = (m) => (t === 'm>5' ? m > 5 : t === '2<m<5' ? m > 2 && m < 5 : t === 'm<5' ? m < 5 : m < 2); for (let m = -20.25; m < 20; m += 0.5) if (ok(m) !== c(m)) return false; return true; },
  'mp-fl-28': () => { const W = through([3, 170], [8, 120]); return [near(W(0), 200), near(W(17), 0)]; },
  quiz: [
    ({ num }) => (o) => { const [x, y] = pt(o).map(num); return x === 4 && y === -1; }, () => (o) => o === '$Oy$',
    () => (o) => { const d = (o.includes('maleje') ? -1 : 1) * Number(o.match(/\d+/)[0]); return d === -2; }, value(zero((x) => 5 * x + 10)), value(through([0, 1], [2, 5])(1) - 1),
    ({ fn }) => (o) => { const f = fn(o); return near(f(1) - f(0), -1); }, () => (o) => o === 'w lewo',
    ({ fn }) => (o) => { const f = fn(o.replace(/t/g, 'x')); return near(f(0), 500) && near(f(1), 480); }, () => (o) => o.includes('przecięcia'),
  ],
};
