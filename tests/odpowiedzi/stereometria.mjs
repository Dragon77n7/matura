// Niezależne rozwiązania: stereometria – współrzędne w przestrzeni, a objętości przez sumowanie cienkich warstw.
const near = (a, b, e = 1e-7) => Math.abs(a - b) < e;
const PI = Math.PI, d2r = PI / 180;
const dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
/** Objętość bryły o wysokości H i polu przekroju S(z) – metoda Simpsona (dokładna dla wielomianów stopnia ≤ 3). */
const slices = (H, S) => (H / 6) * (S(0) + 4 * S(H / 2) + S(H));
const pyramid = (Sp, H) => slices(H, (z) => Sp * (1 - z / H) ** 2);
const triArea = (a, b, c) => { const p = (a + b + c) / 2; return Math.sqrt(p * (p - a) * (p - b) * (p - c)); };
const value = (v) => ({ num }) => (o) => near(num(o.replace(/ cm$/, '')), v);
const solve = (f, l, r) => { for (let i = 0; i < 100; i++) { const m = (l + r) / 2; if (f(m) * f(l) > 0) l = m; else r = m; } return Number(((l + r) / 2).toFixed(13)); };
const sq = (a, H) => ({ base: [[a / 2, a / 2, 0], [-a / 2, a / 2, 0], [-a / 2, -a / 2, 0], [a / 2, -a / 2, 0]], top: [0, 0, H] });
const lateral = ({ base, top }) => base.reduce((s, p, i) => { const q = base[(i + 1) % base.length]; return s + triArea(dist(p, q), dist(p, top), dist(q, top)); }, 0);

export default {
  'mp-sm-01': value(slices(3, () => 9)),
  'mp-sm-02': ({ fn }) => (o) => [1, 2.5, 7].every((a) => near(fn(o.replace(/a/g, 'x'))(a), dist([0, 0, 0], [a, a, a]))),
  'mp-sm-03': () => [PI * 9 * solve((h) => Math.hypot(3, h) - 5, 0, 10) / 3],
  'mp-sm-04': () => (o) => ({ szesnastokąt: 16, piętnastokąt: 15, ośmiokąt: 8, czworokąt: 4 })[o] + ({ szesnastokąt: 16, piętnastokąt: 15, ośmiokąt: 8, czworokąt: 4 })[o] === 16,
  'mp-sm-05': () => [solve((a) => 6 * a * a - 96, 0, 50)],
  'mp-sm-06': value(slices(5, () => PI * 9)),
  'mp-sm-07': () => { const kula = (r) => 2 * slices(r, (z) => PI * (r * r - z * z)); return [near(slices(4, () => PI * 9) / pyramid(PI * 9, 4), 3), near(kula(2) / kula(1), 2)]; },
  'mp-sm-08': () => [Number(pyramid(36, 5).toFixed(9))],
  'mp-sm-09': ({ num }) => (o) => { const V = (r) => 2 * slices(r, (z) => PI * (r * r - z * z)); return near(num(o), (V(3.0001) - V(2.9999)) / 0.0002, 1e-4); },
  'mp-sm-10': () => (o) => o === 'promieniem podstawy',
  'mp-sm-11': () => [dist([0, 0, 0], [3, 4, 12]), 2 * 3 * 4 + 2 * 3 * 12 + 2 * 4 * 12],
  'mp-sm-12': value(lateral(sq(6, 4))),
  'mp-sm-13': () => { const a = solve((x) => Math.hypot(x, x) - 8, 0, 20), H = solve((h) => Math.atan2(h, 8) - 45 * d2r, 0, 50); return [Number((a * a * H).toFixed(6))]; },
  'mp-sm-14': ({ num, task }) => [2 * slices(3, (z) => PI * (9 - z * z)), pyramid(PI * 9, 8), slices(8, () => PI * 9)].map((v) => task.right.map((r) => near(num(r), v))),
  'mp-sm-15': value((() => { const s = Math.sqrt(36); return 2 * PI * (s / 2) * s; })()),
  'mp-sm-16': () => { const r = 8 * Math.cos(60 * d2r), H = Math.sqrt(64 - r * r); return [pyramid(PI * r * r, H)]; },
  'mp-sm-17': () => { const ang = (p) => Math.atan2(p[2], Math.hypot(p[0], p[1])) / d2r; return [near(ang([1, 0, 1]), 45), near(ang([1, 1, 1]), 45)]; },
  'mp-sm-18': () => { const V = (k) => pyramid(PI * k * k, 3 * k); return [Number(((7 * V(2)) / V(1)).toFixed(9))]; },
  'mp-sm-19': value(slices(4, () => triArea(4, 4, 4))),
  'mp-sm-20': () => { const H = solve((h) => dist([4, 4, 0], [0, 0, h]) - 9, 0, 9); return [H, pyramid(64, H), dist([4, 0, 0], [0, 0, H])]; },
  'mp-sm-21': value(PI * 3 * dist([3, 0], [0, 4])),
  'mp-sm-22': value((30 * 1000) / (50 * 40)),
  'mp-sm-23': () => { const H = solve((h) => Math.atan2(h, 3) - 60 * d2r, 0, 50); return [pyramid(36, H), Number((36 + lateral(sq(6, H))).toFixed(6)), H / Math.hypot(3, 3)]; },
  'mp-sm-24': () => { let best = [0, 0, 0]; for (let i = 1; i < 600; i++) { const a = i / 100, h = (48 - 8 * a) / 4; if (4 * a * h > best[2] + 1e-9) best = [a, h, 4 * a * h]; } return best; },
  'mp-sm-25': () => [[1, 2, 2], [3, 4, 12], [0.5, 7, 1.3]].every(([a, b, c]) => near((a + b + c) ** 2 - dist([0, 0, 0], [a, b, c]) ** 2, 2 * (a * b + b * c + a * c))),
  'mp-sm-26': value((PI * 10) / (2 * PI)),
  'mp-sm-27': () => { const k = solve((x) => 6 * x * x - 24, 0, 9); return [near(k ** 3, 8), near(slices(1, () => PI * 4), slices(2, () => PI))]; },
  quiz: [
    value(5 + 5 + 5), value(dist([0, 0, 0], [2, 3, 6])), () => (o) => o === 'połowa przekątnej podstawy', value(pyramid(30, 4)),
    value(dist([6, 0], [0, 8])), value(8 * 7),
    () => (o) => near(Number(o.match(/\d+/)[0]), slices(3, () => 9)), () => (o) => { const [a, b] = o.match(/\d+/g).map(Number); return near((4 * PI * b * b) / (4 * PI * a * a), 25); },
  ],
};
