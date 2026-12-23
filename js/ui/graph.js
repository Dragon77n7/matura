// Rysunki SVG opisane danymi w plikach JSON – bez dodatkowych bibliotek.
//
// 1) Wykres w układzie współrzędnych (domyślnie):
//    { "x": [-2, 6], "y": [-3, 8],                  zakres osi
//      "curves": [{ "f": "x^2-4x+3", "style": "main" }],   style: main | alt | ghost (przerywana)
//      "points": [{ "x": 2, "y": -1, "label": "W", "pos": "s", "open": false }],
//      "vlines": [{ "x": 2, "label": "x = 2" }],    linie pionowe (np. oś symetrii)
//      "ranges": [{ "from": 1, "to": 3, "closedLeft": true, "closedRight": true }],  zbiór zaznaczony na osi Ox
//                                                   (brak from / to = nieskończoność)
//      "noTicks": true, "xLabel": "t", "yLabel": "h", "alt": "opis dla czytników ekranu" }
// 2) Figura (szkic geometryczny) we własnych współrzędnych rysunku:
//    { "kind": "figure", "box": [320, 200], "items": [
//      { "poly": [[10,10],[90,10],[90,60]], "style": "main" }, { "line": [0,0,50,50], "style": "ghost" },
//      { "text": "x", "at": [50, 80] } ], "alt": "…" }
//
// 3) Oś liczbowa: { "kind": "axis", "x": [-5, 5], "ranges": […jak wyżej], "points": [{ "x": 4, "label": "4" }], "alt": "…" }
//
// Kolory pochodzą z CSS (klasy .g-…), więc tryb ciemny działa sam.
import { tokenize, parseSegment, evaluate } from '../core/expr.js';
import { esc } from './dom.js';

const WIDTH = 420;
const PAD = 16;
let clipNo = 0; // każdy rysunek potrzebuje własnego id obszaru przycinania

/** Tekst wzoru („x^2-4x+3”) → funkcja JavaScript. */
export function compile(source) {
  const node = parseSegment(tokenize(source) || []);
  if (!node || node.t !== 'chain' || node.items.length !== 1) throw new Error(`Nie rozumiem wzoru funkcji: ${source}`);
  return (x) => evaluate(node.items[0], { x });
}

/** Liczba na osi: przecinek dziesiętny i prawdziwy znak minus. */
const axisNumber = (v) => String(Math.round(v * 100) / 100).replace('.', ',').replace('-', '−');

/** „Ładny” odstęp podziałki (1, 2, 5, 10, …), żeby liczby na osi się nie zlewały. */
function niceStep(pixelsPerUnit) {
  for (let base = 1; ; base *= 10) {
    for (const m of [1, 2, 5]) if (base * m * pixelsPerUnit >= 26) return base * m;
  }
}

/** Przesunięcie podpisu względem punktu (strony świata: n = góra, se = prawy dół itd.). */
const LABEL_POS = {
  n: [0, -11, 'middle'], s: [0, 21, 'middle'], e: [10, 5, 'start'], w: [-10, 5, 'end'],
  ne: [8, -8, 'start'], nw: [-8, -8, 'end'], se: [8, 18, 'start'], sw: [-8, 18, 'end'],
};

export function graphSVG(spec) {
  const inner = (spec.kind === 'figure' ? figure : spec.kind === 'axis' ? numberLine : plot)(spec);
  return `<figure class="graph"><svg viewBox="0 0 ${inner.w} ${inner.h}" role="img" aria-label="${esc(spec.alt || 'Rysunek pomocniczy')}">${inner.svg}</svg>
    ${spec.caption ? `<figcaption>${esc(spec.caption)}</figcaption>` : ''}</figure>`;
}

// ---------------------------------------------------------------- układ współrzędnych

function plot(spec) {
  const [x0, x1] = spec.x, [y0, y1] = spec.y;
  const w = WIDTH;
  // Najlepiej taka sama jednostka na obu osiach; przy bardzo wysokich wykresach oś Oy jest ściśnięta.
  const h = Math.round(Math.min(420, Math.max(230, ((w - 2 * PAD) * (y1 - y0)) / (x1 - x0) + 2 * PAD)));
  const kx = (w - 2 * PAD) / (x1 - x0), ky = (h - 2 * PAD) / (y1 - y0);
  const X = (x) => +(PAD + (x - x0) * kx).toFixed(2);
  const Y = (y) => +(h - PAD - (y - y0) * ky).toFixed(2);
  const axisX = Y(Math.min(y1, Math.max(y0, 0))), axisY = X(Math.min(x1, Math.max(x0, 0)));
  const out = [];

  // siatka i liczby na osiach
  if (!spec.noTicks) {
    const sx = niceStep(kx), sy = niceStep(ky);
    for (let v = Math.ceil(x0 / sx) * sx; v <= x1 + 1e-9; v += sx) {
      out.push(`<line class="g-grid" x1="${X(v)}" y1="${PAD}" x2="${X(v)}" y2="${h - PAD}"/>`);
      if (Math.abs(v) > 1e-9 && X(v) < w - PAD - 8) out.push(`<text class="g-tick" x="${X(v)}" y="${Math.min(axisX + 14, h - 3)}" text-anchor="middle">${axisNumber(v)}</text>`);
    }
    for (let v = Math.ceil(y0 / sy) * sy; v <= y1 + 1e-9; v += sy) {
      out.push(`<line class="g-grid" x1="${PAD}" y1="${Y(v)}" x2="${w - PAD}" y2="${Y(v)}"/>`);
      if (Math.abs(v) > 1e-9 && Y(v) > PAD + 8) out.push(`<text class="g-tick" x="${axisY - 5}" y="${Y(v) + 4}" text-anchor="end">${axisNumber(v)}</text>`);
    }
  }
  // osie ze strzałkami
  out.push(`<path class="g-axis" d="M${PAD} ${axisX}H${w - 6}m-7 -4l7 4l-7 4"/>`);
  out.push(`<path class="g-axis" d="M${axisY} ${h - PAD}V6m-4 7l4 -7l4 7"/>`);
  out.push(`<text class="g-name" x="${w - 8}" y="${axisX - 8}" text-anchor="end">${esc(spec.xLabel || 'x')}</text>`);
  out.push(`<text class="g-name" x="${axisY + 9}" y="16">${esc(spec.yLabel || 'y')}</text>`);

  for (const v of spec.vlines || []) {
    out.push(`<line class="g-vline" x1="${X(v.x)}" y1="${PAD}" x2="${X(v.x)}" y2="${h - PAD}"/>`);
    if (v.label) out.push(`<text class="g-label" x="${X(v.x) + 6}" y="${h - PAD - 4}">${esc(v.label)}</text>`);
  }

  // krzywe: łamana z wielu punktów, przycięta do obszaru wykresu
  const clip = `g-clip-${++clipNo}`;
  out.push(`<clipPath id="${clip}"><rect x="${PAD}" y="${PAD - 6}" width="${w - 2 * PAD}" height="${h - 2 * PAD + 12}"/></clipPath>`);
  const path = (f, from, to) => {
    const pts = [];
    for (let i = 0; i <= 160; i++) {
      const x = from + ((to - from) * i) / 160, y = f(x);
      if (Number.isFinite(y)) pts.push(`${X(x)} ${Math.max(-2000, Math.min(2000, Y(y)))}`);
    }
    return 'M' + pts.join('L');
  };
  const curves = (spec.curves || []).map((c) => ({ ...c, fn: compile(c.f) }));
  for (const c of curves) {
    out.push(`<path class="g-curve g-curve--${c.style || 'main'}" clip-path="url(#${clip})" d="${path(c.fn, c.from ?? x0, c.to ?? x1)}"/>`);
  }
  // odcinki, np. pionowa część „schodka” przy funkcji liniowej
  for (const s of spec.segments || []) out.push(`<line class="g-curve g-curve--step" clip-path="url(#${clip})" x1="${X(s.x1)}" y1="${Y(s.y1)}" x2="${X(s.x2)}" y2="${Y(s.y2)}"/>`);
  // zaznaczony zbiór: gruba linia na osi Ox i pogrubiony kawałek pierwszej krzywej
  for (const r of spec.ranges || []) {
    const a = r.from ?? x0, b = r.to ?? x1;
    if (curves[0]) out.push(`<path class="g-curve g-curve--sel" clip-path="url(#${clip})" d="${path(curves[0].fn, a, b)}"/>`);
    out.push(`<line class="g-range" x1="${X(a)}" y1="${axisX}" x2="${X(b)}" y2="${axisX}"/>`);
    if (r.from !== undefined) out.push(`<circle class="g-end ${r.closedLeft ? '' : 'g-end--open'}" cx="${X(a)}" cy="${axisX}" r="5"/>`);
    if (r.to !== undefined) out.push(`<circle class="g-end ${r.closedRight ? '' : 'g-end--open'}" cx="${X(b)}" cy="${axisX}" r="5"/>`);
  }
  for (const p of spec.points || []) {
    out.push(`<circle class="g-point ${p.open ? 'g-point--open' : ''}" cx="${X(p.x)}" cy="${Y(p.y)}" r="4.5"/>`);
    if (p.label) {
      const [dx, dy, anchor] = LABEL_POS[p.pos || 'ne'];
      out.push(`<text class="g-label" x="${X(p.x) + dx}" y="${Y(p.y) + dy}" text-anchor="${anchor}">${esc(p.label)}</text>`);
    }
  }
  return { w, h, svg: out.join('') };
}

// ---------------------------------------------------------------- oś liczbowa

function numberLine(spec) {
  const w = WIDTH, h = 74, y = 40;
  const [x0, x1] = spec.x;
  const k = (w - 2 * PAD - 12) / (x1 - x0);
  const X = (x) => +(PAD + (x - x0) * k).toFixed(2);
  const out = [`<path class="g-axis" d="M${PAD} ${y}H${w - 6}m-7 -4l7 4l-7 4"/>`];
  const step = niceStep(k);
  for (let v = Math.ceil(x0 / step) * step; v <= x1 + 1e-9; v += step) {
    out.push(`<line class="g-axis" x1="${X(v)}" y1="${y - 4}" x2="${X(v)}" y2="${y + 4}"/><text class="g-tick" x="${X(v)}" y="${y + 22}" text-anchor="middle">${axisNumber(v)}</text>`);
  }
  for (const r of spec.ranges || []) {
    const a = r.from === undefined ? PAD : X(r.from), b = r.to === undefined ? w - PAD : X(r.to);
    out.push(`<line class="g-range" x1="${a}" y1="${y}" x2="${b}" y2="${y}"/>`);
    if (r.from !== undefined) out.push(`<circle class="g-end ${r.closedLeft ? '' : 'g-end--open'}" cx="${a}" cy="${y}" r="5.5"/>`);
    if (r.to !== undefined) out.push(`<circle class="g-end ${r.closedRight ? '' : 'g-end--open'}" cx="${b}" cy="${y}" r="5.5"/>`);
  }
  for (const p of spec.points || []) {
    out.push(`<circle class="g-point" cx="${X(p.x)}" cy="${y}" r="4.5"/>`);
    if (p.label) out.push(`<text class="g-label" x="${X(p.x)}" y="${y - 13}" text-anchor="middle">${esc(p.label)}</text>`);
  }
  return { w, h, svg: out.join('') };
}

// ---------------------------------------------------------------- figura geometryczna

function figure(spec) {
  const [w, h] = spec.box;
  const svg = spec.items.map((it) => {
    if (it.poly) return `<polygon class="g-shape g-shape--${it.style || 'main'}" points="${it.poly.map((p) => p.join(',')).join(' ')}"/>`;
    if (it.circle) return `<circle class="g-shape g-shape--${it.style || 'main'}" cx="${it.circle[0]}" cy="${it.circle[1]}" r="${it.circle[2]}"/>`;
    if (it.path) return `<path class="g-line g-line--${it.style || 'main'}" fill="none" d="${it.path}"/>`; // łuki kątów, elipsy podstaw brył
    if (it.dot) return `<circle class="g-point" cx="${it.dot[0]}" cy="${it.dot[1]}" r="3.5"/>`;
    if (it.line) return `<line class="g-line g-line--${it.style || 'main'}" x1="${it.line[0]}" y1="${it.line[1]}" x2="${it.line[2]}" y2="${it.line[3]}"/>`;
    return `<text class="g-label" x="${it.at[0]}" y="${it.at[1]}" text-anchor="middle">${esc(it.text)}</text>`;
  }).join('');
  return { w, h, svg };
}
