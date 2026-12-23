// Niezależne rozwiązania: próbna matura nr 1.
import { near, value, nums, zeros, interval, match, search, all, pairs, range, sum, median, rad, circle, area } from './wspolne.mjs';
const id = (n) => `mp-m1-${String(n).padStart(2, '0')}`;
const list = [
  value(Math.cbrt(27) ** 2 / 3),
  value(Math.log(4) / Math.log(6) + Math.log(9) / Math.log(6)),
  () => all((n) => Number.isInteger(((2 * n + 3) ** 2 - (2 * n - 1) ** 2) / 8)),
  value(search((x) => near(x - 0.2 * x, 240), 0, 500, 1)),
  () => [all((x) => (2 * x + 5) * (2 * x - 5) === 4 * x * x - 25), all((x) => (x - 3) ** 2 === x * x - 9)],
  () => { const n = zeros((x) => x * (x - 4) * (x * x + 1)).length; return (o) => o.startsWith(['zero', 'jedno', 'dwa', 'trzy', 'cztery'][n]); },
  interval((x) => (1 - 2 * x) / 3 > 5),
  () => { const [p] = pairs((x, y) => 2 * x + y === 7 && x - y === 2); return (o) => nums(o).join() === p.join(); },
  match(zeros((x) => -2 * x + 6)[0], -2 * -1 + 6),
  () => [{ test: (s) => all((x) => s(x) === (x * x - 2 * x - 15 <= 0), -30, 30, 0.125) }],
  ({ set, task }) => {
    const f = (x) => -((x - 1) ** 2) + 4, grid = range(-240, 240).map((k) => k / 8);
    const max = Math.max(...grid.map(f));
    const same = (r, cond) => { const s = set(r); return grid.every((v) => s(v) === cond(v)); };
    return [task.right.map((r) => same(r, (y) => y <= max)), task.right.map((r) => same(r, (x) => f(x) >= f(x - 0.125)))];
  },
  () => { const c = search((c) => all((d) => near(2 * (c + d - 3) * (c + d + 7), 2 * (c - d - 3) * (c - d + 7)), 0, 9)); return (o) => nums(o)[0] === c; },
  () => [search((b) => 3 * 4 + b === 0)],
  () => { const best = range(0, 30).map((x) => [(200 + 10 * x) * (60 - 2 * x), 200 + 10 * x]).sort((a, b) => b[0] - a[0]); return best[0][0] > best[1][0] ? [best[0][1], best[0][0]] : []; },
  value((() => { for (const [a, r] of pairs((a, r) => a + 2 * r === 7 && a + 6 * r === 19)) return a + 9 * r; })()),
  () => { const a = (n) => n * n - 5 * n; return [a(3) === -6, all((n) => a(n) < 0, 1, 50)]; },
  () => { const x = search((v) => v !== 0 && near((v + 4) / v, (v + 10) / (v + 4)), 0.5); return [x, (x + 4) / x, 3 * x + 14]; },
  value(Math.tan(Math.acos(5 / 13))),
  () => [Math.sin(rad(100)) > 0, Math.cos(rad(100)) * Math.cos(rad(80)) > 0],
  () => { const B = [4, 0], C = [6 * Math.cos(rad(60)), 6 * Math.sin(rad(60))]; return [Math.hypot(B[0] - C[0], B[1] - C[1]), area([[0, 0], B, C])]; },
  value((() => { const a = rad(130), B = [Math.cos(a) - 1, Math.sin(a)]; return (Math.acos(-B[0] / Math.hypot(...B)) * 180) / Math.PI; })()),
  () => { const s = [6, 8, 10].map((v) => (v * 9) / 6), p = sum(s) / 2; return match(sum(s), Math.sqrt(p * (p - s[0]) * (p - s[1]) * (p - s[2]))); },
  () => all((d) => { // trapezy A=(0,0), B=(7,0), C=(d+3,4), D=(d,4)
    const t = 7 / 10, S = [t * (d + 3), t * 4];
    return near(area([[0, 0], S, [d, 4]]), area([[7, 0], S, [d + 3, 4]]));
  }, -5, 12),
  ({ fn }) => (o) => near(fn(o)(1), 2) && near(fn(o)(3), -4),
  ({ task }) => [[2, -1, 9], [-2, 1, (1 + 2) ** 2]].map((w) => task.right.map((r) => circle(r).join() === w.join())),
  () => [search((y) => (5 + y) / 2 === 2)],
  value(2 * Math.PI * 2 ** 2 + 2 * Math.PI * 2 * 5),
  () => { const H = 12 * Math.sin(rad(30)), a = Math.sqrt((144 - H * H) / 2); return [a * a * H, 2 * a * a + 4 * a * H]; },
  () => [range(100, 999).filter((n) => n % 2 === 0).length === 450, new Set(range(0, 26).map((k) => [k % 3, Math.floor(k / 3) % 3, Math.floor(k / 9)]).filter((t) => new Set(t).size === 3).map(String)).size === 9],
  () => { const p = pairs((x, y) => x !== y && Math.min(x, y) > 0, 8); return [p.filter(([x, y]) => (x + y) % 5 === 0).length / p.length]; },
  value((6 * 8 - 3) / 5),
  () => [median([11, 7, 3, 12, 8, 7])],
];
// match() zwraca funkcję, więc wynik pośredni trzeba jeszcze wywołać
const run = (f) => (ctx) => { const r = f(ctx); return ctx.task.type === 'matching' && typeof r === 'function' ? r(ctx) : r; };
export default Object.fromEntries(list.map((f, i) => [id(i + 1), run(f)]));
