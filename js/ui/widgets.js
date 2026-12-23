// Interaktywne wykresy do lekcji: suwaki zmieniają współczynniki, a wykres i opis odświeżają się od razu.
// W pliku lekcji: { "type": "widget", "title": "…", "widget": "parabola-kanoniczna", "body": "co sprawdzić" }
// Nowy wykres = nowy wpis w WIDGETS: suwaki (params), wykres (graph) i opis pod wykresem (info).
import { esc, rich, $, $$ } from './dom.js';
import { graphSVG } from './graph.js';

/** Liczba do wzoru LaTeX: przecinek dziesiętny, najwyżej 2 miejsca po przecinku. */
const num = (v) => String(Math.round(v * 100) / 100).replace('.', '{,}');
/** Składnik sumy ze znakiem: 3 → „+3”, -2 → „-2”, 0 → nic. */
const signed = (v, tail = '') => (v === 0 ? '' : `${v > 0 ? '+' : '-'}${tail && Math.abs(v) === 1 ? '' : num(Math.abs(v))}${tail}`);
/** Współczynnik na początku wzoru: 1 → nic, -1 → „-”. */
const lead = (v) => (v === 1 ? '' : v === -1 ? '-' : num(v));
const VIEW = { x: [-8, 8], y: [-8, 8] };
/** Punkt pokazujemy tylko wtedy, gdy mieści się na rysunku. */
const visible = (p) => Math.abs(p.x) <= 8 && Math.abs(p.y) <= 8;

export const WIDGETS = {
  // y = a(x-p)²+q na tle y = x²: skąd bierze się przesunięcie wykresu
  'parabola-kanoniczna': {
    params: [
      { name: 'a', min: -3, max: 3, step: 0.5, value: 1 },
      { name: 'p', min: -5, max: 5, step: 1, value: 2 },
      { name: 'q', min: -5, max: 5, step: 1, value: 0 },
    ],
    graph: ({ a, p, q }) => ({
      ...VIEW,
      curves: [{ f: 'x^2', style: 'ghost' }, { f: `(${a})*(x-(${p}))^2+(${q})` }],
      vlines: [{ x: p }],
      points: [{ x: p, y: q, label: `W = (${p}, ${q})`.replace(/-/g, '−'), pos: a < 0 ? 'ne' : 'se' }],
      alt: `Parabola o wierzchołku (${p}, ${q}) na tle paraboli y = x²`,
    }),
    info: ({ a, p, q }) => {
      if (a === 0) return ['Dla $a=0$ kwadrat znika i zostaje pozioma prosta – to już nie jest funkcja kwadratowa.'];
      const inside = p === 0 ? 'x' : `(x${signed(-p)})`;
      const move = [p ? `o $${Math.abs(p)}$ w ${p > 0 ? 'prawo' : 'lewo'}` : '', q ? `o $${Math.abs(q)}$ w ${q > 0 ? 'górę' : 'dół'}` : ''].filter(Boolean);
      return [
        `$$f(x)=${lead(a)}${inside}^{2}${signed(q)}$$`,
        `Wierzchołek $W=(${p},${q})$ – ${move.length ? `przesunięcie ${move.join(' i ')}` : 'bez przesunięcia'}.`,
        `Ramiona ${a > 0 ? 'w górę' : 'w dół'}${Math.abs(a) > 1 ? ', parabola węższa niż $y=x^{2}$' : Math.abs(a) < 1 ? ', parabola szersza niż $y=x^{2}$' : ''}.`,
      ];
    },
  },

  // y = ax²+bx+c: delta, miejsca zerowe i wierzchołek na żywo
  'parabola-ogolna': {
    params: [
      { name: 'a', min: -3, max: 3, step: 0.5, value: 1 },
      { name: 'b', min: -6, max: 6, step: 1, value: -2 },
      { name: 'c', min: -6, max: 6, step: 1, value: -3 },
    ],
    graph: ({ a, b, c }) => {
      const points = [{ x: 0, y: c, label: `(0, ${c})`.replace(/-/g, '−'), pos: 'e' }];
      const vlines = [];
      if (a !== 0) {
        const p = -b / (2 * a), d = b * b - 4 * a * c;
        vlines.push({ x: p });
        points.push({ x: p, y: c - (b * b) / (4 * a), label: 'W', pos: a > 0 ? 's' : 'n' });
        if (d > 0) for (const s of [-1, 1]) points.push({ x: (-b + s * Math.sqrt(d)) / (2 * a), y: 0 });
      }
      return {
        ...VIEW,
        curves: [{ f: `(${a})*x^2+(${b})*x+(${c})` }],
        vlines: vlines.filter((v) => Math.abs(v.x) <= 8),
        points: points.filter(visible),
        alt: `Wykres funkcji o współczynnikach a = ${a}, b = ${b}, c = ${c}`,
      };
    },
    info: ({ a, b, c }) => {
      if (a === 0) return ['Dla $a=0$ znika $x^{2}$ i wykresem jest **prosta** – dlatego w definicji funkcji kwadratowej zakładamy $a\\ne 0$.'];
      const d = b * b - 4 * a * c, p = -b / (2 * a), q = c - (b * b) / (4 * a);
      const roots = d < 0 ? 'brak miejsc zerowych – parabola nie dotyka osi $Ox$'
        : d === 0 ? 'jedno miejsce zerowe – wierzchołek leży na osi $Ox$'
          : 'dwa miejsca zerowe – parabola przecina oś $Ox$ dwa razy';
      return [
        `$$f(x)=${lead(a)}x^{2}${signed(b, 'x')}${signed(c)}$$`,
        `$\\Delta=b^{2}-4ac=${num(d)}$ – ${roots}.`,
        `Wierzchołek: $p=-\\dfrac{b}{2a}${Number.isInteger(p * 100) ? '=' : '\\approx'}${num(p)}$, $q${Number.isInteger(q * 100) ? '=' : '\\approx'}${num(q)}$.`,
      ];
    },
  },

  // y = ax+b: tempo zmian (schodek) i punkt startu
  prosta: {
    params: [
      { name: 'a', min: -4, max: 4, step: 0.5, value: 2 },
      { name: 'b', min: -5, max: 5, step: 1, value: 1 },
    ],
    graph: ({ a, b }) => ({
      ...VIEW,
      curves: [{ f: `(${a})*x+(${b})` }, { f: `${b}`, from: 0, to: 1, style: 'step' }],
      segments: [{ x1: 1, y1: b, x2: 1, y2: a + b }],
      points: [{ x: 0, y: b, label: `(0, ${b})`.replace(/-/g, '−'), pos: 'w' }, { x: 1, y: a + b }].filter(visible),
      alt: `Prosta o współczynniku kierunkowym ${a} i wyrazie wolnym ${b}`,
    }),
    info: ({ a, b }) => [
      a === 0 ? `$$f(x)=${num(b)}$$` : `$$f(x)=${lead(a)}x${signed(b)}$$`,
      a === 0 ? 'Funkcja jest **stała** – wykres jest poziomy.' : `Krok o $1$ w prawo to zmiana wartości o $${num(a)}$. Funkcja jest **${a > 0 ? 'rosnąca' : 'malejąca'}**.`,
      a === 0 ? (b === 0 ? 'Cała oś $Ox$ – każda liczba jest miejscem zerowym.' : 'Brak miejsc zerowych.')
        : `Miejsce zerowe: $x_0=-\\dfrac{b}{a}${Number.isInteger((-b / a) * 100) ? '=' : '\\approx'}${num(-b / a + 0)}$.`,
    ],
  },

  // okrąg jednostkowy: cosinus to pierwsza, a sinus druga współrzędna punktu
  'okrag-jednostkowy': {
    params: [{ name: '\\alpha', key: 'k', min: 0, max: 180, step: 5, value: 40 }],
    graph: ({ k }) => {
      const t = (k * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
      const X = (x) => 210 + 160 * x, Y = (y) => 195 - 160 * y;
      const r = 34, end = [X(0) + r * c, Y(0) - r * s];
      return {
        kind: 'figure', box: [420, 230], alt: `Okrąg jednostkowy, kąt ${k} stopni`,
        items: [
          { path: `M${X(-1)} ${Y(0)}A160 160 0 0 1 ${X(1)} ${Y(0)}`, style: 'ghost' },
          { line: [20, Y(0), 400, Y(0)], style: 'axis' }, { line: [X(0), 222, X(0), 12], style: 'axis' },
          { line: [X(0), Y(0), X(c), Y(0)], style: 'cos' }, { line: [X(c), Y(0), X(c), Y(s)], style: 'sin' },
          { line: [X(0), Y(0), X(c), Y(s)] },
          { path: `M${X(0) + r} ${Y(0)}A${r} ${r} 0 0 0 ${end[0].toFixed(1)} ${end[1].toFixed(1)}` },
          { dot: [X(c), Y(s)] }, { text: 'P', at: [X(c) + (c < 0 ? -12 : 12), Y(s) - 8] },
          { text: '1', at: [X(1) + 10, Y(0) + 18] }, { text: '−1', at: [X(-1) - 8, Y(0) + 18] },
        ],
      };
    },
    info: ({ k }) => {
      const t = (k * Math.PI) / 180, r = (v) => num(Math.abs(v) < 1e-9 ? 0 : v);
      const eq = (v) => (Math.abs(v * 100 - Math.round(v * 100)) < 1e-9 ? '=' : '\\approx');
      const c = Math.cos(t), s = Math.sin(t);
      return [
        `$$P=(\\cos ${k}^\\circ,\\ \\sin ${k}^\\circ)$$`,
        `$\\cos ${k}^\\circ${eq(c)}${r(c)}$ (poziomo), $\\sin ${k}^\\circ${eq(s)}${r(s)}$ (pionowo)${k === 90 ? ', a tangens **nie istnieje**.' : `, $\\operatorname{tg} ${k}^\\circ${eq(s / c)}${r(s / c)}$.`}`,
        k < 90 ? 'Kąt ostry: punkt leży po prawej stronie, więc sinus i cosinus są nieujemne.' : k === 90 ? 'Kąt prosty: punkt jest na samej górze.' : 'Kąt rozwarty: punkt jest po lewej stronie, więc **cosinus jest ujemny**, a sinus nadal nie.',
      ];
    },
  },

  // znak trójmianu: gdzie parabola jest nad osią, a gdzie pod osią
  'nierownosc-kwadratowa': {
    params: [
      { name: 'x_1', min: -6, max: 0, step: 1, value: -2 },
      { name: 'x_2', min: 1, max: 6, step: 1, value: 3 },
    ],
    choices: [
      { name: 'a', label: 'Ramiona', options: [['1', 'w górę (a > 0)'], ['-1', 'w dół (a < 0)']] },
      { name: 'rel', label: 'Nierówność', options: [['<', 'f(x) < 0'], ['<=', 'f(x) ≤ 0'], ['>', 'f(x) > 0'], ['>=', 'f(x) ≥ 0']] },
    ],
    graph: (v) => {
      const a = Number(v.a) / 2, closed = v.rel.includes('=');
      const between = (v.rel[0] === '<') === (a > 0);
      const { x_1: l, x_2: r } = v;
      return {
        ...VIEW,
        curves: [{ f: `(${a})*(x-(${l}))*(x-(${r}))` }],
        ranges: between ? [{ from: l, to: r, closedLeft: closed, closedRight: closed }]
          : [{ to: l, closedRight: closed }, { from: r, closedLeft: closed }],
        alt: 'Parabola z zaznaczonym zbiorem rozwiązań nierówności',
      };
    },
    info: (v) => {
      const up = v.a === '1', closed = v.rel.includes('='), under = v.rel[0] === '<';
      const { x_1: l, x_2: r } = v;
      const [o, c] = closed ? ['[', ']'] : ['(', ')'];
      const set = under === up ? `x\\in${o}${l},${r}${c}` : `x\\in(-\\infty,${l}${c}\\cup${o}${r},+\\infty)`;
      return [
        `$$${set}$$`,
        `Szukamy miejsc, gdzie parabola jest **${under ? 'pod' : 'nad'} osią** $Ox$${closed ? ' lub na niej' : ''}. Ramiona są ${up ? 'w górę' : 'w dół'}, więc to jest ${under === up ? '**między** miejscami zerowymi' : '**na zewnątrz** miejsc zerowych'}.`,
        closed ? 'Nierówność nieostra ($\\le$, $\\ge$): miejsca zerowe należą do rozwiązania – kropki pełne, nawiasy kwadratowe.'
          : 'Nierówność ostra ($<$, $>$): miejsca zerowe nie należą do rozwiązania – kropki puste, nawiasy okrągłe.',
      ];
    },
  },
};

/** HTML pustego widżetu; wykres rysuje bindWidgets(). */
export function widgetHTML(name) {
  const w = WIDGETS[name];
  if (!w) return '';
  return `<div class="widget" data-widget="${esc(name)}">
    <div class="widget__graph"></div>
    <div class="widget__side">
      ${w.params.map((p) => `<label class="slider"><span class="slider__name">${rich(`$${p.name}$`)} = <output>${p.value}</output></span>
        <input type="range" data-param="${p.key || p.name}" min="${p.min}" max="${p.max}" step="${p.step}" value="${p.value}"></label>`).join('')}
      ${(w.choices || []).map((c) => `<label class="slider"><span class="slider__name">${esc(c.label)}</span>
        <select class="input" data-choice="${c.name}">${c.options.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('')}</select></label>`).join('')}
      <div class="widget__info" aria-live="polite"></div>
    </div>
  </div>`;
}

/** Uruchom wszystkie widżety na ekranie. */
export function bindWidgets(root) {
  for (const el of $$('[data-widget]', root)) {
    const w = WIDGETS[el.dataset.widget];
    const draw = () => {
      const values = {};
      for (const i of $$('[data-param]', el)) {
        values[i.dataset.param] = Number(i.value);
        i.previousElementSibling.querySelector('output').textContent = i.value.replace('.', ',').replace('-', '−');
      }
      for (const s of $$('[data-choice]', el)) values[s.dataset.choice] = s.value;
      $('.widget__graph', el).innerHTML = graphSVG(w.graph(values));
      $('.widget__info', el).innerHTML = w.info(values).map((line) => `<div>${rich(line)}</div>`).join('');
    };
    el.addEventListener('input', draw);
    draw();
  }
}
