// Rodzaje błędów. Każdy opis typowego błędu w zadaniu ma przypisany rodzaj (pole mistakeKinds albo kind),
// dzięki czemu analiza może pokazać, jaki błąd się powtarza (np. „pomylony znak” w trzech różnych działach).
export const MISTAKE_KINDS = {
  znak: 'pomylony znak',
  wzor: 'źle zapamiętany wzór',
  rachunek: 'błąd rachunkowy',
  przypadek: 'pominięty przypadek',
  pytanie: 'odpowiedź na inne pytanie',
  odczyt: 'zły odczyt z wykresu lub ze wzoru',
  dziedzina: 'pominięte założenia lub dziedzina',
  przedzial: 'zły przedział lub nawias',
};

/** Co robić, gdy błąd danego rodzaju się powtarza. */
export const MISTAKE_ADVICE = {
  znak: 'Przy odejmowaniu nawiasu i przy liczbach ujemnych zapisuj nawiasy, a znaki sprawdzaj w osobnym przejściu przez rachunki.',
  wzor: 'Zanim podstawisz liczby, wypisz wzór z tablic CKE i podpisz, co oznacza każda litera.',
  rachunek: 'Zapisuj kroki pośrednie i sprawdzaj wynik, podstawiając go do treści zadania.',
  przypadek: 'Po rozwiązaniu zapytaj: czy to wszystkie możliwości? Czy jest drugi pierwiastek, kolejny krok, inny układ?',
  pytanie: 'Podkreśl w treści, o co pytają, i przeczytaj to jeszcze raz przed zaznaczeniem odpowiedzi.',
  odczyt: 'Zaznacz na rysunku punkt, z którego czytasz, i powiedz sobie, czy to wartość z osi poziomej, czy pionowej.',
  dziedzina: 'Zacznij od założeń (mianownik, pierwiastek, długości dodatnie) i sprawdź z nimi wynik.',
  przedzial: 'Zaznacz rozwiązanie na osi i sprawdź jedną liczbę z przedziału oraz jego końce.',
};
