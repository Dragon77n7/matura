// Niezależne rozwiązania: planimetria – figury ustawione w układzie współrzędnych, pola ze wzoru sznurowadłowego.
const near = (a, b) => Math.abs(a - b) < 1e-7;
const d2r = Math.PI / 180;
const dist = ([a, b], [c, d]) => Math.hypot(a - c, b - d);
const area = (...p) => Math.abs(p.reduce((s, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - u * y; }, 0)) / 2;
const angle = (a, v, b) => { const p = [a[0] - v[0], a[1] - v[1]], q = [b[0] - v[0], b[1] - v[1]]; return Math.acos((p[0] * q[0] + p[1] * q[1]) / (Math.hypot(...p) * Math.hypot(...q))) / d2r; };
const at = (r, deg) => [r * Math.cos(deg * d2r), r * Math.sin(deg * d2r)];
const value = (v) => ({ num }) => (o) => near(num(o), v);
const deg = (o) => Number(o.replace(/\$|\^\{?\\circ\}?/g, '').replace('{,}', '.'));
/** Punkt przecięcia prostych AB i CD. */
const cross = (A, B, C, D) => { const r = [B[0] - A[0], B[1] - A[1]], s = [D[0] - C[0], D[1] - C[1]]; const t = ((C[0] - A[0]) * s[1] - (C[1] - A[1]) * s[0]) / (r[0] * s[1] - r[1] * s[0]); return [A[0] + t * r[0], A[1] + t * r[1]]; };

export default {
  'mp-pl-01': value(area([0, 0], [6, 0], at(6, 60))),
  'mp-pl-02': () => (o) => near(deg(o), angle(at(1, 0), at(1, 200), at(1, 140))),
  'mp-pl-03': () => { for (let b = 1; b < 10; b++) if (near(dist([0, 0], [6, b]), 10)) return [area([0, 0], [6, 0], [6, b], [0, b])]; },
  'mp-pl-04': ({ num }) => (o) => { const s = [4, 9, num(o)].sort((a, b) => a - b); return s[0] + s[1] > s[2]; },
  'mp-pl-05': () => [Number(angle([0, 0], at(1, 0), at(1, 40)).toFixed(8))],
  'mp-pl-06': () => { const all = [20, 70, 100, 160].map((t) => angle([-1, 0], at(1, t), [1, 0])); return (o) => all.every((a) => near(a, deg(o))); },
  'mp-pl-07': () => {
    let perp = true, equal = true;
    for (let t = 10; t < 180; t += 10) { const B = [3, 0], D = at(3, t), C = [B[0] + D[0], D[1]]; perp &&= near(C[0] * (D[0] - B[0]) + C[1] * (D[1] - B[1]), 0); equal &&= near(dist([0, 0], C), dist(B, D)); }
    return [perp, equal];
  },
  'mp-pl-08': value((60 / 360) * Math.PI * 36),
  'mp-pl-09': () => [Math.min(3, 5, 6) * (18 / Math.max(3, 5, 6))],
  'mp-pl-10': value(dist([0, 5], [12, 0])),
  'mp-pl-11': () => { let h = 0; while (!near(dist([0, h], [5, 0]), 13)) h += 0.5; return [h, area([-5, 0], [5, 0], [0, h])]; },
  'mp-pl-12': () => { const C = [0, 10], A = [0, 0], B = [15, 0], D = [0, 6], E = cross(B, C, D, [1, 6]); return (o) => near(Number(o.replace(/\$/g, '')) || NaN, dist(D, E)); },
  'mp-pl-13': value((() => { const t = [[0, 0], [5, 0], [1, 2]]; return near(area(...t), 5) ? area(...t.map(([x, y]) => [3 * x, 3 * y])) : NaN; })()),
  'mp-pl-14': ({ num, task }) => [area([3, 0], [0, 4], [-3, 0], [0, -4]), area([0, 0], [7, 0], [3, 6], [0, 6]), area([0, 0], [8, 0], [8 + at(5, 30)[0], at(5, 30)[1]], at(5, 30))].map((v) => task.right.map((r) => near(num(r), v))),
  'mp-pl-15': () => { let t = 1; while (!near(angle([0, 0], at(1, 0), at(1, t)), 25)) t++; return [Number(angle(at(1, 0), at(1, t / 2 + 180), at(1, t)).toFixed(8))]; },
  'mp-pl-16': value((() => { let x = 0; while (!near(dist([x, 6], [0, 0]), 10)) x += 0.5; return dist([x, 6], [-x, 6]); })()),
  'mp-pl-17': () => { const l = (120 / 360) * 2 * Math.PI * 6; return [l, l + 6 + 6]; },
  'mp-pl-18': () => { let y = 0; while (!near(dist([4, 0], [0, y]), 5)) y += 0.5; return [area([4, 0], [0, y], [-4, 0], [0, -y])]; },
  'mp-pl-19': () => { const ang = (o, a, b) => Math.acos((a * a + b * b - o * o) / (2 * a * b)) / d2r; const [k6, k7, k10] = [ang(6, 7, 10), ang(7, 6, 10), ang(10, 6, 7)]; return [k10 > 90, k7 > k6 && k7 > k10]; },
  'mp-pl-20': () => { let h = 0; while (!near(dist([0, 0], [4, h]), 5)) h += 0.5; return [area([0, 0], [14, 0], [10, h], [4, h]), dist([0, 0], [10, h])]; },
  'mp-pl-21': ({ num }) => (o) => { const a = 12 / Math.sqrt(3), S = [0, num(o)]; return near(area([-a / 2, 0], [a / 2, 0], [0, 6]), (3 * a * S[1]) / 2); },
  'mp-pl-22': value(dist([4.5, 6], [0, 0])),
  'mp-pl-23': () => { let best = [0, 0, 0]; for (let x = 0; x <= 8; x += 0.01) { const y = cross([8, 0], [0, 6], [x, 0], [x, 1])[1]; if (x * y > best[2] + 1e-9) best = [x, y, x * y]; } return best.map((v) => Number(v.toFixed(3))); },
  'mp-pl-24': () => [15, 40, 90, 133].every((t) => near(angle([-2, 0], at(2, t), [2, 0]), 90)),
  'mp-pl-25': () => [[[0, 0], [5, 1], [2, 3]], [[1, -2], [4, 0], [-3, 6]]].every(([A, B, D]) => { const C = [B[0] + D[0] - A[0], B[1] + D[1] - A[1]], E = [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2]; const F = cross(A, E, D, C); return near(dist(D, F), 2 * dist(D, C)); }),
  'mp-pl-26': () => { let h = 0; while (!near(angle([-4, 0], [0, h], [9, 0]), 90)) h += 0.5; return [h]; },
  'mp-pl-27': value(Math.PI * dist([0, 0], [2, 2]) ** 2 - 16),
  'mp-pl-28': () => { const shapes = (k) => new Set([[k, k, 180 - 2 * k], [k, (180 - k) / 2, (180 - k) / 2]].filter((t) => t.every((x) => x > 0)).map((t) => t.sort((a, b) => a - b).join())).size; return [shapes(100) === 1, shapes(50) === 1]; },
  quiz: [
    () => (o) => o === (25 + 36 < 64 ? 'rozwartokątny' : ''), () => (o) => o === 'dwusiecznych kątów',
    () => (o) => near(deg(o), 2 * 35), () => (o) => deg(o) === 90,
    () => (o) => Number(o.match(/\d+/)[0]) === area([0, 0], [4, 0], [4, 4], [0, 4]), value(area([5, 0], [0, 2], [-5, 0], [0, -2])),
    () => (o) => o === 'dwa boki i kąt między nimi', value(dist([0, 0], [3, 4])),
  ],
};
