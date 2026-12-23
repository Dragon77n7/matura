// Niezależne rozwiązania: próbna matura nr 3.
import { near, value, nums, zeros, match, search, all, pairs, range, sum, median, rad, circle, area } from './wspolne.mjs';
const id = (n) => `mp-m3-${String(n).padStart(2, '0')}`;
const list = [
  value((32 * 64) / 64),
  () => [near(2 ** -3, 1 / 8), near(Math.log10(2) + Math.log10(5), 1)],
  match(search((x) => near(0.15 * x, 45), 0, 1000, 1), 300 + 0.15 * 300),
  value(100 * 1.3 * 0.9 - 100),
  value((Math.sqrt(7) - Math.sqrt(3)) ** 2),
  () => all((n) => (n * n + (n + 1) ** 2 + (n + 2) ** 2) % 3 === 2),
  () => { const r = zeros((x) => Math.abs(x + 3) - 7); return (o) => nums(o).sort((a, b) => a - b).join() === r.join(); },
  () => pairs((x, y) => x + y === 50 && 28 * x + 18 * y === 1180)[0],
  () => zeros((x) => x / 2 + x / 3 - 10),
  value(search((m) => { const f = (x) => (m - 1) * x + 3, g = (x) => 4 * x - 2; return near(f(5) - g(5), f(0) - g(0)); }, -20, 20, 0.25)),
  () => { let v = 240, t = 0, six; while (v > 0) { v -= 15; if (++t === 6) six = v; } return match(six, t); },
  () => [{ test: (s) => all((x) => s(x) === (2 * x * x + x - 6 > 0), -30, 30, 0.125) }],
  ({ fn }) => (o) => { const f = fn(o); return near(f(-1), 0) && near(f(3), 0) && near(f(0), -3); },
  () => { const f = (x) => x * x + 2 * x + 5; return [all((x) => f(x) > 0, -50, 50, 0.125), all((x) => f(x) < f(x - 0.125), -20, 1, 0.125)]; },
  () => { const a = [10]; while (a.length < 15) a.push(a.at(-1) + 4); return [sum(a), a.findIndex((v) => v > 50) + 1]; },
  value((() => { const q = search((q) => near(6 * q ** 3, 48), -10, 10); return 6 / q; })()),
  () => { const a = range(1, 20).map((n) => (n % 2 ? -n : n)); return [a[4] === -5, a.every((v, i) => !i || v > a[i - 1])]; },
  value(20 * Math.tan(rad(60))),
  match(Math.cos(rad(120)), Math.sin(rad(150))),
  () => [Math.cos(Math.asin(0.6))],
  value(search((a) => a + 2 * a === 120, 1, 180, 1)),
  () => { const best = range(0, 600).map((k) => { const x = k / 100; return [area([[0, 0], [12, x], [12 - 2 * x, 8]]), x]; }).sort((a, b) => a[0] - b[0])[0]; return [best[1], best[0]]; },
  value(rad(80) * 9),
  () => { const D = [-4 + (4 - 2), 0 + (6 + 2)]; return [...D, Math.hypot(4 + 4, 6 - 0)]; },
  ({ task }) => { const [p] = pairs((x, y) => y === 2 * x - 1 && y === -x + 5); return [p, [-3, 2]].map((w) => task.right.map((r) => nums(r).join() === w.join())); },
  () => (o) => circle(o).join() === [1, -2, (4 - 1) ** 2 + (2 + 2) ** 2].join(),
  () => { const h = Math.sqrt(144 - 36); return [(Math.PI * 36 * h) / 3, Math.PI * 36 + Math.PI * 6 * 12]; },
  () => [6 * 3 ** 2 === 9 * 6, 3 ** 3 === 9],
  value(area([[0, 0], [4, 0], [2, 4 * Math.sin(rad(60))]]) * 5),
  value((() => { let k = 0; for (let z = 0; z < 4; z++) for (let d = 0; d < 5; d++) for (const deser of ['a', 'b', 'c', null]) k++; return k; })()),
  () => { const k = 'BBBBBCCC', p = pairs((a, b) => a !== b && a >= 0 && b >= 0 && a < 8 && b < 8, 8); return [p.filter(([a, b]) => k[a] === k[b]).length / p.length]; },
  () => { const x = search((x) => near((16 + 3 * x) / 5, 6.2)); return [x, median([3, x, 8, 5, 2 * x])]; },
];
const run = (f) => (ctx) => { const r = f(ctx); return ctx.task.type === 'matching' && typeof r === 'function' ? r(ctx) : r; };
export default Object.fromEntries(list.map((f, i) => [id(i + 1), run(f)]));
