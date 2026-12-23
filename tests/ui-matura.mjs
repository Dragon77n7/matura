// Test próbnych matur w przeglądarce: budowa arkusza, zegar, przerwanie i powrót, koniec czasu, wynik, wszystkie zadania na telefonie.
// Uruchom:  node tests/ui-matura.mjs   (może działać równocześnie z ui.mjs i ui-dzialy.mjs)
import { startBrowser, wait } from './przegladarka.mjs';

const { base: BASE, errors, openTab, stop } = await startBrowser({ port: 8894, debug: 9348 });
const { send, ev, shot, waitFor, go, phone, desktop } = await openTab();
let passed = 0, failed = 0;
const ok = (cond, msg) => { if (cond) passed++; else { failed++; console.log('  ✗ ' + msg); } };

try {
  await send('Page.navigate', { url: BASE });
  await waitFor("document.querySelector('h1')?.textContent.includes('matury')");

  // ---- próbna matura
  console.log('• Próbna matura');
  await go('#/test/matematyka-podstawowa/matura-1');
  await waitFor(`!!document.querySelector('.intro')`); // pierwsze wczytanie zadań przez internet trwa dłużej
  ok(await ev(`const t = document.querySelector('.intro').textContent; return t.includes('50 pkt') && t.includes('180 min') && t.includes('21') && t.includes('11')`), 'wstęp: 50 pkt, 180 min, 21 zamkniętych i 11 otwartych');
  await phone(); await shot('34-matura-wstep-telefon');
  await ev(`document.querySelector('[data-action="start"]').click()`); await wait(200);
  ok(await ev(`return /pozostało (3:00:00|2:59:\\d\\d)/.test(document.querySelector('.testbar__time').textContent) && !document.querySelector('.chip--diff1, .chip--diff2, .chip--diff3, .task__topic')`), 'zegar odlicza 180 minut, bez podpowiadania działu i trudności');
  await shot('35-matura-zadanie-telefon');
  const exam = await ev(`return (await (await fetch('data/matematyka-podstawowa/zadania/matura-1.json')).json()).tasks`);
  let closedPoints = 0;
  for (const [i, t] of exam.entries()) {
    if (t.type === 'single') await ev(`document.querySelector('[data-option="${t.answer}"]').click()`);
    if (t.type === 'truefalse') for (const [k, x] of t.statements.entries()) await ev(`document.querySelector('[data-tf="${k}"][data-value="${x.answer}"]').click()`);
    if (t.type === 'matching') for (const [k, j] of t.answer.entries()) await ev(`document.querySelector('[data-match="${k}"][data-value="${j}"]').click()`);
    if (!['open', 'short'].includes(t.type)) closedPoints += t.points;
    ok(await ev(`return document.querySelectorAll('.task .katex-error').length === 0 && document.documentElement.scrollWidth <= 390 && !document.querySelector('.task').textContent.includes('**')`), `matura, zadanie ${i + 1}: wzory i szerokość na telefonie`);
    if (t.graph) await shot(`36-matura-zadanie-${i + 1}-telefon`);
    if (i < exam.length - 1) await ev(`document.querySelector('[data-action="next"]').click()`);
  }
  // inny test w trakcie nie kasuje zaczętej matury; po upływie czasu test sam się kończy
  await go('#/test/matematyka-podstawowa/matura-2'); await ev(`document.querySelector('[data-action="start"]').click()`);
  await go('#/przedmiot/matematyka-podstawowa');
  await ev(`const k = 'maturapro.v1.szkice', d = JSON.parse(localStorage.getItem(k)); d['matematyka-podstawowa/matura-1'].startedAt -= 4 * 3600000; localStorage.setItem(k, JSON.stringify(d))`);
  await go('#/test/matematyka-podstawowa/matura-1');
  await ev(`document.querySelector('[data-action="resume"]').click()`); await wait(300);
  ok(await ev(`return document.querySelector('h1').textContent.includes('Oceń')`), 'po upływie 180 minut test sam się kończy');
  await ev(`document.querySelector('[data-criterion="0"]').checked = true`); await wait(1300);
  ok(await ev(`return document.querySelector('[data-criterion="0"]').checked`), 'zegar zatrzymany: samoocena się nie przerysowuje');
  ok(await ev(`return document.querySelectorAll('.katex-error').length === 0 && document.documentElement.scrollWidth <= 390`), 'rozwiązania zadań otwartych mieszczą się na telefonie');
  await ev(`document.querySelectorAll('[data-criterion]').forEach((c) => { c.checked = true; }); document.querySelector('[data-action="results"]').click()`); await wait(700);
  const head = await ev(`return document.querySelector('.result-head').textContent`);
  ok(closedPoints === 25 && head.includes('zamknięte: 25/25') && head.includes('otwarte: 22/25') && head.includes('47 / 50'), `wynik matury: 25/25 zamknięte, 22/25 otwarte bez krótkich odpowiedzi (${head.replace(/\s+/g, ' ')})`);
  ok(head.includes('3 godziny') || head.includes('180 minut'), 'czas matury ograniczony do 180 minut');
  await ev(`document.querySelectorAll('.review__item').forEach((d) => { d.open = true; })`);
  ok(await ev(`return document.querySelectorAll('.review__item').length === 32 && document.querySelectorAll('.katex-error').length === 0 && document.documentElement.scrollWidth <= 390`), 'przegląd wszystkich rozwiązań matury na telefonie');
  await ev(`document.querySelectorAll('.review__item').forEach((d) => { d.open = false; }); window.scrollTo(0, 0)`);
  await shot('37-matura-wynik-telefon'); await desktop(); await shot('38-matura-wynik-komputer');
  await ev(`document.querySelector('.by-difficulty').scrollIntoView()`); await shot('39-trudnosc-komputer');
  await ev(`document.querySelector('.kinds')?.scrollIntoView()`); await shot('40-powtarzajace-bledy-komputer');
  // pozostałe arkusze: wszystkie zadania bez błędów we wzorach
  for (const id of ['matura-2', 'matura-3']) {
    await go('#/przedmiot/matematyka-podstawowa'); await go(`#/test/matematyka-podstawowa/${id}`); await phone();
    await ev(`document.querySelector('[data-action="start"]').click()`);
    const bad = await ev(`const bad = []; for (const b of [...document.querySelectorAll('.dotnav')].map((x) => x.dataset.go)) { document.querySelector(\`[data-go="\${b}"]\`).click(); if (document.querySelector('.task .katex-error') || document.documentElement.scrollWidth > 390) bad.push(Number(b) + 1); } return bad`);
    ok(bad.length === 0, `${id}: zadania z błędem wyświetlania: ${bad}`);
    await ev(`document.querySelector('[data-action="finish"]').click(); document.querySelector('[data-action="confirm"]').click()`);
    ok(await ev(`return document.querySelectorAll('.katex-error').length === 0 && document.documentElement.scrollWidth <= 390`), `${id}: rozwiązania na telefonie`);
    await ev(`document.querySelector('[data-action="results"]').click()`); await wait(600);
  }
  ok(await ev(`return !!document.querySelector('.line-chart')`), 'próbne matury porównywane między sobą');
  await desktop();
} catch (e) {
  failed++;
  console.log('  ✗ BŁĄD TESTU: ' + e.message);
}

ok(errors.length === 0, 'błędy w konsoli przeglądarki:\n    ' + errors.join('\n    '));
console.log(`\n${failed ? '❌' : '✅'} Próbne matury. Zaliczone: ${passed}, błędy: ${failed}`);
await stop();
process.exit(failed ? 1 : 0);
