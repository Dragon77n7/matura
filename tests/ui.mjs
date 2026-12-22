// Test w przeglądarce: uruchamia serwer i ukryty Chrome, przeklikuje całą aplikację
// i zapisuje zrzuty ekranu do tests/zrzuty/.  Uruchom:  npm run test:ui
// Wymaga zainstalowanego Google Chrome lub Microsoft Edge.
// Sprawdzenie strony opublikowanej w internecie (PowerShell):
//   $env:ADRES="https://dragon77n7.github.io/matura/"; npm run test:ui
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = path.join(ROOT, 'tests', 'zrzuty');
const PORT = 8891, DEBUG = 9345;
const BASE = process.env.ADRES || `http://localhost:${PORT}/`;
const BROWSERS = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
];
const browserPath = BROWSERS.find((p) => fs.existsSync(p));
if (!browserPath) { console.log('Nie znaleziono Chrome ani Edge.'); process.exit(1); }
fs.mkdirSync(SHOTS, { recursive: true });

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const server = process.env.ADRES ? null : spawn(process.execPath, [path.join(ROOT, 'server.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'maturapro-ui-'));
const browser = spawn(browserPath, ['--headless=new', `--remote-debugging-port=${DEBUG}`, `--user-data-dir=${profile}`,
  '--no-first-run', '--no-default-browser-check', '--window-size=1280,900', 'about:blank'], { stdio: 'ignore' });

let passed = 0, failed = 0;
const ok = (cond, msg) => { if (cond) passed++; else { failed++; console.log('  ✗ ' + msg); } };

let target;
for (let i = 0; i < 80 && !target; i++) {
  try { target = (await (await fetch(`http://127.0.0.1:${DEBUG}/json`)).json()).find((t) => t.type === 'page'); } catch { /* not ready */ }
  if (!target) await wait(250);
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let seq = 0; const pending = new Map(); const errors = [];
ws.addEventListener('message', (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); }
  if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
  if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push(d.params.args.map((a) => a.value ?? a.description).join(' '));
});
const send = (method, params = {}) => new Promise((r) => { const id = ++seq; pending.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
const ev = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: `(async () => { ${expr} })()`, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text);
  return r.result?.result?.value;
};
const shot = async (name) => {
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  fs.writeFileSync(path.join(SHOTS, name + '.png'), Buffer.from(r.result.data, 'base64'));
};
/** Powtarzaj sprawdzenie, aż będzie prawdziwe (strony ładują się z różną szybkością). */
const waitFor = async (expr, ms = 8000) => {
  for (const end = Date.now() + ms; Date.now() < end; await wait(150)) {
    try { if (await ev(`return ${expr}`)) return true; } catch { /* strona jeszcze się ładuje */ }
  }
  return false;
};
const go = async (hash) => { await ev(`location.hash = ${JSON.stringify(hash)}`); await wait(500); };
const phone = () => send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
const desktop = () => send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });

try {
  await send('Runtime.enable'); await send('Page.enable');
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
  await go('#/test/matematyka-podstawowa/diagnoza-1');
  await phone();
  await ev(`document.querySelector('[data-action="start"]').click()`);
  await wait(200);
  ok(await ev(`return !!document.querySelector('.katex')`), 'wzory wyrenderowane w zadaniu');
  await shot('03-zadanie-telefon');
  const n = await ev(`return document.querySelectorAll('.dotnav').length`);
  ok(n === 13, `13 zadań w teście (jest ${n})`);
  const tasks = await ev(`return (await (await fetch('data/matematyka-podstawowa/tasks.json')).json()).tasks`);
  const testDef = (await ev(`return (await (await fetch('data/matematyka-podstawowa/tests.json')).json()).tests[0]`));
  for (let i = 0; i < testDef.taskIds.length; i++) {
    const t = tasks.find((x) => x.id === testDef.taskIds[i]);
    const wrong = i % 3 === 2;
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
    if (i === 4) await shot('04-dopasowanie-telefon');
    if (i < testDef.taskIds.length - 1) await ev(`document.querySelector('[data-action="next"]').click()`);
  }
  const answered = await ev(`return document.querySelectorAll('.dotnav.is-done').length`);
  ok(answered === 12, `12 zadań z odpowiedzią (jest ${answered})`);

  // odświeżenie w trakcie → szkic przywrócony
  await send('Page.reload');
  ok(await waitFor(`!!document.querySelector('[data-action="resume"]')`), 'po odświeżeniu można kontynuować test');
  await ev(`document.querySelector('[data-action="resume"]').click()`);
  ok(await ev(`return document.querySelectorAll('.dotnav.is-done').length`) === 12, 'odpowiedzi zachowane po odświeżeniu');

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
  // Oczekiwane: max 16 pkt. „Złe” numery 2,5,8,11 = wy-01, fk-03 (otwarte, i tak samoocena 2/2), pl-01, kp-01.
  // Numer 2 źle (-1), 5 samoocena 2/2, 8 źle (-1), 11 źle (-1), numer 6 pominięty (-1). 16-4 = 12 → 75%.
  ok(pct === '75%', `wynik 75% (jest ${pct})`);
  ok(await ev(`return document.querySelectorAll('.bar').length`) === 13, '13 słupków działów');
  ok(await ev(`return document.querySelector('.recommend').textContent.includes('Powtórz')`), 'zalecenie „Powtórz: …”');
  ok(await ev(`return document.querySelectorAll('.recommend a[href^="#/lekcja/"]').length`) >= 1, 'plan powtórki prowadzi do lekcji');
  ok(await ev(`return document.querySelectorAll('.mistakes li').length`) >= 2, 'lista typowych błędów');
  ok(await ev(`return document.querySelectorAll('.review__item').length`) === 13, 'przegląd 13 zadań');
  await shot('06-wyniki-telefon');
  await desktop(); await shot('07-wyniki-komputer');
  await ev(`document.querySelectorAll('.review__item')[2].open = true; document.querySelectorAll('.review__item')[2].scrollIntoView()`);
  await shot('08-przeglad-bledu-komputer');

  // drugie podejście → wykres postępu
  await go('#/test/matematyka-podstawowa/diagnoza-1');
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
  ok(await ev(`return document.querySelector('.feedback--bad')?.textContent.includes('ściany')`), 'informacja zwrotna z typowym błędem');
  await shot('10-cwiczenie-blad-telefon');
  await ev(`document.querySelector('[data-action="next"]').click(); document.querySelector('[data-action="next"]').click();`);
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
  for (let k = 0; k < 5 && !(await ev(`return !!document.querySelector('.open__text')`)); k++) await ev(`document.querySelector('[data-action="next"]').click()`);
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

  await go('#/przedmiot/matematyka-podstawowa');
  ok(await ev(`return document.querySelectorAll('.topic .level--good, .topic .level--mid, .topic .level--weak').length === 13`), 'statystyki działów na stronie przedmiotu');
  await shot('12-przedmiot-telefon');

  // ---- lekcje
  console.log('• Lekcje i wzory');
  const topicIds = (await ev(`return (await (await fetch('data/matematyka-podstawowa/topics.json')).json()).topics.map(t => t.id)`));
  for (const id of topicIds) {
    await go(`#/lekcja/matematyka-podstawowa/${id}`);
    await waitFor(`!!document.querySelector('.lesson-sec')`);
    const info = await ev(`return { s: document.querySelectorAll('.lesson-sec').length, err: document.querySelectorAll('.katex-error').length, k: document.querySelectorAll('.katex').length, h: document.querySelector('h1')?.textContent }`);
    ok(info.s >= 6 && info.k > 5 && info.err === 0, `lekcja ${id}: sekcje ${info.s}, wzory ${info.k}, błędy wzorów ${info.err}`);
  }
  await go('#/lekcja/matematyka-podstawowa/funkcja-kwadratowa');
  await shot('15-lekcja-telefon');
  await ev(`document.querySelector('.example__solution').open = true; document.querySelector('.lesson-sec--example').scrollIntoView()`);
  await shot('16-lekcja-przyklad-telefon');
  await desktop(); await go('#/lekcja/matematyka-podstawowa/trygonometria'); await shot('17-lekcja-komputer');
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
  ok(await ev(`return document.querySelectorAll('.topic a[href^="#/lekcja/"]').length`) === 13, 'przyciski „Lekcja” przy każdym dziale');
  ok(await ev(`return document.body.textContent.includes('lekcja przeczytana')`), 'oznaczenie przeczytanych lekcji');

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
ws.close(); browser.kill(); server?.kill();
setTimeout(() => { try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* pomiń */ } process.exit(failed ? 1 : 0); }, 800);
