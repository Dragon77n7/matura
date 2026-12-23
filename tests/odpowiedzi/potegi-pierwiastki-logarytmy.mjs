// Niezależne rozwiązania: potęgi, pierwiastki, logarytmy. Wartości z treści liczymy wprost w JavaScripcie.
const near = (a, b) => Math.abs(a - b) < 1e-7;
const log = (a, b) => Math.log(b) / Math.log(a);
/** Zadanie zamknięte, w którym odpowiedzią jest liczba. */
const value = (v) => ({ num }) => (o) => near(num(o), v);
const { sqrt, cbrt } = Math;

export default {
  'mp-ppl-01': value((32 * (1 / 8)) / 16),
  'mp-ppl-02': value(log(3, 54) - log(3, 2)),
  'mp-ppl-03': () => [log(2, 8) + log(5, 1 / 25) + cbrt(-27)],
  'mp-ppl-04': value(log(2, 32)),
  'mp-ppl-05': value(1 / 3 / 3),
  'mp-ppl-06': () => [sqrt(16 + 9)],
  'mp-ppl-07': () => [near(sqrt(9) + sqrt(16), sqrt(25)), near(sqrt(4) * sqrt(9), sqrt(36))],
  'mp-ppl-08': () => [cbrt(27 * 27)],
  'mp-ppl-09': value(0.00045),
  'mp-ppl-10': () => [log(5, 1) + log(5, 5)],
  'mp-ppl-11': value(sqrt(50) - sqrt(18)),
  'mp-ppl-12': value(8 ** 5 / 4 ** 3),
  'mp-ppl-13': ({ num, task }) => [1 / sqrt(9), log(9, 3), cbrt(27)].map((v) => task.right.map((r) => near(num(r), v))),
  'mp-ppl-14': value(6 / sqrt(3)),
  'mp-ppl-15': () => near(1 / (sqrt(5) - 2) - sqrt(5), 2),
  'mp-ppl-16': () => { let x = 1; for (let i = 0; i < 3; i++) x /= 2; return [x]; },
  'mp-ppl-17': () => [near(log(2, 8), 2 * log(2, 4)), near(log(2, 16), 2 * log(2, 4))],
  'mp-ppl-18': () => [(2 * sqrt(3) - 1) ** 2 + 4 * sqrt(3)],
  'mp-ppl-19': value(2 * log(6, 3) + log(6, 4)),
  'mp-ppl-20': value(2 ** 60 / 4),
  'mp-ppl-21': () => { const n = (h) => 500 * 2 ** (h / 3); let h = 0; while (n(h) < 64000) h++; return [n(12), h]; },
  'mp-ppl-22': () => { for (let n = 1n; n < 60n; n++) if ((3n ** (n + 3n) - 3n ** (n + 1n) + 3n ** n) % 75n) return false; return true; },
  'mp-ppl-23': () => { const L = (I) => 10 * Math.log10(I / 1e-12); let k = 1; while (L(k * 1e-5) < L(1e-5) + 30 - 1e-9) k++; return [L(1e-5), k]; },
  'mp-ppl-24': () => [2 ** (3 * log(2, 3) - log(2, 6))],
  'mp-ppl-25': () => { // kąt między przekątnymi z iloczynu skalarnego wektorów (a,b) i (a,-b)
    const a = sqrt(6) + sqrt(2), b = sqrt(6) - sqrt(2), d = Math.hypot(a, b);
    return [a * b, d, (Math.acos((a * a - b * b) / d ** 2) * 180) / Math.PI];
  },
  'mp-ppl-26': value(sqrt(7 - 4 * sqrt(3))),
  'mp-ppl-27': () => [near(log(2, 40), log(2, 10) + 2), near(log(2, 100), log(2, 10) ** 2)],
  'mp-ppl-28': () => { let m = 80, t = 0; while (m > 10) { m /= 2; t += 6; } return (o) => Number(o.match(/\d+/)[0]) === t; },
  quiz: [
    value(5 ** 7), value(1 / 4), value(cbrt(8)), value(sqrt(20)), value(sqrt(100)),
    // mianownik po rozszerzeniu ma być liczbą całkowitą
    ({ num }) => (o) => { const m = (sqrt(7) + 2) * num(o); return near(m, Math.round(m)); },
    () => (o) => o.includes('do której potęgi'), value(log(10, 0.001)),
    value(log(3, 9)), value(log(5, 25)), () => (o) => o.includes('(-4)'),
    () => (o) => o.includes(`(0,${5 ** 0})`), () => (o) => o === ((1 / 3) ** 2 < 1 / 3 ? 'malejąca' : 'rosnąca'),
  ],
};
