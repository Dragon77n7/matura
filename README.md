# MaturaPro

Platforma do nauki do matury (Formuła 2023). Statyczna strona: HTML + CSS + JavaScript, bez frameworka i bez instalowania pakietów.
Postęp ucznia zapisuje się w przeglądarce (localStorage), więc nie trzeba serwera ani logowania.

## Uruchomienie na swoim komputerze

Potrzebny jest **Node.js** (masz go już zainstalowanego).

- **Najprościej:** kliknij dwa razy `start.bat`. Otworzy się przeglądarka z adresem http://localhost:8890.
- **Albo w PowerShell / terminalu VS Code:**
  ```
  cd C:\Gra\matura
  npm start
  ```
  Potem otwórz http://localhost:8890. Serwer zatrzymasz klawiszami **Ctrl + C**.

> Dlaczego nie wystarczy otworzyć `index.html` podwójnym kliknięciem? Przeglądarka blokuje wczytywanie plików JSON
> z dysku (`file://`). Mały serwer `server.mjs` rozwiązuje ten problem.

## Testy

```
npm test          # sprawdza dane, rozwiązuje wszystkie zadania drugi raz niezależnie, sprawdza analizę i powtórki
npm run test:ui   # (ui.mjs, ui-menu.mjs, ui-matura.mjs, ui-dzialy.mjs) otwiera ukrytą przeglądarkę Chrome/Edge, przeklikuje całą aplikację, robi zrzuty do tests/zrzuty/
```

Szybciej: uruchom testy przeglądarki równocześnie, każdy w osobnym oknie terminala:
`node tests/ui.mjs`, `node tests/ui-menu.mjs`, `node tests/ui-matura.mjs`, `node tests/ui-dzialy.mjs --czesc=1/2`, `node tests/ui-dzialy.mjs --czesc=2/2`.

**Po każdym dodaniu zadań uruchom `npm test`** – wyłapie literówki w danych (np. zły numer odpowiedzi, brakujący `$`).

## Struktura plików

```
index.html              szkielet strony (nagłówek, menu, stopka)
manifest.webmanifest    dane aplikacji PWA (nazwa, ikony)
sw.js                   service worker – działanie offline
server.mjs, start.bat   lokalny serwer do testowania
publikuj.bat            wysyła zmiany na GitHuba (aktualizuje stronę w internecie)
PUBLIKACJA.md           instrukcja publikacji krok po kroku
css/style.css           wygląd (tryb jasny/ciemny, telefon/komputer)
js/app.js               start aplikacji, lista ekranów
js/config.js            USTAWIENIA: data matury, grupy działów, kiedy dział jest „opanowany”
js/router.js            przełączanie ekranów (#/adres), powrót w to samo miejsce po „Wstecz”
js/core/                logika BEZ wyglądu (łatwa do testowania):
   answer-parser.js       odczyt odpowiedzi typu „2√3”, „3/4”, „12π”
   checker.js             sprawdzanie zadań i punktacja
   analysis.js            analiza wyniku: działy, trudność, zadania zamknięte/otwarte, zalecenia
   plan.js                plan nauki (sekcje lekcji + numery zadań), powtarzające się rodzaje błędów
   progress.js            postęp w działach, „Twój następny krok”, odliczanie do matury
   review.js              powtórki rozłożone w czasie (1, 3, 7, 14, 30 dni)
   storage.js             zapis w przeglądarce (później: konto w chmurze)
   data.js                wczytywanie plików JSON
js/ui/                  elementy wyglądu: zadanie, wykresy, pomocnicze funkcje
   nav.js                 menu (dół ekranu na telefonie, górny pasek na komputerze), okruszki, tytuły
   icons.js               jeden zestaw ikon SVG
js/views/               ekrany: start, nauka (zakładki Działy | Testy | Historia), test, ćwiczenia, wyniki, CKE, prywatność
data/subjects.json      opis przedmiotu (folder z treścią)
data/<przedmiot>/       topics.json (działy), tasks.json (zadania), tests.json (testy)
data/<przedmiot>/zadania/ duże banki zadań – jeden plik na dział (pole tasksFile w topics.json)
data/<przedmiot>/lekcje/ lekcje powtórkowe – jeden plik na dział (<id działu>.json)
js/core/expr.js         odczyt zapisu matematycznego ucznia (wyrażenia, równania, przedziały)
js/core/step-check.js   asystent zadań otwartych: sprawdzanie kroków i propozycja punktów
js/ui/graph.js          rysunki SVG (wykresy, szkice) opisane w plikach danych
js/ui/widgets.js        interaktywne wykresy z suwakami
js/ui/solution.js       układ rozwiązania: idea, rysunek, kroki, błędy, inny sposób, sprawdzenie
js/core/mistakes.js     lista rodzajów błędów (znak, wzór, przypadek…)
vendor/katex/           biblioteka do wzorów matematycznych (lokalna kopia)
tests/                  testy automatyczne
```

## Jak dodać zadanie

Otwórz `data/matematyka-podstawowa/tasks.json` i dopisz obiekt na liście `tasks` (pamiętaj o przecinku między obiektami).
Wzory piszesz w LaTeX między znakami `$...$`. W JSON każdy ukośnik `\` trzeba podwoić: `\\dfrac`, `\\sqrt`.

Pola wspólne dla wszystkich zadań:

| pole | znaczenie |
|---|---|
| `id` | unikalny identyfikator, np. `mp-ci-04` |
| `topic` | id działu z `topics.json` |
| `type` | `single` (ABCD), `truefalse` (P/F), `matching` (dopasowanie), `short` (krótka odpowiedź), `open` (otwarte) |
| `difficulty` | 1 – łatwe, 2 – średnie, 3 – trudne |
| `points` | liczba punktów |
| `question` | treść |
| `hints` | lista wskazówek (pokazywane po kolei) |
| `solution` | krótkie rozwiązanie wzorcowe |
| `steps` | wyjaśnienie krok po kroku (lista) |
| `mistakes` | opisy typowych błędów (patrz niżej) |

Pola zależne od typu:

```jsonc
// single – zadanie zamknięte ABCD
"options": ["$3$", "$27$", "$\\log_3 52$", "$2$"],
"answer": 0,                                   // 0 = A, 1 = B, 2 = C, 3 = D
"mistakes": { "1": "Opis błędu, gdy ktoś wybierze B" }

// truefalse – prawda/fałsz
"scoring": "all",                              // punkt tylko za wszystkie poprawne
"statements": [ { "text": "…", "answer": true }, { "text": "…", "answer": false } ],
"mistakes": { "0": "Opis błędu przy pierwszym zdaniu" }

// matching – dopasowanie
"scoring": "perItem",                          // 1 pkt za każdą parę (points = liczba par)
"left":  ["$f(x)=-3x+2$", "$g(x)=4$"],
"right": ["Funkcja stała.", "Funkcja malejąca.", "…"],
"answer": [1, 0]                               // 1 → B, 2 → A

// short – krótka odpowiedź sprawdzana automatycznie
"answer": ["-2", "0", "2"],                    // kilka wartości = zbiór (kolejność dowolna)
"answerDisplay": "$x\\in\\{-2,0,2\\}$",
"inputHint": "np. -1; 3",
"mistakes": [ { "value": "2; -2", "text": "Zgubione rozwiązanie x = 0" } ]

// open – zadanie otwarte, uczeń ocenia się według kryteriów
"criteria": [ { "points": 1, "text": "…" }, { "points": 1, "text": "…" } ]
```

Uczeń może wpisać krótką odpowiedź jako: `3/4`, `0,75`, `2√3`, `2sqrt(3)`, `12π`, `x = 4`, a kilka wartości oddziela średnikiem: `-2; 5`.

Żeby zadanie trafiło do testu diagnozującego, dopisz jego `id` w `tests.json` (pole `taskIds`). W ćwiczeniach według działów pojawia się samo.
To inny zestaw zadań? Nadaj testowi nowe `id`, żeby wyniki starego i nowego nie były porównywane.

**Próbna matura** ma w `tests.json` pole `"type": "mock"` i własny plik (`"tasksFile": "zadania/matura-1.json"`). Jej zadania nie pojawiają się
w ćwiczeniach. `npm run test:zadania` pilnuje budowy arkusza: 180 minut, 20–25 zadań zamkniętych za 25 pkt i 7–14 otwartych za 25 pkt
(krótka odpowiedź liczy się jako otwarte), wszystkie działy, bez zadań z `"extra": true`. Niezależne rozwiązania: `tests/odpowiedzi/matura-1.mjs`.

## Rozbudowane zadania (nowy format)

Dział z polem `"tasksFile"` w `topics.json` ma własny plik w `zadania/` (wzór: `zadania/funkcja-kwadratowa.json`).
Oprócz pól z tabeli wyżej każde zadanie ma tam:

| pole | znaczenie |
|---|---|
| `idea` | „Co tu się dzieje?” – 1–2 zdania o pomyśle |
| `steps` | lista `{ "text": "co robimy", "why": "dlaczego" }` |
| `trap`, `verify` | typowy błąd w tym zadaniu; jak sprawdzić wynik |
| `alt` | inny sposób: `{ "title", "steps" }` (opcjonalnie) |
| `graph`, `solutionGraph` | rysunek przy treści / w rozwiązaniu – opis pól na początku `js/ui/graph.js` |
| `lesson` | `id` sekcji lekcji, do której prowadzi link |
| `mistakeKinds` / `kind` | rodzaj błędu z `js/core/mistakes.js` |
| `final`, `noPoints` | zadania otwarte: wyniki końcowe (dla testu) i lista „za to nie ma punktu” |

Do każdego zadania dopisz **niezależne rozwiązanie** w `tests/odpowiedzi/<dział>.mjs`. Komenda `npm run test:zadania`
porówna je z danymi, sprawdzi, czy zadania zamknięte mają dokładnie jedną poprawną odpowiedź,
i przeliczy rachunki w wyjaśnieniach.

## Asystent sprawdzania zadań otwartych

Plik `js/core/expr.js` czyta zapis ucznia (np. `x^2-4x+5 = (x-2)^2+1`, `x ∈ [2, 3]`), a `js/core/step-check.js`
sprawdza linijka po linijce: rachunki, przekształcenia (porównuje obie strony dla wielu wartości $x$),
nierówności prawdziwe dla każdego $x$, pierwiastki równań i zbiory rozwiązań nierówności.
W ćwiczeniach ✓ / ✗ pojawiają się na bieżąco, w teście – dopiero po zakończeniu (żeby nie podpowiadać).
Na koniec asystent zaznacza kryteria, które znalazł, i proponuje punkty – uczeń je zatwierdza.

Żeby asystent proponował punkty, dopisz do zadania otwartego:

```jsonc
"check": { "target": "x^2-5x+6<=0", "env": { "a": 1, "b": -5, "c": 6 } },  // co rozwiązujemy + znane stałe
"criteria": [
  { "points": 1, "text": "…", "auto": [[{ "roots": [2, 3] }]] },
  { "points": 1, "text": "…", "auto": [[{ "solution": "x^2-5x+6<=0" }]] }
]
```

`auto` to lista wariantów (wystarczy jeden), a wariant to lista warunków (wszystkie muszą zajść):

| warunek | znaczenie |
|---|---|
| `{ "claim": "Δ<0" }` | uczeń poprawnie zapisał tę zależność (także w łańcuchu, np. `Δ = 16-20 = -4 < 0`) |
| `{ "form": "(x-2)^2+1" }` | uczeń zapisał wyrażenie równe temu, w tej samej postaci (kwadrat nawiasu) |
| `{ "roots": [2, 3] }` | uczeń podał te rozwiązania równania |
| `{ "solution": "x^2-5x+6<=0" }` | uczeń podał poprawny zbiór rozwiązań tej nierówności |
| `{ "text": ["ramiona w gór"] }` | w rozwiązaniu jest któryś z tych fragmentów tekstu |

Wzory w warunkach piszesz tak samo jak uczeń (bez `$`). `npm test` sprawdza, czy da się je odczytać,
i ocenia kilkanaście przykładowych rozwiązań – dopisz swoje do listy `SOLUTIONS` w `tests/sprawdz.mjs`.

## Jak edytować lub dodać lekcję

Lekcja działu to plik `data/matematyka-podstawowa/lekcje/<id działu>.json`:

```jsonc
{
  "topic": "ciagi",                 // id działu z topics.json
  "title": "Ciągi",
  "minutes": 30,                    // orientacyjny czas czytania
  "intro": "Krótki wstęp…",
  "sections": [ … ]                 // sekcje w kolejności wyświetlania
}
```

Rodzaje sekcji (pole `type`):

| type | pola | wygląd |
|---|---|---|
| `text` | `title`, `body` | zwykła teoria |
| `definition` | `title`, `term`, `body` | ramka z definicją |
| `formulas` | `title`, `items: [{ name, formula, note }]` | karty wzorów (trafiają też na stronę „Wzory”) |
| `table` | `title`, `head`, `rows`, `note` | tabela |
| `example` | `title`, `problem`, `steps`, `answer` | przykład z rozwiązaniem do odkrycia |
| `widget` | `title`, `body`, `widget` | wykres z suwakami (nazwy w `js/ui/widgets.js`) |
| `quiz` | `title`, `items: [{ question, options, answer, why }]` | mini-sprawdzian; `why` ma wyjaśnienie dla każdej odpowiedzi |
| `exam` | `title`, `body` | „Na maturze to wygląda tak” |
| `traps` | `title`, `items` | typowe pułapki |
| `summary` | `title`, `items` | podsumowanie |

Sekcje mogą mieć `id` (adres `#/lekcja/<przedmiot>/<dział>/<id>`), a `text` i `example` – rysunek `graph`.
W polu `body` pusta linia (`\n\n`) zaczyna nowy akapit, wiersz zaczynający się od `- ` to punkt listy, a `**tekst**` to pogrubienie.
Pole `formula` piszesz w LaTeX **bez** znaków dolara; w pozostałych polach wzory są między dwoma znakami dolara, np. `$x^{2}$`.
Po zmianach uruchom `npm test` – sprawdzi każdy wzór, czy KaTeX potrafi go wyświetlić.

## Co roku: nowa data matury

Otwórz `js/config.js` i zmień `MATURA_DATE` (i w razie potrzeby `MATURA_TIME`) według harmonogramu z cke.gov.pl. Po dniu matury odliczanie samo znika,
dopóki nie wpiszesz nowej daty. W tym samym pliku są grupy działów, ich ikony i kolory.

## Jak strona wybiera status i radę

- **Pasek działu** to wynik z ostatnich odpowiedzi, liczony z co najmniej 8 zadań (np. 2 dobre odpowiedzi z testu to 25%, a nie 100%).
- **Status:** „do powtórki” (czekają zadania z błędem), „opanowane” (od 80%), „w trakcie”, „nowe”.
- **Twój następny krok:** brak testu → test diagnozujący; zaległe powtórki → powtórki; ostatni test od 80% albo wszystkie działy mocne → próbna matura; w innych przypadkach → najsłabszy dział.

Zasady są w `js/core/progress.js`, a liczby 80% i 8 zadań w `js/config.js`.

## Publikacja w internecie

Instrukcja krok po kroku: **[PUBLIKACJA.md](PUBLIKACJA.md)**. Aktualizacja opublikowanej strony: dwuklik na `publikuj.bat`.

## Prawa autorskie i prywatność

- Zadania są autorskie, w stylu maturalnym. Nie kopiujemy arkuszy CKE – podajemy tylko linki do cke.gov.pl.
- Aplikacja nie zbiera danych osobowych. Wyniki zostają w przeglądarce ucznia.
- KaTeX (folder `vendor/katex`) jest na licencji MIT – plik `vendor/katex/LICENSE`.
