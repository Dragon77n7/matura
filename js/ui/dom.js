// Drobne funkcje pomocnicze do budowania strony.

/** Zabezpiecz tekst przed wstawieniem do HTML (chroni przed zepsutym kodem strony). */
export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Narysuj jeden wzór LaTeX przez KaTeX (gdy KaTeX się nie wczyta – zwykły tekst). */
function tex(source, display) {
  if (window.katex) {
    return window.katex.renderToString(source, { displayMode: display, throwOnError: false, strict: 'ignore' });
  }
  return `<code>${esc(source)}</code>`;
}

/**
 * Tekst z plików danych → HTML.
 * $...$ to wzór w linii, $$...$$ to wzór w osobnym wierszu, nowe linie zamieniają się w <br>.
 * Reszta jest zabezpieczana, więc pliki z danymi nie mogą wstrzyknąć HTML.
 */
export function rich(text) {
  const parts = String(text ?? '').split(/(\$\$[\s\S]+?\$\$|\$[^$]+?\$)/g);
  // Wzory odkładamy na bok (znacznik \u0001nr\u0001), żeby **pogrubienie** mogło obejmować też wzór.
  const math = [];
  const keep = (html) => `\u0001${math.push(html) - 1}\u0001`;
  return parts
    .map((p, i) => {
      // niewidoczny łącznik: kropka lub przecinek po wzorze nie spadnie do następnej linii
      if (i % 2 === 0 && i > 0 && /^[.,;:?!)]/.test(p)) p = '\u2060' + p;
      if (p.startsWith('$$') && p.endsWith('$$') && p.length > 4) return keep(tex(p.slice(2, -2), true));
      if (p.startsWith('$') && p.endsWith('$') && p.length > 2) return keep(tex(p.slice(1, -1), false));
      return esc(p);
    })
    .join('')
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/\n/g, '<br>')
    .replace(/\u0001(\d+)\u0001/g, (_, i) => math[i]);
}

/**
 * Dłuższy tekst lekcji → HTML z akapitami i listami.
 * Akapity oddzielamy pustą linią (\n\n), a wiersze zaczynające się od „- ” tworzą listę punktowaną.
 */
export function blocks(text) {
  return String(text ?? '')
    .split(/\n\s*\n/)
    .map((para) => {
      const lines = para.split('\n');
      const out = [];
      let list = [];
      const flush = () => { if (list.length) { out.push(`<ul>${list.map((li) => `<li>${rich(li)}</li>`).join('')}</ul>`); list = []; } };
      for (const line of lines) {
        if (/^\s*- /.test(line)) list.push(line.replace(/^\s*- /, ''));
        else { flush(); if (line.trim()) out.push(`<p>${rich(line)}</p>`); }
      }
      flush();
      return out.join('');
    })
    .join('');
}

/** Skrót do querySelector. */
export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

/** Data po polsku, np. „22 grudnia 2026, 14:05”. */
export function formatDate(ms, withTime = true) {
  return new Date(ms).toLocaleString('pl-PL', {
    day: 'numeric', month: 'long', year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
}

/** Polska odmiana przez liczby: plural(5, 'zadanie', 'zadania', 'zadań') → "zadań". */
export function plural(n, one, few, many) {
  if (n === 1) return one;
  const d = n % 10, t = n % 100;
  if (d >= 2 && d <= 4 && (t < 12 || t > 14)) return few;
  return many;
}

/** „3 pkt” / „1 pkt” – zapis jak na maturze. */
export const pts = (n) => `${n} pkt`;

/** Krótki komunikat na dole ekranu. */
export function toast(message) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.textContent = message;
  document.body.appendChild(el);
  setTimeout(() => el.classList.add('toast--hide'), 2600);
  setTimeout(() => el.remove(), 3200);
}
