// Niezależne rozwiązania zadań z funkcji kwadratowej – liczone z TREŚCI zadania, najczęściej metodą „na siłę”
// (przeszukiwanie wielu wartości), czyli inaczej niż w rozwiązaniach dla ucznia.
//
// Co zwraca funkcja: single – (odpowiedź) => czy jest poprawna; truefalse – lista true/false;
// matching – tabela [pozycja][opis] => czy pasuje; short i open – lista wyników; dowód – true.
import { sameSet } from '../latex.mjs';

const near = (a, b) => Math.abs(a - b) < 1e-6;
/** Liczby od a do b co 0,001 (gęsta siatka do przeszukiwania). */
const grid = (a, b) => Array.from({ length: Math.round((b - a) * 1000) + 1 }, (_, i) => a + i / 1000);
const argMax = (f, a, b) => grid(a, b).reduce((m, x) => (f(x) > f(m) + 1e-9 ? x : m), a);
const argMin = (f, a, b) => argMax((x) => -f(x), a, b);
const zeros = (f, a = -30, b = 30) => grid(a, b).filter((x) => Math.abs(f(x)) < 1e-9).map((x) => Math.round(x * 1000) / 1000 + 0);
const same = (f, g) => [-5, -2, -1, 0, 0.5, 1, 3, 8].every((x) => near(f(x), g(x)));
/** Zbiór liczb wymienionych w odpowiedzi: „$4$ i $-1$” → [-1, 4]. */
const list = (o, num) => [...o.matchAll(/\$([^$]+)\$/g)].map((m) => num(m[1])).sort((a, b) => a - b);
const isPoint = (o, x, y) => o.replace(/[$\s]/g, '') === `(${x},${y})`;
const eq = (a, b) => a.length === b.length && a.every((v, i) => near(v, b[i]));
/** Dowód: nierówność zachodzi na gęstej siatce liczb (to kontrola, a nie dowód – dowód jest w rozwiązaniu). */
const holds = (test) => grid(-50, 50).every(test);

export default {
  'mp-fk-01': () => { const f = (x) => (x - 2) ** 2 + 3, p = argMin(f, -10, 10); return (o) => isPoint(o, Math.round(p), Math.round(f(p))); },
  'mp-fk-02': ({ num }) => { const f = (x) => -x * x + 4 * x - 1, v = f(argMax(f, -10, 10)); return (o) => near(num(o), v); },
  'mp-fk-03': () => [{ test: (s) => sameSet(s, (x) => x * x - 5 * x + 6 <= 0) }],
  'mp-fk-04': ({ num }) => { const f = (x) => -2 * (x + 1) ** 2 + 5; return (o) => o.includes('x=') && [1, 2, 3].every((d) => near(f(num(o) - d), f(num(o) + d))); },
  'mp-fk-05': ({ set, task, fn }) => {
    const f = fn(task.graph.curves[0].f), max = Math.max(...grid(-30, 30).map(f)); // zbiór wartości z narysowanego wzoru
    return (o) => sameSet(set(o), (y) => y <= max + 1e-9);
  },
  'mp-fk-06': () => [(-3) ** 2 - 4 * 2 * -5],
  'mp-fk-07': ({ num }) => { const z = zeros((x) => 3 * (x - 4) * (x + 1)); return (o) => eq(list(o, num), z); },
  'mp-fk-08': () => { const f = (x) => x * x - 6 * x + 5; return [f(0) === 5, near(f(argMin(f, -10, 10)), 3)]; },
  'mp-fk-09': ({ num }) => { const z = zeros((x) => x * x + 4 * x + 4); return (o) => eq(list(o, num), z); },
  'mp-fk-10': ({ fn }) => (o) => same(fn(o), (x) => (x + 3) ** 2 - 1), // punkt (x+3) starego wykresu trafia w x, 1 niżej
  'mp-fk-11': () => { const x = -2; return [-(x * x) + 3 * x]; },
  'mp-fk-12': ({ fn }) => (o) => { const f = fn(o); return near(f(-1), 0) && near(f(7), 0) && near(Math.max(...grid(-30, 30).map(f)), 8); },
  'mp-fk-13': () => {
    // szukamy b z warunku f(-2)=f(6); c się skraca
    const b = grid(-20, 20).find((v) => near(4 - 2 * v, 36 + 6 * v));
    const f = (x) => x * x + b * x;
    return [near(argMin(f, -20, 20), 2), near(b, 4)];
  },
  'mp-fk-14': () => [(x) => (x - 1) ** 2 + 2, (x) => -(x + 1) * (x - 3), (x) => x * x + 2 * x + 1].map((f) => {
    const v = grid(-30, 30).map(f), max = Math.max(...v), min = Math.min(...v), z = zeros(f).length;
    return [near(max, 4), near(min, -4), z === 0, z === 1];
  }),
  'mp-fk-15': ({ num }) => { const v = Math.max(...grid(0, 4).map((x) => x * x - 6 * x + 10)); return (o) => near(num(o), v); },
  'mp-fk-16': () => [Math.min(...grid(3, 6).map((x) => x * x - 4 * x + 7))],
  'mp-fk-17': ({ set }) => (o) => sameSet(set(o), (x) => x * x >= 5 * x),
  'mp-fk-18': ({ num }) => { let n = 0; for (let x = -100; x <= 100; x++) if ((x + 2) * (x - 5) < 0) n++; return (o) => num(o) === n; },
  'mp-fk-19': () => [{ test: (s) => sameSet(s, (x) => -2 * x * x + 5 * x + 3 > 0) }],
  'mp-fk-20': () => { const a = grid(-20, 20).find((v) => near(v * (3 - 1) ** 2 - 8, 0)); return [(x) => a * (x - 1) ** 2 - 8]; },
  'mp-fk-21': () => { const h = (t) => -5 * t * t + 20 * t + 25; return [h(argMax(h, 0, 10)), zeros(h, 0, 30)[0]]; },
  'mp-fk-22': () => { const S = (x) => x * (40 - 2 * x), x = argMax(S, 0, 20); return [x, 40 - 2 * x, S(x)]; },
  'mp-fk-23': () => { const m = []; for (let k = -100; k <= 100; k++) if (zeros((x) => x * x - 6 * x + k).length === 1) m.push(k); return m; },
  'mp-fk-24': () => holds((x) => 4 * x * x + 9 >= 12 * x - 1e-9),
  'mp-fk-25': ({ num }) => (o) => { const m = num(o); return near(argMin((x) => x * x + (m - 2) * x + 1, -20, 20), 3); },
  'mp-fk-26': ({ fn, task }) => {
    const f = fn(task.graph.curves[0].f), c = f(0), a = (f(1) + f(-1)) / 2 - c, b = (f(1) - f(-1)) / 2; // współczynniki z trzech wartości
    return [a * c > 0, b < 0];
  },
  'mp-fk-27': () => { const [a, b] = zeros((x) => x * x - 2 * x + 4 - (2 * x + 1)); return [Math.hypot(b - a, 2 * b + 1 - (2 * a + 1))]; },
  'mp-fk-28': () => zeros((x) => (x + 3) ** 2 - x * 4 * x).filter((x) => x < x + 3 && x + 3 < 4 * x),
  'mp-fk-29': () => { const r = (x) => (20 - x) * (300 + 30 * x), x = argMax(r, 0, 20); return [20 - x, r(x)]; },
  // wierzchołek prostokąta na przeciwprostokątnej łączącej (8,0) i (0,6)
  'mp-fk-30': () => { const y = (x) => 6 - (6 / 8) * x, x = argMax((v) => v * y(v), 0, 8); return [x, y(x), x * y(x)]; },
  'mp-fk-31': () => {
    const f = (x) => -x * x + 6 * x - 5, [a, b] = zeros(f), w = argMax(f, -20, 20), h = f(w);
    return [((b - a) * h) / 2, Math.tan(Math.atan2(h, w - a))];
  },
  'mp-fk-32': () => holds((x) => x * (8 - x) <= 16 + 1e-9),

  // mini-sprawdziany z lekcji (w kolejności występowania)
  quiz: [
    () => { const f = (x) => (x + 5) ** 2 - 1, p = argMin(f, -10, 10); return (o) => isPoint(o, Math.round(p), Math.round(f(p))); },
    ({ fn }) => (o) => same(fn(o), (x) => (x - 4) ** 2),
    ({ fn }) => (o) => Math.abs(fn(o)(1)) === Math.min(1 / 4, 2, 5),
    ({ num }) => { const p = argMin((x) => x * x + 10 * x + 1, -20, 20); return (o) => near(num(o), p); },
    () => (o) => isPoint(o, 0, 3 * 0 - 7 * 0 - 2),
    () => { const n = zeros((x) => x * x + x + 3).length; return (o) => ['żadnego', 'jedno', 'dwa'].indexOf(o) === n; },
    ({ num }) => { const z = zeros((x) => -2 * (x + 3) * (x - 6)); return (o) => eq(list(o, num), z); },
    ({ num }) => (o) => near(num(o), (-4) ** 2 - 4 * 1 * -1),
    ({ num }) => (o) => near(num(o), argMin((x) => (x + 3) * (x - 5), -20, 20)),
    () => (o) => { const x = Number(o.match(/f\((-?\d+)\)/)[1]); return Math.abs(x - 2) === Math.abs(-1 - 2); },
    ({ set }) => { const max = Math.max(...grid(-20, 20).map((x) => -((x - 3) ** 2) + 2)); return (o) => sameSet(set(o), (y) => y <= max); },
    ({ set }) => { const p = argMin((x) => (x + 1) ** 2 - 4, -20, 20); return (o) => sameSet(set(o.match(/\$([^$]+)\$/)[1]), (x) => x >= p); },
    ({ set }) => (o) => sameSet(set(o), (x) => (x - 1) * (x - 4) < 0),
    ({ set }) => { const all = holds((x) => x * x + 4 > 0); return (o) => (o.includes('wszystkich') ? all : o.includes('pusty') ? false : sameSet(set(o), (x) => x * x + 4 > 0)); },
    () => (o) => o.replace(/[$\s]/g, '') === 'f(x)=a(x-2)^{2}-3',
    ({ num }) => (o) => near(num(o) * (0 - 2) ** 2 - 3, 1),
    ({ fn }) => (o) => same(fn(o), (x) => x * (12 - x)),
    ({ num }) => (o) => near(num(o), argMax((x) => x * (12 - x), 0, 40)),
  ],
};
