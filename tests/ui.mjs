// Test w przeglądarce: uruchamia serwer i ukryty Chrome, przeklikuje całą aplikację
// i zapisuje zrzuty ekranu do tests/zrzuty/.  Uruchom:  npm run test:ui
// Próbne matury sprawdza osobny plik: tests/ui-matura.mjs.
// Wymaga zainstalowanego Google Chrome lub Microsoft Edge.
// Sprawdzenie strony opublikowanej w internecie (PowerShell):
//   $env:ADRES="https://dragon77n7.github.io/matura/"; npm run test:ui
import { startBrowser, wait } from './przegladarka.mjs';
import { checkTask } from '../js/core/checker.js';

const { base: BASE, errors, openTab, stop } = await startBrowser({ port: 8891, debug: 9345 });
const { send, ev, shot, waitFor, go, phone, desktop } = await openTab();
let passed = 0, failed = 0;
const ok = (cond, msg) => { if (cond) passed++; else { failed++; console.log('  ✗ ' + msg); } };

try {
  await send('Page.navigate', { url: BASE });
  await wait(1500);
  await ev('localStorage.clear()');
  await send('Page.reload'); await waitFor("document.querySelector('h1')?.textContent.includes('matury')");

  // ---- strona startowa
  console.log('• Strona startowa');
  ok(await ev(`return document.querySelector('h1')?.textContent.includes('matury')`), 'nagłówek strony startowej');
  ok(await ev(`return !!window.katex`), 'KaTeX wczytany');
  await phone(); await shot('01-start-telefon'); await desktop(); await shot('02-start-komputer');

  // ---- test diagnozujący: dobre odpowiedzi poza co trzecim zadaniem (źle), jedno pominięte
  console.log('• Test diagnozujący');
  await go('#/test/matematyka-podstawowa/diagnoza-2');
  await phone();
  await ev(`document.querySelector('[data-action="start"]').click()`);
  await wait(200);
  ok(await ev(`return !!document.querySelector('.katex')`), 'wzory wyrenderowane w zadaniu');
  await shot('03-zadanie-telefon');
  const n = await ev(`return document.querySelectorAll('.dotnav').length`);
  ok(n === 30, `30 zadań w teście (jest ${n})`);
  const tasks = await ev(`const get = async (f) => (await fetch('data/matematyka-podstawowa/' + f)).json();
    const own = await Promise.all((await get('topics.json')).topics.filter((t) => t.tasksFile).map((t) => get(t.tasksFile)));
    return [...(await get('tasks.json')).tasks, ...own.flatMap((f) => f.tasks)]`);
  const testDef = (await ev(`return (await (await fetch('data/matematyka-podstawowa/tests.json')).json()).tests[0]`));
  let points = 0, max = 0; // oczekiwany wynik liczymy tym samym programem, który sprawdza zadania
  for (let i = 0; i < testDef.taskIds.length; i++) {
    const t = tasks.find((x) => x.id === testDef.taskIds[i]);
    const wrong = i % 3 === 2;
    max += t.points;
    const good = { single: t.answer, truefalse: t.statements?.map((x) => x.answer), matching: t.answer, short: t.answer?.join?.('; ') }[t.type];
    if (i !== 6 && (t.type === 'open' || !wrong || t.type === 'matching')) points += t.type === 'open' ? t.points : checkTask(t, good).points;
    if (i === 6) { await ev(`document.querySelector('[data-action="next"]').click()`); continue; } // pomiń jedno
    if (t.type === 'single') await ev(`document.querySelector('[data-option="${wrong ? (t.answer + 1) % t.options.length : t.answer}"]').click()`);
    if (t.type === 'truefalse') for (let k = 0; k < t.statements.length; k++) {
      const v = wrong && k === 0 ? !t.statements[k].answer : t.statements[k].answer;
      await ev(`document.querySelector('[data-tf="${k}"][data-value="${v}"]').click()`);
    }
    if (t.type === 'matching') for (let k = 0; k < t.left.length; k++) await ev(`document.querySelector('[data-match="${k}"][data-value="${t.answer[k]}"]').click()`);
    if (t.type === 'short') await ev(`const el = document.querySelector('.short__input'); el.value = ${JSON.stringify(wrong ? '999' : t.answer.join('; '))}; el.dispatchEvent(new Event('input', { bubbles: true }));`);
    if (t.type === 'open') {
      await ev(`const el = document.querySelector('.open__text'); el.value = 'Δ = 1, x1 = 2, x2 = 3'; el.dispatchEvent(new Event('input', { bubbles: true }));`);
      ok(await waitFor(`document.querySelectorAll('.assist-live .assist__line--none').length === 1`), 'test: podgląd odczytanego zapisu (bez oceniania w trakcie testu)');
    }
    if (t.type === 'matching') await shot('04-dopasowanie-telefon');
    if (i < testDef.taskIds.length - 1) await ev(`document.querySelector('[data-action="next"]').click()`);
  }
  const answered = await ev(`return document.querySelectorAll('.dotnav.is-done').length`);
  ok(answered === 29, `29 zadań z odpowiedzią (jest ${answered})`);

  // odświeżenie w trakcie → szkic przywrócony
  await send('Page.reload');
  ok(await waitFor(`!!document.querySelector('[data-action="resume"]')`), 'po odświeżeniu można kontynuować test');
  await ev(`document.querySelector('[data-action="resume"]').click()`);
  ok(await ev(`return document.querySelectorAll('.dotnav.is-done').length`) === 29, 'odpowiedzi zachowane po odświeżeniu');

  await ev(`document.querySelector('[data-action="finish"]').click()`);
  ok(await ev(`return document.querySelector('.confirm').textContent.includes('1')`), 'ostrzeżenie o zadaniu bez odpowiedzi');
  await ev(`document.querySelector('[data-action="confirm"]').click()`);
  await wait(200);
  ok(await ev(`return document.querySelector('h1').textContent.includes('Oceń')`), 'ekran samooceny zadań otwartych');
  ok(await ev(`return document.querySelector('[data-criterion="0"]').checked && !document.querySelector('[data-criterion="1"]').checked`), 'asystent zaznaczył kryterium „pierwiastki”, a „zbiór rozwiązań” nie');
  ok(await ev(`return document.querySelector('.assist__proposal')?.textContent.includes('1/2')`), 'propozycja asystenta: 1/2 pkt');
  await ev(`document.querySelectorAll('[data-criterion]').forEach((c) => { c.checked = true; })`);
  await shot('05-samoocena-telefon');
  await ev(`document.querySelector('[data-action="results"]').click()`);
  await wait(700);

  // ---- wyniki
  console.log('• Wyniki i analiza');
  ok(await ev(`return location.hash.startsWith('#/wynik/')`), 'przejście do wyników');
  const pct = await ev(`return document.querySelector('.score__big')?.textContent`);
  const want = `${Math.round((points / max) * 100)}%`;
  ok(pct === want, `wynik ${want} (jest ${pct})`);
  ok(await ev(`return document.querySelectorAll('.bar').length`) === 16, '13 słupków działów i 3 poziomów trudności');
  ok(await ev(`return [...document.querySelectorAll('.plan__steps')].length >= 2 && [...document.querySelectorAll('.plan__steps')].every((p) => /sekcj/.test(p.textContent) && /zadania: \\d+, \\d+/.test(p.textContent))`), 'plan: sekcje lekcji i numery zadań');
  ok(await ev(`return !!document.querySelector('.kinds li')`), 'powtarzające się rodzaje błędów');
  ok(await ev(`return document.querySelector('.recommend').textContent.includes('Powtórz')`), 'zalecenie „Powtórz: …”');
  ok(await ev(`return document.querySelectorAll('.recommend a[href^="#/lekcja/"]').length`) >= 1, 'plan powtórki prowadzi do lekcji');
  ok(await ev(`return document.querySelectorAll('.mistakes li').length`) >= 2, 'lista typowych błędów');
  ok(await ev(`return document.querySelectorAll('.review__item').length`) === 30, 'przegląd 30 zadań');
  const planLink = await ev(`return document.querySelector('.plan__steps .btn--ghost').getAttribute('href')`);
  const planNumbers = planLink.split('/').at(-1).split('-');
  await shot('06-wyniki-telefon');
  await desktop(); await shot('07-wyniki-komputer');
  await ev(`document.querySelectorAll('.review__item')[2].open = true; document.querySelectorAll('.review__item')[2].scrollIntoView()`);
  await shot('08-przeglad-bledu-komputer');

  // plan → ćwiczenia tylko z wybranymi zadaniami, potem filtry
  await go(planLink); await phone();
  ok((await ev(`return [...document.querySelectorAll('.dotnav')].map((b) => b.textContent).join('-')`)) === planNumbers.join('-'), 'link z planu pokazuje tylko wybrane zadania');
  await shot('30-zadania-z-planu-telefon');
  await ev(`document.querySelector('[data-action="show-all"]').click()`);
  ok(await ev(`return document.querySelectorAll('.dotnav').length`) >= 25, '„Pokaż wszystkie zadania” przywraca cały dział');
  const pick = (name, value) => ev(`const el = document.querySelector('[data-filter="${name}"]'); el.value = '${value}'; el.dispatchEvent(new Event('change'))`);
  await pick('difficulty', 3); await pick('type', 'open');
  ok(await ev(`return !!document.querySelector('.task .chip--diff3') && !!document.querySelector('.open__text') && document.querySelectorAll('.dotnav').length < 12`), 'filtry: trudne zadania otwarte');
  await shot('31-filtry-telefon');
  await pick('state', 'bad'); await pick('type', 'matching');
  ok(await ev(`return document.querySelector('.task').textContent.includes('Żadne zadanie nie pasuje') && document.querySelector('[data-action="next"]').disabled`), 'filtry bez wyników: komunikat');

  // powtórki: dziś pusto, a po przesunięciu historii o 2 dni zadania z błędem wracają
  await go('#/powtorki/matematyka-podstawowa');
  ok(await ev(`return document.querySelector('.review-empty').textContent.includes('jutro')`), 'powtórki: najbliższa jutro');
  await ev(`const k = 'maturapro.v1', d = JSON.parse(localStorage.getItem(k)); d.attempts.forEach((a) => { a.finishedAt -= 2 * 86400000; }); localStorage.setItem(k, JSON.stringify(d))`);
  await go('#/'); await waitFor(`!!document.querySelector('.due-card')`);
  ok(await ev(`return !!document.querySelector('.due-card')`), 'strona startowa przypomina o powtórkach'); await shot('32-start-powtorki-telefon');
  await go('#/powtorki/matematyka-podstawowa');
  const dueCount = await ev(`return document.querySelectorAll('.dotnav').length`);
  ok(dueCount >= 5 && dueCount <= 10, `powtórki: ${dueCount} zadań w sesji`);
  await shot('33-powtorki-telefon');
  await desktop();

  // drugie podejście → wykres postępu
  await go('#/test/matematyka-podstawowa/diagnoza-2');
  await ev(`document.querySelector('[data-action="start"]').click()`);
  await ev(`document.querySelector('[data-option="0"]').click()`);
  await ev(`document.querySelector('[data-action="finish"]').click()`);
  await ev(`document.querySelector('[data-action="confirm"]').click()`);
  await ev(`document.querySelector('[data-action="results"]').click()`);
  await wait(700);
  ok(await ev(`return !!document.querySelector('.line-chart')`), 'wykres postępu po drugim podejściu');
  ok(await ev(`return document.querySelector('.result-head').textContent.includes('mniej niż poprzednio')`), 'porównanie z poprzednim wynikiem');
  await ev(`document.querySelector('.line-chart').scrollIntoView({ block: 'center' })`);
  await shot('09-postep-komputer');

  // ---- ćwiczenia
  console.log('• Ćwiczenia');
  await go('#/cwicz/matematyka-podstawowa/stereometria');
  await phone();
  ok(await ev(`return document.querySelector('[data-action="check"]').disabled`), 'przycisk Sprawdź nieaktywny bez odpowiedzi');
  await ev(`document.querySelector('[data-option="1"]').click()`);
  await ev(`document.querySelector('[data-action="check"]').click()`);
  ok(await ev(`return !!document.querySelector('.feedback--bad .feedback__mistake')`), 'informacja zwrotna z typowym błędem');
  await shot('10-cwiczenie-blad-telefon');
  for (let k = 0; k < 30 && !(await ev(`return !!document.getElementById('short-mp-sm-03')`)); k++) await ev(`document.querySelector('[data-action="next"]').click()`);
  await ev(`document.querySelector('[data-action="hint"]').click()`);
  ok(await ev(`return document.querySelectorAll('.hint').length`) === 1, 'wskazówka pokazana');
  await ev(`document.querySelector('[data-key="π"]').click()`);
  await ev(`const el = document.querySelector('.short__input'); el.value = '12π'; el.dispatchEvent(new Event('input', { bubbles: true }));`);
  ok(await ev(`return document.querySelector('.short__preview').textContent.includes('37,6991')`), 'podgląd odczytanej liczby');
  await ev(`document.querySelector('[data-action="check"]').click()`);
  ok(await ev(`return !!document.querySelector('.feedback--ok')`), 'krótka odpowiedź 12π uznana');
  await shot('11-cwiczenie-dobrze-telefon');

  // zadanie otwarte w ćwiczeniach: asystent sprawdza kroki na bieżąco
  await go('#/cwicz/matematyka-podstawowa/funkcja-kwadratowa');
  // przyciski z numerami: szukamy zadania z nierównością x²-5x+6 ≤ 0
  const count = await ev(`return document.querySelectorAll('.dots [data-go]').length`);
  ok(count >= 25, `funkcja kwadratowa: ${count} zadań w ćwiczeniach`);
  for (let k = 0; k < count; k++) {
    await ev(`document.querySelector('[data-go="${k}"]').click()`);
    if (await ev(`return !!document.getElementById('open-mp-fk-03')`)) break;
  }
  ok(await ev(`return !!document.querySelector('.open__text')`), 'ćwiczenia: zadanie otwarte');
  await ev(`const el = document.querySelector('.open__text'); el.value = 'Δ = 25 - 24 = 2\\nΔ = 25 - 24 = 1\\nx1 = (5-1)/2 = 2, x2 = (5+1)/2 = 3\\nx ∈ '; el.focus(); el.setSelectionRange(el.value.length, el.value.length); el.dispatchEvent(new Event('input', { bubbles: true }));`);
  await ev(`document.querySelector('.open [data-key="["]').click()`);
  await ev(`const el = document.querySelector('.open__text'); el.value += '2, 3]'; el.dispatchEvent(new Event('input', { bubbles: true }));`);
  ok(await waitFor(`document.querySelectorAll('.assist__line--bad').length === 1 && document.querySelectorAll('.assist__line--ok').length === 3`), 'asystent: 1 linia z błędem, 3 poprawne');
  ok(await ev(`return document.querySelector('.open__text').value.includes('x ∈ [2, 3]')`), 'przycisk symbolu wstawia znak do rozwiązania');
  ok(await ev(`return document.querySelector('.assist__line--bad').textContent.includes('Błąd rachunkowy')`), 'asystent opisuje błąd rachunkowy');
  await ev(`document.querySelector('.howto').open = true`);
  ok(await ev(`return document.querySelectorAll('.howto__table tbody tr').length >= 12 && !document.querySelector('.howto .katex-error, .assist .katex-error')`), 'ściąga „jak zapisywać” i wzory bez błędów');
  await ev(`document.querySelector('.open__text').scrollIntoView()`);
  await shot('20-asystent-telefon');
  await ev(`document.querySelector('.howto').open = false; document.querySelector('[data-action="check"]').click()`);
  ok(await ev(`return document.querySelector('.assist__proposal')?.textContent.includes('2/2') && [...document.querySelectorAll('[data-criterion]')].every((c) => c.checked)`), 'samoocena: asystent proponuje 2/2 pkt');
  await ev(`document.querySelector('.selfscore').scrollIntoView()`);
  await shot('21-asystent-samoocena-telefon');
  await ev(`document.querySelector('[data-action="selfscore"]').click()`);
  ok(await ev(`return !!document.querySelector('.feedback--ok')`), 'zatwierdzona ocena 2/2');

  // nowe rozwiązania: idea, wykres, „dlaczego”, wyjaśnienie złych odpowiedzi
  await go('#/cwicz/matematyka-podstawowa/funkcja-kwadratowa'); await go('#/'); await go('#/cwicz/matematyka-podstawowa/funkcja-kwadratowa');
  await ev(`document.querySelector('[data-option="1"]').click(); document.querySelector('[data-action="check"]').click()`);
  ok(await ev(`return !!document.querySelector('.sol-box--idea') && !!document.querySelector('.solution .graph svg') && document.querySelectorAll('.solution > .steps .why').length === 3 && document.querySelectorAll('.sol-answers li').length === 3`), 'pełne rozwiązanie zadania o wierzchołku');
  ok(await ev(`return document.querySelector('.solution__lesson a').getAttribute('href') === '#/lekcja/matematyka-podstawowa/funkcja-kwadratowa/przesuwanie'`), 'link do właściwej sekcji lekcji');
  await ev(`document.querySelector('.solution').scrollIntoView()`);
  await shot('22-rozwiazanie-telefon');
  await go('#/przedmiot/matematyka-podstawowa');
  ok(await ev(`return document.querySelectorAll('.topic').length === 13 && document.querySelectorAll('.topic .status--new').length === 0 && document.querySelectorAll('.topic .status').length === 13`), 'status każdego działu po teście');
  await shot('12-przedmiot-telefon');

  // ---- lekcje
  console.log('• Lekcje i wzory');
  await go('#/lekcja/matematyka-podstawowa/funkcja-kwadratowa');
  await shot('15-lekcja-telefon');
  await ev(`document.querySelector('.example__solution').open = true; document.querySelector('.lesson-sec--example').scrollIntoView()`);
  await shot('16-lekcja-przyklad-telefon');
  // suwaki i mini-sprawdzian
  await ev(`const s = document.querySelector('[data-widget="parabola-kanoniczna"] [data-param="p"]'); s.value = -3; s.dispatchEvent(new Event('input', { bubbles: true }))`);
  ok(await ev(`return document.querySelector('[data-widget="parabola-kanoniczna"] .widget__info').textContent.includes('w lewo')`), 'suwak p zmienia wykres i opis');
  await ev(`document.querySelector('[data-widget]').closest('section').scrollIntoView()`); await shot('26-suwaki-telefon');
  await ev(`document.querySelector('[data-quiz] [data-pick="0"]').click()`);
  ok(await ev(`return document.querySelector('.quiz__why').textContent.includes('Jeszcze nie')`), 'mini-sprawdzian: zła odpowiedź z wyjaśnieniem');
  await ev(`document.querySelector('[data-quiz] [data-pick="1"]').click()`);
  ok(await ev(`return document.querySelector('.quiz__why').textContent.includes('Dobrze')`), 'mini-sprawdzian: poprawiona odpowiedź');
  await ev(`document.querySelector('.lesson-sec--quiz').scrollIntoView()`); await shot('27-mini-sprawdzian-telefon');
  await ev(`document.querySelectorAll('.lesson details').forEach((d) => { d.open = true; })`);
  ok(await ev(`return document.documentElement.scrollWidth`) <= 390, 'lekcja mieści się na ekranie telefonu');
  await desktop();
  await go('#/lekcja/matematyka-podstawowa/funkcja-kwadratowa/nierownosci');
  await wait(400);
  ok(await ev(`return Math.abs([...document.querySelectorAll('.lesson-sec h2')].find((h) => h.textContent.startsWith('Nierówności kwadratowe')).getBoundingClientRect().top) < 200`), 'adres z sekcją przewija do niej');
  await ev(`document.querySelector('[data-widget="nierownosc-kwadratowa"]').closest('section').scrollIntoView()`); await shot('28-nierownosc-komputer');
  await go('#/lekcja/matematyka-podstawowa/trygonometria'); await shot('17-lekcja-komputer');
  await go('#/wzory/matematyka-podstawowa');
  const total = await ev(`return document.querySelectorAll('.formula').length`);
  ok(total > 60, `strona wzorów: ${total} pozycji`);
  ok(await ev(`return document.querySelectorAll('.katex-error').length`) === 0, 'strona wzorów bez błędów we wzorach');
  await shot('18-wzory-komputer');
  await ev(`const i = document.getElementById('szukaj'); i.value = 'delta'; i.dispatchEvent(new Event('input'))`);
  const found = await ev(`return [...document.querySelectorAll('.formula')].filter(f => !f.hidden).length`);
  ok(found >= 1 && found < total, `wyszukiwanie „delta”: ${found} wyników`);
  await phone(); await shot('19-wzory-szukaj-telefon');
  await go('#/przedmiot/matematyka-podstawowa');
  ok(await ev(`return [...document.querySelectorAll('.topic')].filter((t) => t.querySelectorAll('.btn').length === 1 && t.querySelectorAll('.topic__other').length === 1).length`) === 13, 'każdy dział: jeden przycisk i jeden mały link');

  // ---- tryb ciemny + strony informacyjne
  console.log('• Tryb ciemny i strony informacyjne');
  await ev(`document.getElementById('theme-btn').click(); document.getElementById('theme-btn').click();`);
  ok(await ev(`return document.documentElement.dataset.theme === 'dark'`), 'tryb ciemny włączony');
  await shot('13-przedmiot-ciemny-telefon');
  await go('#/wynik/' + await ev(`return JSON.parse(localStorage.getItem('maturapro.v1')).attempts.find(a => a.mode === 'test').id`));
  await shot('14-wyniki-ciemny-telefon');
  await go('#/arkusze');
  ok(await ev(`return document.querySelectorAll('.links a[href^="https://cke.gov.pl"]').length`) >= 6, 'linki do CKE');
  await go('#/prywatnosc');
  ok(await ev(`return document.body.textContent.includes('nie zbiera żadnych danych osobowych')`), 'nota o prywatności');
  await go('#/nie-ma-takiej');
  ok(await ev(`return document.querySelector('h1').textContent.includes('Nie ma takiej strony')`), 'strona 404');

  // ---- PWA
  const sw = await ev(`const r = await navigator.serviceWorker.getRegistration(); return !!r`);
  ok(sw, 'service worker zarejestrowany (PWA)');
} catch (e) {
  failed++;
  console.log('  ✗ BŁĄD TESTU: ' + e.message);
}

ok(errors.length === 0, 'błędy w konsoli przeglądarki:\n    ' + errors.join('\n    '));
console.log(`\n${failed ? '❌' : '✅'} Zaliczone: ${passed}, błędy: ${failed}. Zrzuty ekranu: tests/zrzuty/`);
await stop();
process.exit(failed ? 1 : 0);
