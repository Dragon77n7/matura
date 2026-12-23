// Wspólne pomoce do niezależnych rozwiązań w próbnych maturach.
export const near = (a, b) => Math.abs(a - b) < 1e-6;
/** Odpowiedź ABCD musi być równa v (jednostki i odstępy pomijamy). */
export const value = (v) => ({ num }) => (o) => near(num(o.replace(/ zł|\\%| cm| m$/g, '')), v);
export const nums = (o) => (o.replace(/\{,\}/g, '.').match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
/** Miejsca, w których f(x) = 0, na siatce co 1/24 od -40 do 40. */
export const zeros = (f) => { const r = []; for (let k = -960; k <= 960; k++) if (near(f(k / 24), 0)) r.push(Number((k / 24).toFixed(9)) + 0); return r; };
/** Zbiór ma dokładnie te liczby, które spełniają warunek. */
export const interval = (cond) => ({ set }) => (o) => { const s = set(o); for (let k = -240; k <= 240; k++) if (s(k / 8) !== cond(k / 8)) return false; return true; };
/** Dopasowanie: każda pozycja ma podaną wartość liczbową. */
export const match = (...values) => ({ num, task }) => values.map((v) => task.right.map((r) => near(num(r), v)));
export const search = (cond, from = -100, to = 100, step = 0.5) => { for (let v = from; v <= to; v += step) if (cond(v)) return v; return NaN; };
export const all = (cond, from = -50, to = 50, step = 1) => { for (let v = from; v <= to; v += step) if (!cond(v)) return false; return true; };
export const pairs = (cond, m = 60) => { const r = []; for (let x = -m; x <= m; x++) for (let y = -m; y <= m; y++) if (cond(x, y)) r.push([x, y]); return r; };
export const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
export const sum = (t) => t.reduce((x, y) => x + y, 0);
export const median = (t) => { const s = [...t].sort((a, b) => a - b), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
export const rad = (d) => (d * Math.PI) / 180;
/** Okrąg z odpowiedzi „(x-2)^{2}+(y+1)^{2}=9” → [x środka, y środka, r²]. */
export const circle = (o) => { const m = o.match(/\(x([+-]\d+)\)\^\{2\}\+\(y([+-]\d+)\)\^\{2\}=(\d+)/); return [-m[1], -m[2], +m[3]]; };
/** Pole wielokąta z listy wierzchołków. */
export const area = (p) => Math.abs(sum(p.map(([x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return x * v - u * y; }))) / 2;
