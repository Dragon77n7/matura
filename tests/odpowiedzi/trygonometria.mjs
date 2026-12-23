// Niezależne rozwiązania: trygonometria – wartości liczone przez Math.sin itd. na kątach w stopniach.
const near = (a, b) => Math.abs(a - b) < 1e-7;
const rad = (d) => (d * Math.PI) / 180, deg = (r) => (r * 180) / Math.PI;
const sin = (d) => Math.sin(rad(d)), cos = (d) => Math.cos(rad(d)), tg = (d) => Math.tan(rad(d));
const value = (v) => ({ num }) => (o) => near(num(o.replace(/ m$/, '')), v);
const each = (f, a = 1, b = 89.9) => { for (let k = a; k < b; k += 0.7) if (!f(k)) return false; return true; };
const acos = (v) => deg(Math.acos(v)), asin = (v) => deg(Math.asin(v)), atan = (v) => deg(Math.atan(v));
/** Trójkąt o bokach p, q i kącie między nimi – trzeci bok ze współrzędnych wierzchołków. */
const third = (p, q, g) => Math.hypot(p - q * cos(g), q * sin(g));
const expr = { '$\\sin\\alpha$': sin, '$\\cos\\alpha$': cos, '$1$': () => 1, '$\\operatorname{tg}\\alpha$': tg };

export default {
  'mp-tr-01': value(sin(30) + cos(60)),
  'mp-tr-02': value(cos(asin(3 / 5))),
  'mp-tr-03': () => [sin(atan(5 / 12))],
  'mp-tr-04': value(tg(asin(3 / 5))),
  'mp-tr-05': () => [10 * cos(acos(0.6))],
  'mp-tr-06': value(sin(150)),
  'mp-tr-07': () => [!each((k) => sin(k) < 1.2), tg(atan(5)) > 4.99 && atan(5) < 90],
  'mp-tr-08': () => [tg(45) + 2 * sin(30)],
  'mp-tr-09': value(6 * sin(60)),
  'mp-tr-10': value(sin(17) ** 2 + cos(17) ** 2),
  'mp-tr-11': value(sin(atan(2))),
  'mp-tr-12': () => [2 * cos(120) + tg(135)],
  'mp-tr-13': value(cos(180 - asin(12 / 13))),
  'mp-tr-14': ({ num, task }) => [sin(135), cos(135), tg(60)].map((v) => task.right.map((r) => near(num(r), v))),
  'mp-tr-15': value((6 * 8 * sin(150)) / 2),
  'mp-tr-16': () => [third(5, 8, 60)],
  'mp-tr-17': () => { let l = 0, r = 45; for (let i = 0; i < 80; i++) { const m = (l + r) / 2; if (sin(m) + cos(m) < 7 / 5) l = m; else r = m; } return [Number((sin(l) * cos(l)).toFixed(10))]; },
  'mp-tr-18': () => (o) => each((k) => near((1 - cos(k) ** 2) / sin(k), expr[o](k))),
  'mp-tr-19': () => [12 * tg(atan(3 / 4))],
  'mp-tr-20': () => [each((k) => near(sin(180 - k), sin(k))), each((k) => near(cos(90 - k), cos(k)))],
  'mp-tr-21': () => { let l = 1, r = 500; for (let i = 0; i < 90; i++) { const x = (l + r) / 2; if (atan((x * tg(60)) / (x + 40)) < 30) l = x; else r = x; } const x = Number(l.toFixed(8)); return [x * tg(60), x]; },
  'mp-tr-22': () => { let g = 60; while (!near(third(3, 5, g), 7)) g += 0.5; const p = (3 * 5 * sin(g)) / 2; return [g, p, (2 * p) / 7]; },
  'mp-tr-23': () => each((k) => near(1 / cos(k) - cos(k), sin(k) * tg(k))),
  'mp-tr-24': () => { const a = atan(3); return [(2 * sin(a) + cos(a)) / (sin(a) - cos(a))]; },
  'mp-tr-25': () => { let l = 0, r = 10; for (let i = 0; i < 90; i++) { const h = (l + r) / 2; if (h / tg(30) + h / tg(45) < 10) l = h; else r = h; } return [l, 5 * l]; },
  'mp-tr-26': value(tg(acos(-1 / 3))),
  'mp-tr-27': () => [each((k) => sin(k) + cos(k) > 1), cos(60) > cos(30)],
  quiz: [
    () => (o) => o === 'przyległa przez przeciwprostokątną', value(sin(60)), () => (o) => o === 'tangensa', value(20 * sin(30)), value(cos(asin(0.8))),
    () => (o) => o.includes('(\\sin\\alpha)^{2}'), () => (o) => cos(Number(o.match(/\d+/)[0])) < 0, () => (o) => o.includes('naprzeciw boku $c$'),
  ],
};
