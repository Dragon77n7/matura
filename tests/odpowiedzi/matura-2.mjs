// Niezależne rozwiązania: próbna matura nr 2.
import { near, value, zeros, match, search, all, range, sum, median, rad, area } from './wspolne.mjs';
const id = (n) => `mp-m2-${String(n).padStart(2, '0')}`;
const dice = range(1, 6).flatMap((a) => range(1, 6).map((b) => [a, b]));
const list = [
  value(Math.sqrt(72) + Math.sqrt(32)),
  // równa wartość ORAZ poprawny zapis: pierwszy czynnik od 1 do 10
  ({ num }) => (o) => { const m = Number(o.replace(/\$/g, '').split('\\cdot')[0].replace('{,}', '.')); return Math.abs(num(o) - 3e5 * 4e-8) < 1e-9 && m >= 1 && m < 10; },
  value((() => { let k = 5000; for (let i = 0; i < 2; i++) k += k * 0.04; return k; })()),
  () => [near(5 * 1.03, 8), near(5 * 1.6, 8)],
  () => all((a) => all((b) => a * a + b * b + 2 >= 2 * a + 2 * b, -10, 10, 0.25), -10, 10, 0.25),
  ({ fn }) => (o) => all((x) => near(fn(o)(x), (x + 2) ** 2 - (x - 1) * (x + 1))),
  () => [search((x) => 5 * x - 3 > 2 * (x + 4), -100, 100, 1)],
  value(search((z) => { const d = (9 - z) / 2; return near(3 * z + 2 * d, 19); }, 0)),
  () => { const [a, b, c] = zeros((x) => (x * x - 5 * x - 14) * (2 * x + 1)); return [a, c, b]; },
  ({ task }) => {
    const m = range(-40, 40).map((k) => k / 8);
    const up = (v) => 2 * v - 6 > 0, none = (v) => all((x) => (2 * v - 6) * x + 4 !== 0, -400, 400, 1) && 2 * v - 6 === 0;
    const says = (r, v) => { const [, op, c] = r.match(/m([<>=])(\d+)/); return op === '>' ? v > c : op === '<' ? v < c : v === +c; };
    return [up, none].map((cond) => task.right.map((r) => m.every((v) => says(r, v) === cond(v))));
  },
  ({ num }) => (o) => { const [a, b] = o.split(' i ').map((s) => num(s.replace(/\$?[ab]=|\$/g, ''))); return near(a * 0 + b, 2) && near(a * 4 + b, 0); },
  () => { const a = search((a) => near(a * 4 - 9, -5) && a !== 0, -10, 10, 0.25), f = (x) => a * (x - 2) ** 2 - 9; return [f, ...zeros(f)]; },
  value(Math.min(...range(32, 56).map((k) => (k / 8) ** 2 - (6 * k) / 8 + 1))),
  () => { const f = (x) => -((x + 2) ** 2) + 5; return [Math.max(...range(-80, 80).map((k) => f(k / 8))) === 5, f(0) === 5]; },
  () => { let s = 0, n = 0; while (s < 210) s += 3 + 4 * n++; return s === 210 ? [n] : []; },
  value((() => { let a = 2; for (let i = 1; i < 4; i++) a = 2 * a + 1; return a; })()),
  match(12 / 2 / 2 / 2, 12 + 6 + 3),
  value(Math.sin(rad(37)) ** 2 + Math.sin(rad(53)) ** 2),
  match(Math.sin(Math.atan2(8, 15)), Math.tan(Math.atan2(15, 8))),
  () => { const a = Math.PI - Math.asin(0.6); return [Math.cos(a), Math.tan(a)]; },
  value((() => { const t = Math.acos(5 / 13); return Math.hypot(13 - 5 * Math.cos(t), 5 * Math.sin(t)); })()),
  () => { const C = [3, 6 * Math.sin(rad(60))]; return [near(C[1], 3 * Math.sqrt(3)), near(Math.hypot(3, C[1] / 3), Math.sqrt(3))]; },
  () => { const h = search((h) => near(Math.hypot(6, h), 10), 0), p = [[0, 0], [20, 0], [14, h], [6, h]]; return [h, area(p), Math.hypot(...p[2])]; },
  () => [(x) => 2 * (x - (-1 + 5) / 2) + (4 + 0) / 2],
  () => [Math.hypot(4 - 1, 5 - 1) === 5, [-1, 1].join() === '1,-1'],
  ({ task }) => (o) => { const [a, b, r2] = [-3, 4, 16], r = Math.sqrt(r2); return [Math.abs(b) === r, Math.abs(a) === r, a * a + b * b === r2, a === 3 && b === -4][task.options.indexOf(o)]; },
  () => { const H = Math.hypot(6, 6) * Math.tan(rad(45)), hs = Math.hypot(6, H); return [(144 * H) / 3, 144 + 4 * 0.5 * 12 * hs]; },
  value(Math.PI * 6 * Math.hypot(6, 8)),
  value(range(100, 999).filter((n) => new Set(String(n)).size === 3 && [...String(n)].every((c) => c >= '1' && c <= '6')).length),
  () => [dice.filter(([a, b]) => (a * b) % 6 === 0).length / dice.length],
  () => { const d = [2, 2, 2, 3, 3, 3, 3, 3, ...Array(8).fill(4), 5, 5, 5, 5]; return match(sum(d) / 20, median(d)); },
  () => [sum([4, 4, 4, 2, 5]) / 5],
];
const run = (f) => (ctx) => { const r = f(ctx); return ctx.task.type === 'matching' && typeof r === 'function' ? r(ctx) : r; };
export default Object.fromEntries(list.map((f, i) => [id(i + 1), run(f)]));
