// Proste wykresy bez dodatkowych bibliotek (HTML + SVG).
// Kolory pochodzą ze zmiennych CSS (--series-1 itd.), więc tryb jasny/ciemny działa sam.
import { esc, formatDate } from './dom.js';

/**
 * Poziome słupki: wynik w każdym dziale albo na każdym poziomie trudności (0–100%).
 * Jedna seria danych → bez legendy. Wartości są wypisane obok słupków,
 * przerywana linia oznacza próg zdawalności. Dla dostępności jest też wersja tabelaryczna.
 */
export function topicBars(byTopic, passPercent = 30, groupName = 'Dział') {
  if (!byTopic.length) return '<p class="muted">Brak danych.</p>';
  const rows = byTopic.map((t) => `
    <div class="bar" title="${esc(t.name)}: ${t.score}/${t.max} pkt (${t.percent}%)">
      <div class="bar__label">${esc(t.short)}</div>
      <div class="bar__track" role="img" aria-label="${esc(t.name)}: ${t.percent} procent">
        <div class="bar__fill bar__fill--${t.level.key}" style="width:${Math.max(t.percent, 1)}%"></div>
        <div class="bar__threshold" style="left:${passPercent}%" aria-hidden="true"></div>
      </div>
      <div class="bar__value">${t.percent}%</div>
    </div>`).join('');

  const table = `<details class="table-view">
    <summary>Pokaż jako tabelę</summary>
    <table class="table">
      <thead><tr><th>${groupName}</th><th>Punkty</th><th>Wynik</th><th>Ocena</th></tr></thead>
      <tbody>${byTopic.map((t) => `<tr><td>${esc(t.name)}</td><td>${t.score}/${t.max}</td><td>${t.percent}%</td><td>${esc(t.level.label)}</td></tr>`).join('')}</tbody>
    </table>
  </details>`;

  return `<div class="bars">${rows}</div>
    <p class="chart-note"><span class="legend-dash" aria-hidden="true"></span> próg zdawalności matury: ${passPercent}%</p>
    ${table}`;
}

/**
 * Wykres liniowy wyników w czasie (procent z każdego testu, od najstarszego).
 * Punkty mają podpowiedzi po najechaniu (<title>), najnowszy punkt ma etykietę.
 */
export function progressLine(progress, { passPercent = 30, currentId = null } = {}) {
  if (progress.length < 2) {
    return '<p class="muted">Wykres postępu pojawi się po drugim podejściu do testu.</p>';
  }
  const W = 600, H = 220, padL = 36, padR = 16, padT = 16, padB = 28;
  const n = progress.length;
  const x = (i) => padL + (n === 1 ? 0 : (i * (W - padL - padR)) / (n - 1));
  const y = (p) => padT + ((100 - p) * (H - padT - padB)) / 100;

  const grid = [0, 25, 50, 75, 100].map((p) => `
    <line class="grid" x1="${padL}" x2="${W - padR}" y1="${y(p)}" y2="${y(p)}"/>
    <text class="axis" x="${padL - 6}" y="${y(p) + 4}" text-anchor="end">${p}%</text>`).join('');
  const threshold = `<line class="threshold" x1="${padL}" x2="${W - padR}" y1="${y(passPercent)}" y2="${y(passPercent)}"/>`;
  const path = progress.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.percent).toFixed(1)}`).join(' ');
  const dots = progress.map((p, i) => `
    <g class="dot ${p.id === currentId ? 'dot--current' : ''}">
      <circle class="dot__hit" cx="${x(i)}" cy="${y(p.percent)}" r="14"/>
      <circle class="dot__mark" cx="${x(i)}" cy="${y(p.percent)}" r="5"/>
      <title>${esc(formatDate(p.date))}: ${p.percent}%</title>
    </g>`).join('');
  const last = progress[n - 1];
  const label = `<text class="value-label" x="${x(n - 1) - 8}" y="${y(last.percent) - 10}" text-anchor="end">${last.percent}%</text>`;
  const xLabels = progress.map((p, i) => (n <= 8 || i === 0 || i === n - 1)
    ? `<text class="axis" x="${x(i)}" y="${H - 8}" text-anchor="middle">${i + 1}.</text>` : '').join('');

  const table = `<details class="table-view">
    <summary>Pokaż jako tabelę</summary>
    <table class="table"><thead><tr><th>Podejście</th><th>Data</th><th>Wynik</th></tr></thead>
    <tbody>${progress.map((p, i) => `<tr><td>${i + 1}.</td><td>${esc(formatDate(p.date))}</td><td>${p.percent}%</td></tr>`).join('')}</tbody></table>
  </details>`;

  return `<svg class="line-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Wyniki kolejnych podejść w procentach">
      ${grid}${threshold}<path class="line" d="${path}"/>${dots}${label}${xLabels}
    </svg>
    <p class="chart-note">Oś pozioma: kolejne podejścia. <span class="legend-dash" aria-hidden="true"></span> próg ${passPercent}%</p>
    ${table}`;
}
