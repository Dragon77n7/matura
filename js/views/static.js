// Stałe ekrany informacyjne: linki do arkuszy CKE i informacja o prywatności.
import { deleteAllData, exportData } from '../core/storage.js';
import { toast } from '../ui/dom.js';

const CKE = 'https://cke.gov.pl/egzamin-maturalny/egzamin-maturalny-w-formule-2023';

export function ckeView(_p, root) {
  const years = [2026, 2025, 2024, 2023];
  root.innerHTML = `
    <nav class="crumbs"><a href="#/">Start</a> › Arkusze CKE</nav>
    <h1>Oficjalne arkusze CKE</h1>
    <section class="card">
      <p>Najlepszy trening przed maturą to rozwiązywanie <b>prawdziwych arkuszy</b> z poprzednich lat – w warunkach
        egzaminu: z zegarem, kartą wzorów i kalkulatorem prostym. Potem sprawdź się według oficjalnych <b>zasad oceniania</b>.</p>
      <p class="muted small">MaturaPro nie kopiuje arkuszy CKE. Poniższe linki prowadzą do oficjalnej strony Centralnej Komisji Egzaminacyjnej.</p>
    </section>

    <section class="card">
      <h2>Arkusze – Formuła 2023</h2>
      <ul class="links">
        ${years.map((y) => `<li><a href="${CKE}/arkusze/${y}-2/" target="_blank" rel="noopener">Arkusze i zasady oceniania – matura ${y} ↗</a></li>`).join('')}
        <li><a href="${CKE}/arkusze/" target="_blank" rel="noopener">Wszystkie arkusze (lista lat) ↗</a></li>
      </ul>
    </section>

    <section class="card">
      <h2>Informatory i harmonogram</h2>
      <ul class="links">
        <li><a href="${CKE}/informatory/" target="_blank" rel="noopener">Informatory o egzaminie (wymagania, przykładowe zadania) ↗</a></li>
        <li><a href="${CKE}/harmonogram-komunikaty-i-informacje/" target="_blank" rel="noopener">Harmonogram, komunikaty (np. o dozwolonych przyborach i karcie wzorów) ↗</a></li>
      </ul>
    </section>

    <section class="card">
      <h2>Jak ćwiczyć na arkuszu?</h2>
      <ol class="steps">
        <li>Wydrukuj arkusz albo otwórz go na drugim ekranie. Ustaw stoper na czas egzaminu.</li>
        <li>Rozwiązuj bez zaglądania do odpowiedzi. Przy zadaniach zamkniętych zaznaczaj tylko jedną odpowiedź.</li>
        <li>Po czasie sprawdź się z <b>zasadami oceniania</b> – licz punkty uczciwie, także za zadania otwarte.</li>
        <li>Zapisz, z których działów tracisz najwięcej punktów, i poćwicz je w MaturaPro.</li>
      </ol>
    </section>`;
}

export function privacyView(_p, root) {
  root.innerHTML = `
    <nav class="crumbs"><a href="#/">Start</a> › Prywatność</nav>
    <h1>Prywatność i Twoje dane</h1>
    <section class="card prose">
      <p><b>W skrócie: MaturaPro nie zbiera żadnych danych osobowych.</b></p>
      <ul>
        <li>Nie ma rejestracji ani logowania. Nie pytamy o imię, e-mail, szkołę ani wiek.</li>
        <li>Twoje odpowiedzi i wyniki są zapisywane <b>tylko w Twojej przeglądarce</b> (mechanizm <i>localStorage</i>) na tym urządzeniu. Nie są wysyłane na żaden serwer.</li>
        <li>Nie używamy plików cookies do śledzenia, reklam ani narzędzi analitycznych.</li>
        <li>Jeśli wyczyścisz dane przeglądarki albo użyjesz innego urządzenia, wyniki nie będą widoczne.</li>
        <li>Strona wczytuje wszystkie pliki (także czcionki do wzorów) z własnego serwera, bez zewnętrznych usług.</li>
      </ul>
      <p>Zgodnie z RODO masz pełną kontrolę nad tymi danymi – możesz je pobrać lub usunąć:</p>
      <div class="row">
        <button class="btn btn--ghost" data-action="export">Pobierz moje dane (plik JSON)</button>
        <button class="btn btn--danger" data-action="delete">Usuń wszystkie moje wyniki</button>
      </div>
      <h2>Prawa autorskie</h2>
      <p>Wszystkie zadania i wyjaśnienia w MaturaPro są autorskie, napisane w stylu zadań maturalnych. Nie są kopiami
        arkuszy Centralnej Komisji Egzaminacyjnej. Oficjalne arkusze udostępniamy wyłącznie jako linki do strony
        <a href="https://cke.gov.pl" target="_blank" rel="noopener">cke.gov.pl</a>.</p>
    </section>`;

  root.querySelector('[data-action="export"]').onclick = () => {
    const blob = new Blob([exportData()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'maturapro-moje-dane.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  root.querySelector('[data-action="delete"]').onclick = (e) => {
    const btn = e.currentTarget;
    if (btn.dataset.confirm !== '1') {
      btn.dataset.confirm = '1';
      btn.textContent = 'Kliknij jeszcze raz, aby potwierdzić';
      return;
    }
    deleteAllData();
    btn.textContent = 'Usunięto';
    btn.disabled = true;
    toast('Wszystkie wyniki zostały usunięte.');
  };
}
