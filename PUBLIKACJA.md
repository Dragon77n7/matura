# Jak opublikować MaturaPro w internecie (za darmo)

> ✅ **Strona jest już opublikowana:** https://dragon77n7.github.io/matura/
> Repozytorium: https://github.com/Dragon77n7/matura
> Kroki 1–4 poniżej są już zrobione – zostały opisane, żebyś wiedział, jak to działa (i mógł to powtórzyć przy innym projekcie).
> **Na co dzień potrzebujesz tylko kroku 5:** po zmianach dwuklik na `publikuj.bat`.

Po publikacji strona będzie działać na **każdym komputerze, telefonie i tablecie** pod stałym adresem, np.
`https://dragon77n7.github.io/matura/`. Nikt nie musi niczego instalować – wystarczy przeglądarka.

MaturaPro to same pliki (HTML, CSS, JavaScript, JSON). Nie potrzebuje serwera ani bazy danych,
więc może stać na darmowym hostingu dla stron statycznych.

**Polecam GitHub Pages** – tak jak przy Szachach i Stick-Clash, używasz GitHuba i polecenia `git push`.
Jest całkowicie darmowe dla publicznych projektów i nie wymaga karty płatniczej.

---

## Krok 1. Git i konto GitHub (masz już oba – pomiń, jeśli to ten sam komputer)

1. Zainstaluj Git: https://git-scm.com/download/win → pobierz → instaluj, klikając **Next** (ustawienia domyślne są dobre).
2. Załóż konto na https://github.com (**Sign up**). Konto można mieć od 13 lat.
3. Raz na komputerze ustaw swoje dane do opisów zmian (w PowerShell):
   ```
   git config --global user.name "Twoja nazwa"
   git config --global user.email "adres-z-konta-github@example.com"
   ```

## Krok 2. Nowe repozytorium na GitHubie

1. Zaloguj się na github.com i kliknij **+** (prawy górny róg) → **New repository**.
2. **Repository name:** `matura`
3. Zaznacz **Public** (GitHub Pages za darmo działa dla publicznych repozytoriów).
4. **Nie** zaznaczaj „Add a README file” ani innych opcji – projekt ma już swoje pliki.
5. Kliknij **Create repository**.

## Krok 3. Wysłanie projektu (pierwszy raz)

Otwórz **PowerShell** (Start → wpisz „PowerShell”) albo terminal w VS Code (**Terminal → New Terminal**) i wpisz po kolei:

```
cd C:\Gra\matura
npm test
git init
git add .
git commit -m "MaturaPro – pierwsza wersja"
git branch -M main
git remote add origin https://github.com/Dragon77n7/matura.git
git push -u origin main
```

- `npm test` sprawdza, czy wszystko jest w porządku – musi pokazać ✅.
- Jeśli Twoja nazwa na GitHubie jest inna niż `Dragon77n7`, zmień ją w adresie.
- Przy pierwszym `git push` może otworzyć się okno logowania do GitHuba – zaloguj się w przeglądarce.

## Krok 4. Włączenie GitHub Pages

1. Na stronie repozytorium kliknij **Settings** (Ustawienia).
2. W menu po lewej wybierz **Pages**.
3. **Source:** `Deploy from a branch`.
4. **Branch:** `main`, folder `/ (root)` → **Save**.
5. Poczekaj 1–2 minuty i odśwież stronę ustawień. Pojawi się adres, np.
   **https://dragon77n7.github.io/matura/** – to jest Twoja strona. Wyślij ten link komu chcesz.

## Krok 5. Aktualizowanie strony po zmianach

**Najprościej:** dwuklik na **`publikuj.bat`**. Program:
1. sprawdzi zadania (`npm test`) – przy błędzie zatrzyma się, żeby nie opublikować zepsutej wersji,
2. zapyta o krótki opis zmian,
3. wyśle wszystko na GitHuba. Po 1–2 minutach strona w internecie jest zaktualizowana.

To samo ręcznie w PowerShell:
```
cd C:\Gra\matura
npm test
git add -A
git commit -m "Nowe zadania z ciągów"
git push
```

Jeśli ktoś ma stronę otwartą, nowa wersja pokaże mu się po odświeżeniu (F5).

## Na telefonie – jak aplikacja

Otwórz adres strony na telefonie:
- **Android (Chrome):** menu ⋮ → **Dodaj do ekranu głównego** / **Zainstaluj aplikację**,
- **iPhone (Safari):** przycisk **Udostępnij** → **Do ekranu początkowego**.

Po pierwszym otwarciu strona działa też bez internetu.

---

## Inne opcje (zamiast GitHub Pages)

### Netlify – przeciągnij i upuść (jak przy grze Kulodrom)
1. Wejdź na https://app.netlify.com/drop i zaloguj się (np. kontem GitHub).
2. Przeciągnij **cały folder** `C:\Gra\matura` na stronę.
3. Po chwili dostaniesz adres typu `https://jakas-nazwa.netlify.app` (nazwę zmienisz w **Site configuration → Change site name**).
4. Aktualizacja: **Deploys** → przeciągnij folder jeszcze raz.

Darmowy plan Netlify nie pobiera pieniędzy, dopóki sam nie wybierzesz płatnego planu i nie podasz karty.
Przy bardzo dużym ruchu strona może zostać wstrzymana do następnego miesiąca – przy szkolnym projekcie to praktycznie nie grozi.
Można też połączyć Netlify z repozytorium GitHub (**Add new site → Import an existing project**) – wtedy każdy `git push` sam aktualizuje stronę.

### Vercel
1. https://vercel.com → zaloguj się kontem GitHub → **Add New → Project**.
2. Wybierz repozytorium `matura` → **Framework Preset: Other** → **Deploy**.
3. Każdy `git push` automatycznie aktualizuje stronę. Adres: `https://matura-….vercel.app`.

---

## Własna domena (opcjonalnie)

Zamiast `dragon77n7.github.io/matura` możesz mieć np. `maturapro.pl`.

**Koszt (orientacyjnie):** domena `.pl` to często kilka–kilkadziesiąt zł za pierwszy rok w promocji,
potem zwykle **ok. 50–100 zł rocznie** (sprawdź cenę **odnowienia**, nie tylko pierwszego roku).
Popularni rejestratorzy: OVH, home.pl, nazwa.pl, cyber_Folks. Hosting nadal jest darmowy (GitHub Pages).

**Podłączenie do GitHub Pages:**
1. Kup domenę u rejestratora.
2. W panelu DNS domeny dodaj rekordy:
   - 4 rekordy **A** dla samej domeny (`@`): `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - rekord **CNAME** dla `www` → `dragon77n7.github.io`
3. Na GitHubie: **Settings → Pages → Custom domain** → wpisz `maturapro.pl` → **Save**.
4. Po kilku godzinach (zmiany DNS potrzebują czasu) zaznacz **Enforce HTTPS**.

---

## Na co uważać

### Prywatność (RODO)
Z MaturaPro korzystają głównie uczniowie, często niepełnoletni. Dlatego w wersji 1:
- **nie zbieramy żadnych danych osobowych** – nie ma logowania, formularzy ani pytań o imię, e-mail czy szkołę,
- wyniki zapisują się **tylko w przeglądarce ucznia** (localStorage) i nie są nigdzie wysyłane,
- **nie dodawaj** Google Analytics, reklam, liczników odwiedzin ani przycisków portali społecznościowych –
  one zbierają dane i wymagałyby zgody (baneru cookies) oraz polityki prywatności,
- strona ma już zakładkę **Prywatność i dane** (link w stopce), gdzie uczeń może pobrać lub usunąć swoje wyniki.

Jeśli kiedyś dodamy konta i panel nauczyciela, trzeba będzie napisać pełną politykę prywatności,
a dla uczniów poniżej 16 lat – zadbać o zgodę rodzica.

### Prawa autorskie
- Zadania w aplikacji muszą być **autorskie**. Nie przepisuj zadań z arkuszy CKE, podręczników ani innych stron.
- Do oficjalnych arkuszy CKE dajemy **tylko linki** do cke.gov.pl (zakładka „Arkusze CKE”).
- Biblioteka KaTeX (folder `vendor/katex`) jest na licencji MIT – jej plik `LICENSE` musi zostać w projekcie.

### Repozytorium publiczne
Kod na GitHubie jest widoczny dla wszystkich. **Nigdy nie wrzucaj** haseł, kluczy API ani prywatnych plików.
Plik `.gitignore` pomija już zrzuty ekranu z testów (`tests/zrzuty/`).
