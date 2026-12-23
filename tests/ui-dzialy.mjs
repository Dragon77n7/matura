// Test w przeglądarce: każde zadanie i każda lekcja na ekranie telefonu, a lekcje także na komputerze.
// Szuka błędnych wzorów, wystających elementów i braków w rozwiązaniach. Działy są sprawdzane w 3 kartach naraz.
// Uruchom:  npm run test:ui   albo dla wybranych działów:  node tests/ui-dzialy.mjs procenty ciagi
import { startBrowser, wait } from './przegladarka.mjs';

// Podział na niezależne części do uruchomienia jednocześnie: --czesc=1/2 i --czesc=2/2 (osobne porty).
const [part, parts] = (process.argv.find((a) => a.startsWith('--czesc='))?.slice(8) || '1/1').split('/').map(Number);
const { base, errors, openTab, stop } = await startBrowser({ port: 8891 + part, debug: 9345 + part });
const S = 'matematyka-podstawowa';
let passed = 0, failed = 0, checked = 0;
const ok = (cond, msg) => { if (cond) passed++; else { failed++; console.log('  ✗ ' + msg); } };

async function checkTopic(tab, topic) {
  const { ev, go, waitFor, phone, desktop, shot } = tab;
  await phone();
  await go(`#/cwicz/${S}/${topic.id}`);
  await waitFor("!!document.querySelector('.dots')");
  const count = await ev("return document.querySelectorAll('.dots [data-go]').length");
  if (topic.tasksFile) ok(count >= 25, `${topic.id}: ${count} zadań w ćwiczeniach`);
  for (let k = 0; k < count; k++) {
    // odpowiedz byle jak, pokaż rozwiązanie i otwórz wszystkie rozwijane części
    const r = await ev(`document.querySelector('[data-go="${k}"]').click();
      const tf = document.querySelectorAll('[data-tf][data-value="true"]');
      if (tf.length) tf.forEach((_, i) => document.querySelector('[data-tf="' + i + '"][data-value="true"]').click());
      else document.querySelector('[data-option], [data-match]')?.click();
      const inp = document.querySelector('.short__input'); if (inp) { inp.value = '12345'; inp.dispatchEvent(new Event('input', { bubbles: true })); }
      document.querySelector('[data-action="check"]')?.click();
      document.querySelectorAll('.task details').forEach((d) => { d.open = true; });
      return { err: document.querySelectorAll('.katex-error').length, wide: document.documentElement.scrollWidth, steps: document.querySelectorAll('.why').length, raw: /undefined|\\[object|NaN|\\*\\*/.test(document.querySelector('.task').textContent) }`);
    checked++;
    ok(r.err === 0 && r.wide <= 390 && (r.steps > 0 || !topic.tasksFile) && !r.raw, `${topic.id}, zadanie nr ${k + 1}: ${JSON.stringify(r)}`);
    if (k === count - 2) { await ev("(document.querySelector('.solution') || document.querySelector('.task')).scrollIntoView()"); await shot(`dzial-${topic.id}-zadanie`); }
  }
  await go(`#/lekcja/${S}/${topic.id}`);
  await waitFor("!!document.querySelector('.lesson-sec')");
  const info = "document.querySelectorAll('.lesson details').forEach((d) => { d.open = true; }); return { sec: document.querySelectorAll('.lesson-sec').length, k: document.querySelectorAll('.katex').length, err: document.querySelectorAll('.katex-error').length, wide: document.documentElement.scrollWidth, raw: /undefined|\\[object|NaN|\\*\\*/.test(document.querySelector('.lesson').textContent) }";
  const p = await ev(info);
  ok(p.sec >= 6 && p.k > 5 && p.err === 0 && p.wide <= 390 && !p.raw, `lekcja ${topic.id} (telefon): ${JSON.stringify(p)}`);
  await ev("(document.querySelector('.lesson .graph') || document.querySelector('.lesson-sec')).scrollIntoView({ block: 'center' })");
  await shot(`dzial-${topic.id}-lekcja`);
  await desktop(); await wait(100);
  const d = await ev(info);
  ok(d.err === 0 && d.wide <= 1280, `lekcja ${topic.id} (komputer): ${JSON.stringify(d)}`);
  if (await ev("const w = document.querySelector('.widget'); w?.scrollIntoView({ block: 'center' }); return !!w")) await shot(`dzial-${topic.id}-suwaki`);
}

try {
  const tabs = await Promise.all([1, 2, 3].map(openTab));
  await Promise.all(tabs.map(async (t) => { await t.send('Page.navigate', { url: base }); await t.waitFor("!!document.querySelector('h1')"); }));
  const chosen = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const queue = (await tabs[0].ev(`return (await (await fetch('data/${S}/topics.json')).json()).topics`)).filter((t, i) => (!chosen.length || chosen.includes(t.id)) && i % parts === part - 1);
  ok(queue.length > 0, 'nie ma takiego działu');
  await Promise.all(tabs.map(async (tab) => { for (let t; (t = queue.shift());) await checkTopic(tab, t); }));
} catch (e) { failed++; console.log('  ✗ BŁĄD TESTU: ' + e.message); }
ok(errors.length === 0, 'błędy w konsoli przeglądarki:\n    ' + errors.join('\n    '));
console.log(`${failed ? '❌' : '✅'} Działy w przeglądarce (${checked} zadań na telefonie). Zaliczone: ${passed}, błędy: ${failed}`);
await stop();
process.exit(failed ? 1 : 0);
