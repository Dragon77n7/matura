// Niezależne rozwiązania: wszystkie wyniki są naprawdę wypisywane i liczone przez program.
const near = (a, b) => Math.abs(a - b) < 1e-9;
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
/** Wszystkie ciągi: po jednym elemencie z każdej listy. */
const all = (...lists) => lists.reduce((acc, l) => acc.flatMap((t) => l.map((x) => [...t, x])), [[]]);
const count = (list, f) => list.filter(f).length;
const p = (list, f) => count(list, f) / list.length;
const value = (v) => ({ num }) => (o) => near(num(o.replace(/ sposobów$/, '')), v);
const die = range(1, 6), digits = range(0, 9), coin = ['O', 'R'];
const diff = (t) => new Set(t).size === t.length;
const str = (n) => String(n);
/** Pary bez zwracania: numery elementów muszą być różne. */
const draw2 = (items) => all(items.map((v, i) => [v, i]), items.map((v, i) => [v, i])).filter(([a, b]) => a[1] !== b[1]).map(([a, b]) => [a[0], b[0]]);
const bag = (spec) => Object.entries(spec).flatMap(([k, n]) => Array(n).fill(k));
const three = range(100, 999), two = range(10, 99), dice2 = all(die, die);

export default {
  'mp-kp-01': value(p(die, (k) => k > 4)),
  'mp-kp-02': value(count(two, (n) => [...str(n)].every((c) => c % 2 === 0))),
  'mp-kp-03': () => [p(all(coin, coin), (t) => t.includes('O'))],
  'mp-kp-04': value(all(range(1, 3), range(1, 5), range(1, 2)).length),
  'mp-kp-05': () => [p(bag({ b: 4, c: 6, z: 2 }), (k) => k === 'c')],
  'mp-kp-06': value(1 - 0.35),
  'mp-kp-07': () => [7 / 5 <= 1, p(all(coin, coin, coin, coin, coin, coin).filter((t) => t.slice(0, 5).every((x) => x === 'O')), (t) => t[5] === 'O') === 0.5],
  'mp-kp-08': value(count(range(0, 1000), (n) => str(n).length === 2)),
  'mp-kp-09': () => [all(digits, digits, digits).length],
  'mp-kp-10': value(p(range(1, 20), (n) => n % 6 === 0)),
  'mp-kp-11': () => [p(dice2, ([a, b]) => a + b === 8)],
  'mp-kp-12': value(p(draw2(bag({ b: 3, c: 2 })), ([a, b]) => a === 'b' && b === 'b')),
  'mp-kp-13': () => [count(three, (n) => diff([...str(n)]))],
  'mp-kp-14': ({ num, task }) => [count(all(...Array(4).fill(range(1, 4))), diff), all(coin, coin, coin).length, count(all(range(1, 4), range(1, 4)), diff)].map((v) => task.right.map((r) => near(num(r), v))),
  'mp-kp-15': value(p(all(coin, coin, coin), (t) => t.includes('R'))),
  'mp-kp-16': () => [p(all(range(1, 7), range(1, 7)), ([a, b]) => (a * b) % 2 === 1)],
  'mp-kp-17': () => [count(all(...Array(5).fill(range(1, 5))), diff) === 120, count(all(range(1, 6), range(1, 6)), ([a, b]) => a < b) === 30],
  'mp-kp-18': () => [count(range(1000, 9999), (n) => n % 10 === 0 && /^[037]+$/.test(str(n)))],
  'mp-kp-19': value(p(draw2(bag({ d: 12, c: 8 })), ([a, b]) => a !== b)),
  'mp-kp-20': () => { const o = draw2(bag({ d: 7, w: 3 })); return [p(o, ([a, b]) => a + b === 'dd'), p(o, ([a, b]) => a !== b)]; },
  'mp-kp-21': value(count(all(range(1, 5), range(1, 5), range(1, 5)), ([a, b, c]) => a !== b && b !== c)),
  'mp-kp-22': () => [p(two, (n) => n % 4 === 0 || n % 6 === 0)],
  'mp-kp-23': () => count(three, (n) => str(n).includes('7')) === 252,
  'mp-kp-24': () => range(3, 60).filter((n) => near(p(draw2(bag({ b: 3, c: n - 3 })), ([a, b]) => a + b === 'bb'), 1 / 15)),
  'mp-kp-25': value(p(dice2, ([a, b]) => b > a)),
  'mp-kp-26': () => { const s = (k) => count(dice2, ([a, b]) => a + b === k); return [range(2, 12).every((k) => k === 7 || s(k) < s(7)), s(2) === s(3)]; },
  quiz: [
    value(count(all(...Array(3).fill(range(1, 3))), diff)), value(count(two, (n) => /^[012]+$/.test(str(n)))),
    value(all(coin, die).length), value(p(range(1, 9), (n) => n % 2 === 1)),
    () => (o) => o === 'wypadła co najmniej jedna reszka', () => (o) => o === 'mnożymy',
    value(count(all(die, die), diff)), ({ num }) => (o) => num(o) >= 0 && num(o) <= 1,
  ],
};
