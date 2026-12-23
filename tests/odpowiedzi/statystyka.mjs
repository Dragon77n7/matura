// Niezależne rozwiązania: statystyka – pełne listy danych, bez wzorów z rozwiązań.
const near = (a, b) => Math.abs(a - b) < 1e-9;
const range = (a, b, s = 1) => Array.from({ length: Math.round((b - a) / s) + 1 }, (_, i) => a + i * s);
const sum = (t) => t.reduce((a, b) => a + b, 0), mean = (t) => sum(t) / t.length;
const sort = (t) => [...t].sort((a, b) => a - b);
const median = (t) => { const s = sort(t), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const modes = (t) => { const c = (v) => t.filter((x) => x === v).length, m = Math.max(...t.map(c)); return [...new Set(t.filter((v) => c(v) === m))]; };
/** Lista z par [wartość, ile razy]. */
const list = (...pairs) => pairs.flatMap(([v, n]) => Array(n).fill(v));
const value = (v) => ({ num }) => (o) => near(num(o.replace(/ (osób|zł)$/, '').replace(/\^\\circ/, '')), v);
const pairOf = (o) => o.match(/\d+/g).map(Number);

export default {
  'mp-sa-01': value(mean([2, 5, 7, 10])),
  'mp-sa-02': value(median([3, 8, 1, 9, 5, 2])),
  'mp-sa-03': () => { const t = [4, 4, 6, 7, 9]; return [modes(t).join() === '4', mean(t) === 6, median(t) === 7]; },
  'mp-sa-04': value(modes([3, 7, 3, 5, 7, 3, 9])[0]),
  'mp-sa-05': () => [median([12, 4, 9, 15, 7])],
  'mp-sa-06': value(list([0, 4], [1, 8], [2, 6], [3, 2]).filter((k) => k >= 2).length),
  'mp-sa-07': () => [[[1, 2], [1, 2, 3], [4, 4]].every((t) => t.includes(median(t))), [[5, 5, 5], [2, 2], [7]].every((t) => mean(t) === median(t))],
  'mp-sa-08': () => range(0, 200).filter((s) => s / 5 === 14),
  'mp-sa-09': value(mean([-3, 2, -1, 6])),
  'mp-sa-10': value(200 * 0.15),
  'mp-sa-11': () => { const x = range(-50, 50).find((v) => mean([4, 9, v, 11, 6]) === 8); return [x, median([4, 9, x, 11, 6])]; },
  'mp-sa-12': value(mean(list([5, 3], [3, 2], [4, 1]))),
  'mp-sa-13': value(mean(list([1, 1], [2, 4], [3, 7], [4, 5], [5, 3]))),
  'mp-sa-14': ({ num, task }) => { const t = [2, 2, 3, 5, 8, 10]; return [mean(t), median(t), modes(t)[0]].map((v) => task.right.map((r) => near(num(r), v))); },
  'mp-sa-15': () => range(1, 100).filter((x) => mean([18, 19, 20, 21, 22, x]) === 22),
  'mp-sa-16': () => [mean([...list([70, 20]), ...list([60, 30])])],
  'mp-sa-17': () => { const t = [1, 2, 6, 8], u = t.map((x) => x + 3); return [near(mean(u) - mean(t), 3), median(u) === median(t)]; },
  'mp-sa-18': value(range(5, 9, 0.5).find((x) => median([2, 5, x, 9, 12, 14]) === 8)),
  'mp-sa-19': () => [median(list([0, 3], [1, 5], [2, 4], [3, 2], [4, 1]))],
  'mp-sa-20': () => { const t = (x) => list([10, 4], [15, 6], [20, x]), x = range(1, 99).find((k) => near(mean(t(k)), 16.5)); return [x, median(t(x)), (100 * t(x).filter((v) => v < mean(t(x))).length) / t(x).length]; },
  'mp-sa-21': ({ num }) => (o) => modes([4, 6, num(o), 6, 4, 9]).join() === '4',
  'mp-sa-22': value(mean(list([30, 2], [20, 3]))),
  'mp-sa-23': () => { let best = 0; for (let a = 3; a < 9; a++) for (let b = 10; b < 40; b++) for (let c = b + 1; c < 40; c++) if (mean([2, a, 9, b, c]) === 8) best = Math.max(best, c); return [best]; },
  'mp-sa-24': () => range(-30, 30).every((n) => { const t = range(n, n + 4); return near(mean(t), median(t)); }),
  'mp-sa-25': () => { const m = (x) => mean(list([3, 5], [4, 3], [x, 2])), x = range(2, 5).find((k) => m(k) >= 3.5); return [x, m(x)]; },
  'mp-sa-26': value(mean([3, 7, 11].map((x) => 2 * x + 1))),
  'mp-sa-27': () => { const a = list([5000, 9]), b = [...a, 25000]; return [mean(b) - mean(a) === 2000, median(b) > median(a)]; },
  quiz: [
    ({ num }) => (o) => num(o) / 6 === 5, value(mean([-2, 8])), value(median([9, 1, 5])), () => (o) => { const [a, b] = pairOf(o); return (a + b) / 2 === median(range(1, 20)); },
    value(mean(list([4, 1], [6, 3]))), value(4),
    () => (o) => { const a = [1, 2, 3], b = [...a, 100]; const d = { mediana: median(b) - median(a), średnia: mean(b) - mean(a), 'najmniejsza liczba': 0 }; return d[o] === Math.max(...Object.values(d)); },
    value(mean(list([4, 10], [3, 30]))),
  ],
};
