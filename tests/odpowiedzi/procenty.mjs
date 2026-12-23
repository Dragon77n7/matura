// Niezależne rozwiązania: procenty. Najczęściej na konkretnej kwocie albo przez przeszukiwanie.
const near = (a, b) => Math.abs(a - b) < 1e-6;
const value = (v) => ({ num }) => (o) => near(num(o.replace(/ zł|\\?%/g, '')), v);
/** Najmniejsza liczba n·krok (n = 0, 1, …), która spełnia warunek. */
const find = (test, step = 1, max = 1e6) => { for (let n = 0; n <= max; n++) if (test(n * step)) return n * step; return NaN; };
const pct = (o) => Number(o.match(/(\d+)\\%/)[1]);

export default {
  'mp-pr-01': value(250 - (250 / 100) * 20),
  'mp-pr-02': () => { const c = 100 * 1.1 * 0.9; return (o) => near(c, o.startsWith('taka') ? 100 : 100 + (o.includes('niższa') ? -1 : 1) * pct(o)); },
  'mp-pr-03': () => { const b = 1000, a = 400; return [(b / a) * 100]; },
  'mp-pr-04': value((80 / 100) * 15),
  'mp-pr-05': () => [find((p) => near((30 * p) / 100, 12))],
  'mp-pr-06': value(find((x) => near((x * 20) / 100, 14))),
  'mp-pr-07': () => [near(60 * 0.25, 25 * 0.6), near(10 + 10 * 2, 2 * 10)],
  'mp-pr-08': () => [80 + (80 * 35) / 100],
  'mp-pr-09': () => (o) => near(25, o.includes('punkt') ? 20 + Number(o.match(/\$(\d+)\$/)[1]) : 20 * (1 + pct(o) / 100)),
  'mp-pr-10': () => [find((p) => near(250 * (1 - p / 100), 210))],
  'mp-pr-11': () => [find((x) => near(x - (x * 15) / 100, 136))],
  'mp-pr-12': value(((100 * 1.2 * 1.5 - 100) / 100) * 100),
  'mp-pr-13': ({ num, task }) => [105, 95, 150].map((v) => task.right.map((r) => near(100 * num(r), v))),
  'mp-pr-14': () => [(20 / (200 + 50)) * 100],
  'mp-pr-15': () => { const n = find((x) => near(x + x * 0.23, 492)); return [n, 492 - n]; },
  'mp-pr-16': ({ num }) => { let k = 5000; for (let i = 0; i < 2; i++) k += k * 0.04; return (o) => near(num(o.replace(' zł', '')), k); },
  'mp-pr-17': () => { let k = 2000; for (let i = 0; i < 2; i++) k += k * 0.05; return [k]; },
  'mp-pr-18': () => [near(125 * 0.8, 100), near(125 * 0.75, 100)],
  'mp-pr-19': () => { const A = 200 - 80, b1 = 200 - 60, B = b1 - b1 / 10; return [A, B, (B / A - 1) * 100]; },
  'mp-pr-20': value(((125 - 100) / 125) * 100),
  'mp-pr-21': () => [find((p) => p > 0 && near(4000 * (1 + p / 100) * (1 - p / 100), 3840))],
  'mp-pr-22': () => [find((p) => near((10 * (1 + p / 100)) ** 2, 144))],
  'mp-pr-23': () => { const x = find((v) => near(0.2 * v + 0.5 * (600 - v), 180)); return [x, 600 - x]; },
  'mp-pr-24': () => { for (let p = 1; p <= 100; p++) for (const c of [0.5, 1, 77, 1e4]) if (!(c * (1 + p / 100) * (1 - p / 100) < c)) return false; return true; },
  'mp-pr-25': () => (o) => near(pct(o), 0.4 * 150),
  'mp-pr-26': () => { const g = 60 / 2, b = 40 / 4; return [near(g + b, 40), near((g / (g + b)) * 100, 60)]; },
  quiz: [
    value(7 / 100), value(((50 - 40) / 40) * 100), value(1 - 0.04), value(find((x) => near(x * 1.25, 100))),
    value(100 * 1.1 * 1.1 - 100),
    () => (o) => o.includes('1{,}02^{3}'), // trzy razy mnożymy przez 1,02
    () => (o) => near(6, o.includes('punkt') ? 4 + Number(o.match(/\$(\d+)\$/)[1]) : 4 * (1 + pct(o) / 100)),
    () => (o) => near(pct(o), 200),
  ],
};
