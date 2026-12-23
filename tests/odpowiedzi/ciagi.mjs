// Niezależne rozwiązania: ciągi – wyrazy wypisujemy po kolei, bez wzorów z lekcji.
const near = (a, b) => Math.abs(a - b) < 1e-6;
const value = (v) => ({ num }) => (o) => near(num(o.replace(/ zł|\\%/g, '')), v);
const arit = (a, r, n) => { const t = [a]; while (t.length < n) t.push(t.at(-1) + r); return t; };
const geom = (a, q, n) => { const t = [a]; while (t.length < n) t.push(t.at(-1) * q); return t; };
const sum = (t) => t.reduce((x, y) => x + y, 0);
const isArit = (t) => t.every((v, i) => i < 2 || near(v - t[i - 1], t[1] - t[0]));
const isGeom = (t) => t.every((v, i) => i < 2 || near(v * t[0], t[i - 1] * t[1]));
const list = (o) => o.replace(/\$|\\ /g, '').split(',').map(Number);
const search = (cond, from = -100, to = 100, step = 0.5) => { for (let v = from; v <= to; v += step) if (cond(v)) return v; };

export default {
  'mp-ci-01': value(3 * 5 - 2),
  'mp-ci-02': value(search((r) => arit(4, r, 3)[2] === 10)),
  'mp-ci-03': () => [sum(geom(2, 3, 5))],
  'mp-ci-04': () => (o) => isArit(list(o)),
  'mp-ci-05': () => [arit(5, 3, 10)[9]],
  'mp-ci-06': value(search((x) => isGeom([3, -6, x]))),
  'mp-ci-07': () => { const a = (n) => n * n - 9; let all = true; for (let n = 1; n < 100; n++) all &&= a(n) >= 0; return [a(3) === 0, all]; },
  'mp-ci-08': () => [geom(2, 3, 4)[3]],
  'mp-ci-09': ({ num }) => (o) => isArit([4, num(o), 14]),
  'mp-ci-10': () => [sum(arit(1, 1, 20))],
  'mp-ci-11': () => { let k = 0; for (let n = 1; n < 1000; n++) if (40 - 3 * n > 0) k++; return value(k)({ num: (o) => Number(o.replace(/\$/g, '')) }); },
  'mp-ci-12': () => { for (let a = -50; a <= 50; a++) for (let r = -20; r <= 20; r++) { const t = arit(a, r, 9); if (t[3] === 11 && t[8] === 31) return [a, r]; } },
  'mp-ci-13': value(search((x) => x > 0 && isGeom([2, x, 18]))),
  'mp-ci-14': () => [(n) => 2 * n + 5, (n) => 2 ** n, (n) => n * n].map((f) => { const t = [1, 2, 3, 4, 5].map(f), q = t[1] / t[0]; return [isArit(t) && t[1] - t[0] === 2, isGeom(t) && q === 2, isGeom(t) && q === 5, !isArit(t) && !isGeom(t)]; }),
  'mp-ci-15': () => [sum(arit(3, 4, 10))],
  'mp-ci-16': () => { const x = search((v) => isArit([v - 1, 2 * v, 4 * v - 3])); return [x, x - 1, 2 * x, 4 * x - 3]; },
  'mp-ci-17': () => { const t = geom(16, -0.5, 8); return [near(t[4], 1), t.every((v, i) => !i || v < t[i - 1])]; },
  'mp-ci-18': () => { let v = 80000; for (let i = 0; i < 3; i++) v -= v * 0.2; return (o) => near(Number(o.replace(/\\,|\$| zł/g, '')), v); },
  'mp-ci-19': () => [search((a) => { for (let q = 0.5; q < 20; q += 0.5) { const t = geom(a, q, 4); if (near(t[1], 6) && near(t[3], 54)) return true; } return false; }, 0.5)],
  'mp-ci-20': value(3 * 3 + 2 * 3 - (2 * 2 + 2 * 2)),
  'mp-ci-21': () => { const t = arit(18, 2, 25); return [t[24], sum(t), t.indexOf(40) + 1]; },
  'mp-ci-22': () => { let k = 0; for (let n = 1; n < 5000; n++) if (Number.isInteger((n + 6) / n)) k++; return (o) => Number(o.replace(/\$/g, '')) === k; },
  'mp-ci-23': () => { const found = []; for (let r = -20; r <= 20; r += 0.5) { const t = [5 - r, 5, 5 + r]; if (t.every((v) => v > 0) && isGeom([t[0] + 1, t[1] + 1, t[2] + 4])) found.push(t); } return found.length === 1 ? found[0] : []; },
  'mp-ci-24': () => isArit(Array.from({ length: 500 }, (_, i) => 5 * (i + 1) - 7)),
  'mp-ci-25': () => { let s = 0; for (let n = 10; n < 100; n++) if (n % 4 === 0) s += n; return [s]; },
  'mp-ci-26': value(search((p) => near(2100 * (1 + p / 100) ** 2, 2315.25), 0, 20, 0.125)),
  'mp-ci-27': () => { const a = geom(3, 1.5, 6); const sq = a.map((v) => v * v); return [isGeom(sq) && near(sq[1] / sq[0], 1.5 ** 2), isGeom(a.map((v) => v + 1))]; },
  'mp-ci-28': value((() => { let a = 2; for (let n = 1; n < 4; n++) a = 3 * a - 1; return a; })()),
  quiz: [
    value(arit(10, -2, 6)[5]), () => (o) => Number(o.match(/\d+/)[0]) === 12 - 7,
    () => (o) => o === (isArit([5, 10, 20]) ? 'arytmetyczny' : isGeom([5, 10, 20]) ? 'geometryczny' : 'ani taki, ani taki'), value(geom(1, 2, 11)[10]),
    value(5 + 1 + 2), () => (o) => o === 'geometryczny',
    () => (o) => Number(o.match(/\d+/)[0]) === arit(2, 2, 200).filter((v) => v <= 100).length, () => (o) => o.includes('0{,}97'),
  ],
};
