// Jeden zestaw ikon SVG dla całej strony (siatka 24×24, linia tej samej grubości, kolor jak tekst obok).
// Użycie: icon('book'). Nowa ikona: dopisz jej kształt poniżej.

const SHAPES = {
  // menu
  home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/>',
  book: '<path d="M12 6.5C10 5 7 4.5 3.5 4.5v13.5c3.5 0 6.5.5 8.5 2 2-1.5 5-2 8.5-2V4.5C17 4.5 14 5 12 6.5zM12 6.5V20"/>',
  test: '<path d="M9 4.5H6.5a1 1 0 0 0-1 1V20a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V5.5a1 1 0 0 0-1-1H15"/><rect x="9" y="3" width="6" height="3.5" rx="1"/><path d="M8.8 13.8l2.3 2.3 4.2-4.6"/>',
  repeat: '<path d="M4 11a8 8 0 0 1 14-4.5L20 8.5M20 4v4.5h-4.5M20 13a8 8 0 0 1-14 4.5L4 15.5M4 20v-4.5h4.5"/>',
  sigma: '<path d="M17.5 7.5V4.5h-11l6.5 7.5-6.5 7.5h11v-3"/>',
  // ogólne
  file: '<path d="M13.5 3H7a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V7.5zM13.5 3v4.5H18M9 12.5h6M9 16h6"/>',
  right: '<path d="M9.5 6l6 6-6 6"/>',
  down: '<path d="M6 9.5l6 6 6-6"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  calendar: '<rect x="4" y="5.5" width="16" height="15" rx="2"/><path d="M4 10h16M8.5 3v4M15.5 3v4"/>',
  flame: '<path d="M12 3c.5 3.5 5.5 5.5 5.5 11a5.5 5.5 0 0 1-11 0c0-2.2 1-3.7 2.2-5 .3 1.5 1 2.3 1.8 2.7C10.2 8.5 10.7 5.5 12 3z"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8"/>',
  play: '<path d="M7.5 5v14l11-7z"/>',
  pencil: '<path d="M4.5 19.5l1-4.5L16 4.5l3.5 3.5L9 18.5zM13.5 7l3.5 3.5"/>',
  chart: '<path d="M4 4v16h16M7.5 15l4-4.5 3 2.5 5-6.5"/>',
  bulb: '<path d="M9 16.5c0-2-2.5-3.3-2.5-6.5a5.5 5.5 0 0 1 11 0c0 3.2-2.5 4.5-2.5 6.5zM9.5 20h5"/>',
  search: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>',
  warning: '<path d="M12 4L2.8 19.5h18.4zM12 10v4.5M12 16.8v.2"/>',
  assistant: '<rect x="4.5" y="8" width="15" height="11" rx="3"/><path d="M12 8V4.5M9.3 12.5v1.5M14.7 12.5v1.5"/><circle cx="12" cy="3.8" r=".8"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  // motyw
  auto: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17a8.5 8.5 0 0 0 0-17z" fill="currentColor"/>',
  light: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  dark: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
  // działy
  power: '<path d="M4 9.5l8 10M12 9.5l-8 10M15 6a2.3 2.3 0 0 1 4.5.3c0 1.7-1.8 2.5-4.5 5.2h5"/>',
  percent: '<path d="M18.5 5.5l-13 13"/><circle cx="7.5" cy="7.5" r="2.8"/><circle cx="16.5" cy="16.5" r="2.8"/>',
  brackets: '<path d="M7 4.5c-3 4.5-3 10.5 0 15M17 4.5c3 4.5 3 10.5 0 15M9.5 9l5 6M14.5 9l-5 6"/>',
  scale: '<path d="M12 4v16M8 20h8M5 7h14M5 7l-2.5 6.5h5zM19 7l-2.5 6.5h5z"/>',
  line: '<path d="M4 4v16h16M6.5 17L18.5 6"/>',
  parabola: '<path d="M3.5 17.5h17M6 4.5c2 14.5 10 14.5 12 0"/>',
  sequence: '<circle cx="4.5" cy="17.5" r="1.5"/><circle cx="9.5" cy="14" r="1.5"/><circle cx="14.5" cy="10" r="1.5"/><circle cx="19.5" cy="5.5" r="1.5"/>',
  angle: '<path d="M4 19h16L4 5zM4 15h4v4M14.5 19a5 5 0 0 1 1.7-3.3"/>',
  shapes: '<circle cx="8.5" cy="9" r="5.5"/><path d="M14.5 10.5l6.5 9.5H9.5z"/>',
  axes: '<path d="M6 3v18M3 18h18M6 11h7.5v7"/><circle cx="13.5" cy="11" r="1.5"/>',
  cube: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><path d="M8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01" stroke-width="2.6"/>',
  bars: '<path d="M4 20h16M6.5 20v-6h3v6M10.5 20V5h3v15M14.5 20v-9.5h3V20"/>',
  root: '<path d="M3 13h2.5l3 6.5L12.5 5H21M14 10.5l5 7M19 10.5l-5 7"/>',
};

/** HTML ikony. Ikona jest ozdobą (aria-hidden) – obok zawsze musi być tekst albo aria-label na przycisku. */
export const icon = (name, cls = '') =>
  `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${SHAPES[name] || ''}</svg>`;

/** Lista nazw – dla testu, który sprawdza, czy każda użyta ikona istnieje. */
export const ICON_NAMES = Object.keys(SHAPES);
