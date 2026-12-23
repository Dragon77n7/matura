// USTAWIENIA STRONY – jedyny plik, który trzeba poprawić raz w roku.

/** Data i godzina matury z matematyki (poziom podstawowy). Zmieniaj co roku według harmonogramu z cke.gov.pl.
 *  Zapis: 'RRRR-MM-DD' oraz 'GG:MM'. Źródło obecnej daty: komunikat CKE o harmonogramie egzaminów w 2027 roku. */
export const MATURA_DATE = '2027-05-05';
export const MATURA_TIME = '09:00';

/** Folder z treścią (id z data/subjects.json) i test, od którego zaczyna nowa osoba (id z tests.json). */
export const SUBJECT = 'matematyka-podstawowa';
export const DIAGNOSTIC_TEST = 'diagnoza-2';

/** Kiedy dział jest „opanowany”: co najmniej tyle procent, liczone z co najmniej tylu zadań. */
export const MASTERY_PERCENT = 80;
export const MASTERY_TASKS = 8;

/** Grupy działów na stronie „Nauka”. icon – nazwa z js/ui/icons.js, color – numer koloru z css/style.css (--g1 … --g5).
 *  Każdy dział z topics.json musi być dokładnie w jednej grupie (pilnuje tego npm test). */
export const GROUPS = [
  { id: 'algebra', name: 'Liczby i algebra', icon: 'root', color: 1, topics: ['potegi-pierwiastki-logarytmy', 'procenty', 'wyrazenia-algebraiczne', 'rownania-nierownosci'] },
  { id: 'funkcje', name: 'Funkcje', icon: 'parabola', color: 2, topics: ['funkcja-liniowa', 'funkcja-kwadratowa'] },
  { id: 'ciagi', name: 'Ciągi', icon: 'sequence', color: 3, topics: ['ciagi'] },
  { id: 'geometria', name: 'Geometria', icon: 'shapes', color: 4, topics: ['trygonometria', 'planimetria', 'geometria-analityczna', 'stereometria'] },
  { id: 'statystyka', name: 'Prawdopodobieństwo i statystyka', icon: 'dice', color: 5, topics: ['kombinatoryka-prawdopodobienstwo', 'statystyka'] },
];

/** Ikona każdego działu (nazwa z js/ui/icons.js). */
export const TOPIC_ICON = {
  'potegi-pierwiastki-logarytmy': 'power',
  procenty: 'percent',
  'wyrazenia-algebraiczne': 'brackets',
  'rownania-nierownosci': 'scale',
  'funkcja-liniowa': 'line',
  'funkcja-kwadratowa': 'parabola',
  ciagi: 'sequence',
  trygonometria: 'angle',
  planimetria: 'shapes',
  'geometria-analityczna': 'axes',
  stereometria: 'cube',
  'kombinatoryka-prawdopodobienstwo': 'dice',
  statystyka: 'bars',
};
