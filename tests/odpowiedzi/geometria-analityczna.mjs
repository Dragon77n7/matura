// Niezależne rozwiązania: geometria analityczna – odległości i podstawianie do równań.
const near = (a, b) => Math.abs(a - b) < 1e-7;
const dist = ([a, b], [c, d]) => Math.hypot(a - c, b - d);
const pt = (o) => o.replace(/\$|\\/g, '').match(/\((-?[\d.]+),\s*(-?[\d.]+)\)/).slice(1).map(Number);
const same = (p, q) => near(p[0], q[0]) && near(p[1], q[1]);
/** Okrąg z tekstu „(x-2)^{2}+(y+5)^{2}=9” → środek i promień. */
const circle = (o) => {
  const t = o.replace(/\$/g, ''); const c = (v) => { const m = t.match(new RegExp(`\\(${v}([+-]\\d+)\\)`)); return m ? -Number(m[1]) + 0 : 0; };
  return { s: [c('x'), c('y')], r: Math.sqrt(Number(t.split('=')[1])) };
};
/** Punkty wspólne okręgu z osią: szukamy zmian znaku i miejsc styczności na gęstej siatce. */
const onAxis = ({ s, r }, axis) => { const p = []; for (let k = -2000; k <= 2000; k++) { const v = k / 100, q = axis === 'x' ? [v, 0] : [0, v]; if (near(dist(q, s), r)) p.push(v); } return p; };
const value = (v) => ({ num }) => (o) => near(num(o), v);

export default {
  'mp-ga-01': () => (o) => { const s = pt(o); return near(dist(s, [-2, 4]), dist(s, [6, 0])) && near(dist(s, [-2, 4]) * 2, dist([-2, 4], [6, 0])); },
  'mp-ga-02': ({ num }) => (o) => near(1 * 1 + 2 * num(o), 0), // iloczyn skalarny wektorów (1, 2) i (1, a)
  'mp-ga-03': () => [dist([1, 2], [4, 6])],
  'mp-ga-04': () => (o) => { const s = pt(o); return [[5, -5], [-1, -5], [2, -2], [2, -8]].every((q) => near((q[0] - 2) ** 2 + (q[1] + 5) ** 2, 9) && near(dist(s, q), 3)); },
  'mp-ga-05': () => [dist([0, 0], [0, Math.sqrt(49)])],
  'mp-ga-06': () => (o) => { const p = pt(o); return p[0] === 3 && p[1] - 4 === 0 && dist(p, [3, -4]) === 8; },
  'mp-ga-07': ({ fn }) => (o) => near(fn(o)(2), 1),
  'mp-ga-08': () => [2 * 1 + 3 === 5, near(3 * 7 + 1 - (-3 * 7 + 1), 3 * 2 + 1 - (-3 * 2 + 1))],
  'mp-ga-09': () => [4 + (4 - 1)],
  'mp-ga-10': () => (o) => o === '$y=-2$',
  'mp-ga-11': () => [(x) => -1 + -2 * (x - 3)],
  'mp-ga-12': () => (o) => { const [x, y] = pt(o); return y === 2 * x - 3 && y === -x + 6; },
  'mp-ga-13': () => (o) => { const c = circle(o), A = [-1, 2], B = [5, 10]; return near(dist(c.s, A), c.r) && near(dist(c.s, B), c.r) && near(2 * c.r, dist(A, B)); },
  'mp-ga-14': ({ task }) => task.left.map((l) => {
    const t = l.replace('$x^{2}', '$(x+0)^{2}').replace('+y^{2}', '+(y+0)^{2}'), { s, r } = circle(t);
    return [s[1] === 0, s[0] === 0, Math.abs(s[0]) === r && Math.abs(s[1]) === r, near(dist(s, [0, 0]), r)];
  }),
  'mp-ga-15': () => { const [A, B, C] = [[1, 1], [7, 1], [3, 5]]; return [Math.abs((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])) / 2]; },
  'mp-ga-16': () => [dist([0, 4], [3, 0])],
  'mp-ga-17': () => [near(dist([2, 1], [1, -2]) ** 2, 10), near(dist([2, 1], [1, -2]), 10)],
  'mp-ga-18': value((() => { const y = (x) => (2 * x + 6) / 3; return y(1) - y(0); })()),
  'mp-ga-19': () => { for (let m = -20; m < 20; m += 0.5) if (2 * m - 1 === 5) return [m]; },
  'mp-ga-20': () => { const [A, B, C] = [[-2, 1], [4, 3], [6, 7]]; return [A[0] + C[0] - B[0], A[1] + C[1] - B[1], dist(A, C)]; },
  'mp-ga-21': () => { const c = { s: [3, 2], r: 2 }; const n = onAxis(c, 'x').length + onAxis(c, 'y').length; return (o) => ['zero', 'jeden', 'dwa', 'trzy'].indexOf(o.split(' ')[0]) === n; },
  'mp-ga-22': () => (o) => { const c = circle(o); return same(c.s, [-2, 1]) && c.r === 3; },
  'mp-ga-23': () => { let x = -50; while (!near(dist([x, 0], [1, 2]), dist([x, 0], [7, 4]))) x += 0.5; const a = dist([x, 0], [1, 2]), b = dist([x, 0], [7, 4]), c = dist([1, 2], [7, 4]); if (!near(a * a + b * b, c * c)) return [NaN]; return [x, 0, (a * b) / 2]; },
  'mp-ga-24': () => { const [A, B, C] = [[-1, 2], [3, 5], [6, 1]]; return dist(A, B) === dist(B, C) && near(dist(A, B) ** 2 + dist(B, C) ** 2, dist(A, C) ** 2); },
  'mp-ga-25': () => { const r = dist([2, 3], [6, 6]), p = onAxis({ s: [2, 3], r }, 'x'); return [r, ...p, p[1] - p[0]]; },
  'mp-ga-26': () => { for (let b = 0.5; b < 50; b += 0.5) if (near((b * (b / 2)) / 2, 9)) return [b]; },
  'mp-ga-27': ({ fn }) => (o) => { const f = fn(o); return near(f(-1), 4) && near(f(1), 0); },
  'mp-ga-28': () => { let a = true, b = false; for (let m = -50; m <= 50; m += 0.25) { a &&= m * 3 - 3 * m === 0; b ||= m > 0 && m + 1 < 0; } return [a, b]; },
  quiz: [
    () => (o) => { const s = pt(o); return near(dist(s, [-4, 1]), dist(s, [2, 7])) && near(2 * dist(s, [2, 7]), dist([-4, 1], [2, 7])); }, value(dist([0, 0], [-5, -12])),
    value(dist([0, 0], [6, 8])), () => (o) => o === 'pionowa', value(-4 / 2),
    () => (o) => { const [x, y] = pt(o), r = Number(o.match(/r=(\d+)/)[1]); return near(dist([x, y], [4, -4]), r) && near(dist([x, y], [0, 0]), r) && 16 + 0 === 16 && x * x + (y + 4) ** 2 === 0; },
    () => (o) => same(pt(o), [2, 5]), () => (o) => o === '$(x,3x)$', () => (o) => o === 'prostokątny',
  ],
};
