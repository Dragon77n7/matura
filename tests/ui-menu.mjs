// Test menu i układu: każdy ekran na pięciu szerokościach, menu, zakładki, „Wstecz”, „Kontynuuj”, następny krok, klawiatura.
// Uruchom:  node tests/ui-menu.mjs   (może działać równocześnie z pozostałymi testami)
import { startBrowser, wait } from './przegladarka.mjs';

const { base: BASE, errors, openTab, stop } = await startBrowser({ port: 8895, debug: 9349 });
const { send, ev, shot, waitFor, go, phone, desktop } = await openTab();
let passed = 0, failed = 0;
const ok = (cond, msg) => { if (cond) passed++; else { failed++; console.log('  ✗ ' + msg); } };
const S = 'matematyka-podstawowa';
const size = (width) => send('Emulation.setDeviceMetricsOverride', { width, height: width < 800 ? 800 : 900, deviceScaleFactor: 1, mobile: width < 800 });
const text = (selector) => ev(`return document.querySelector('${selector}')?.textContent.replace(/\\s+/g, ' ').trim() || ''`);

// Szuka elementów wystających poza ekran (poza tymi, które mają własne przewijanie) i uciętych napisów w menu i przyciskach.
const LAYOUT = `
  const W = document.documentElement.clientWidth, bad = [];
  const scrolls = (el) => { for (let p = el.parentElement; p; p = p.parentElement) if (/auto|scroll|hidden/.test(getComputedStyle(p).overflowX)) return true; return false; };
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('svg, .katex, .skip')) continue;
    const r = el.getBoundingClientRect();
    if (r.width && (r.right > W + 1 || r.left < -1) && !scrolls(el)) bad.push('wystaje: ' + el.tagName + '.' + el.className);
  }
  for (const el of document.querySelectorAll('.menu a, .menu span, .top__title, .btn, .tabs a, .status, .stat__value, .group__name, .topic h3'))
    if (el.getClientRects().length && getComputedStyle(el).display !== 'inline' && el.scrollWidth > el.clientWidth + 1) bad.push('ucięte: ' + el.textContent.trim());
  // żadne dwa elementy w wierszu działu nie zachodzą na siebie
  for (const row of document.querySelectorAll('.topic__actions, .test-row')) {
    const kids = [...row.children].map((k) => k.getBoundingClientRect()).filter((r) => r.width);
    for (let i = 1; i < kids.length; i++) if (kids[i].left < kids[i - 1].right - 1) bad.push('nachodzi: ' + row.textContent.replace(/\\s+/g, ' ').trim());
  }
  if (document.documentElement.scrollWidth > W) bad.push('strona szersza niż ekran: ' + document.documentElement.scrollWidth);
  const items = [...document.querySelectorAll('.menu a')].map((a) => a.getBoundingClientRect());
  if (items.length !== 5 || items.some((r) => r.left < 0 || r.right > W || r.height < 44 || r.width < 44 || r.bottom > innerHeight)) bad.push('menu nie mieści się na ekranie');
  if (document.querySelectorAll('.menu [aria-current="page"]').length > 1) bad.push('dwie aktywne pozycje menu');
  return [...new Set(bad)].slice(0, 5)`;

/** Historia nauki: różne stany działów, dwa testy, ostatnio otwarta lekcja. daysAgo – ile dni temu był ostatni test. */
const seed = (daysAgo) => ev(`const S = '${S}', DAY = 86400000, now = Date.now(), results = {};
  const topics = (await (await fetch('data/' + S + '/topics.json')).json()).topics;
  const files = await Promise.all(topics.map(async (t) => (await (await fetch('data/' + S + '/' + t.tasksFile)).json()).tasks));
  files.forEach((tasks, i) => tasks.slice(0, i % 3 === 1 ? 10 : 3).forEach((t, k) => { const good = i % 3 === 1 || k > 0; results[t.id] = { points: good ? t.points : 0, max: t.points, status: good ? 'correct' : 'wrong', mistakes: [] }; }));
  const test = { id: 't1', subjectId: S, testId: 'diagnoza-2', testName: 'Test diagnozujący – matematyka (poziom podstawowy)', testType: 'diagnostic', mode: 'test', taskIds: Object.keys(results), answers: {}, results, score: 30, max: 47, percent: 64, passed: true, passPercent: 30, finishedAt: now - ${daysAgo} * DAY };
  const d = new Date(), day = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  localStorage.setItem('maturapro.v1', JSON.stringify({ version: 1, attempts: [test], activeDays: [day], settings: { theme: 'auto' }, lessonsRead: { [S + '/procenty']: 1 } }));`);

const SCREENS = {
  start: '#/', dzialy: `#/przedmiot/${S}`, testy: `#/przedmiot/${S}/testy`, historia: `#/przedmiot/${S}/historia`, powtorki: `#/powtorki/${S}`,
  wzory: `#/wzory/${S}`, arkusze: '#/arkusze', prywatnosc: '#/prywatnosc', test: `#/test/${S}/matura-1`, lekcja: `#/lekcja/${S}/procenty`,
  cwiczenia: `#/cwicz/${S}/procenty`, wynik: '#/wynik/t1',
};
const HEAD = { start: 'Start', dzialy: 'Nauka', testy: 'Testy', historia: 'Historia', powtorki: 'Powtórki', wzory: 'Wzory', arkusze: 'Arkusze CKE', prywatnosc: 'Prywatność', test: 'Test', lekcja: 'Lekcja', cwiczenia: 'Ćwiczenia', wynik: 'Wynik' };
const ready = (name) => waitFor(`document.getElementById('page-title').textContent === '${HEAD[name]}' && !document.querySelector('.loading')`);
const WIDTHS = [360, 390, 768, 1024, 1440];

try {
  await send('Page.navigate', { url: BASE });
  await waitFor("document.querySelector('h1')?.textContent.includes('matury')");

  console.log('• Nowa osoba');
  await phone();
  ok((await text('.next .btn')) === 'Zacznij test' && await ev(`return document.querySelector('.next .btn').hash === '#/test/${S}/diagnoza-2'`), 'pierwszy krok: test diagnozujący');
  ok(await ev(`return document.querySelectorAll('.intro3 li').length === 3 && !document.querySelector('.continue')`), 'wstęp w trzech krokach');
  ok(/^(Do matury z matematyki został[oy]? \d+ (dzień|dni)|Dziś matura)/.test(await text('.countdown')), 'odliczanie do matury');
  for (const w of WIDTHS) { await size(w); await wait(60); const bad = await ev(LAYOUT); ok(!bad.length, `start (nowa osoba), ${w} px: ${bad.join('; ')}`); }

  console.log('• Menu, zakładki i „Wstecz”');
  await phone();
  await ev(`document.querySelector('[data-menu="learn"]').click()`); await ready('dzialy');
  ok(await ev(`return document.querySelector('[data-menu="learn"]').getAttribute('aria-current') === 'page' && document.querySelectorAll('.group').length === 5 && document.querySelectorAll('.group[open]').length === 1`), 'telefon: pięć grup, rozwinięta jedna');
  ok((await text('.group__count')) === '0/4 działy opanowane', 'postęp grupy w nagłówku');
  ok((await text('.topic .btn')) === 'Zacznij lekcję' && (await text('.topic .status')) === 'nowe', 'nowy dział: „Zacznij lekcję”');
  await ev(`document.querySelectorAll('.group summary')[3].click(); document.querySelectorAll('.group')[3].scrollIntoView()`); await wait(100);
  const y = await ev(`return Math.round(scrollY)`);
  await ev(`document.querySelectorAll('.group')[3].querySelector('.topic .btn').click()`); await ready('lekcja');
  ok(await ev(`return scrollY === 0`), 'nowy ekran zaczyna się od góry');
  await ev(`history.back()`); await ready('dzialy'); await wait(100);
  ok(y > 100 && Math.abs(await ev(`return scrollY`) - y) < 3 && await ev(`return document.querySelectorAll('.group[open]').length === 2`), '„Wstecz” wraca w to samo miejsce i pamięta rozwinięte grupy');
  await ev(`document.querySelectorAll('.tabs a')[1].click()`); await ready('testy');
  ok(await ev(`return document.querySelectorAll('.test-row').length === 4 && !!document.querySelector('a.row-card[href="#/arkusze"]')`), 'zakładka Testy: 4 testy i arkusze CKE');
  await ev(`document.querySelectorAll('.tabs a')[2].click()`); await ready('historia');
  ok((await text('.empty h2')).includes('wyniki') && await ev(`return !!document.querySelector('[data-menu="tests"].is-active')`), 'pusta historia');
  await ev(`history.back()`); await ready('testy');
  await ev(`history.back()`); await ready('dzialy');
  ok(await ev(`return location.hash === '#/przedmiot/${S}'`), '„Wstecz” między zakładkami');
  await ev(`location.hash = '#/wzory/${S}'; setTimeout(() => { location.hash = '#/arkusze'; }, 5)`); await ready('arkusze'); await wait(700);
  ok((await text('h1')).includes('CKE'), 'szybkie przejście dalej: spóźniony ekran nie zamazuje nowego');

  console.log('• Kontynuuj');
  await go(`#/lekcja/${S}/procenty`); await ready('lekcja');
  await ev(`document.querySelectorAll('.lesson-sec')[14].scrollIntoView()`); await wait(700);
  await go('#/'); await ready('start');
  ok((await text('.continue')).includes('Procenty') && (await ev(`return document.querySelector('.continue').hash`)).split('/').length === 5, 'Kontynuuj: lekcja z zapamiętaną sekcją');
  await ev(`document.querySelector('.continue').click()`); await ready('lekcja'); await wait(200);
  ok(await ev(`return scrollY > 500`), 'Kontynuuj otwiera lekcję w miejscu czytania');
  await go(`#/cwicz/${S}/ciagi`); await ready('cwiczenia');
  await ev(`document.querySelector('[data-go="6"]').click()`); await go('#/'); await ready('start');
  ok((await text('.continue')).includes('Zadanie 7'), 'Kontynuuj: ćwiczenia z numerem zadania');
  await ev(`document.querySelector('.continue').click()`); await ready('cwiczenia');
  ok((await text('.task__no')) === 'Zadanie 7.', 'Kontynuuj wraca do zadania 7');
  await go(`#/test/${S}/matura-2`); await ready('test'); await ev(`document.querySelector('[data-action="start"]').click()`); await go('#/'); await ready('start');
  ok((await text('.continue')).includes('Próbna matura nr 2'), 'Kontynuuj: niedokończony test');
  await go(`#/przedmiot/${S}/testy`); await ready('testy');
  ok(await ev(`return [...document.querySelectorAll('.test-row .btn')].map((b) => b.textContent).join() === 'Rozpocznij,Rozpocznij,Dokończ,Rozpocznij'`), 'niedokończony test ma przycisk „Dokończ”');

  console.log('• Po teście');
  await ev(`localStorage.clear()`); await seed(0); await go(`#/lekcja/${S}/procenty`); await ready('lekcja'); await go('#/'); await ready('start');
  ok(await ev(`return document.querySelector('.next').dataset.step === 'topic' && !document.querySelector('.intro3') && document.querySelectorAll('.stat').length === 3`), 'po teście: najsłabszy dział, bez wstępu, trzy liczby');
  await phone(); await shot('41-start-po-tescie-telefon');
  await seed(3); await go('#/arkusze'); await ready('arkusze'); await go('#/'); await ready('start');
  ok(await ev(`return document.querySelector('.next').dataset.step === 'review'`) && Number(await text('.due-card .stat__value')) > 0, 'zaległe powtórki: następny krok to powtórki');
  await go(`#/przedmiot/${S}`); await ready('dzialy');
  const labels = await ev(`return [...document.querySelectorAll('.topic')].map((t) => t.querySelector('.status').textContent + ':' + t.querySelector('.btn').textContent)`);
  ok(labels.includes('opanowane:Powtórz') && labels.includes('do powtórki:Powtórz'), 'statusy i przyciski działów: ' + [...new Set(labels)]);

  console.log('• Wszystkie ekrany na pięciu szerokościach');
  const calm = (on) => send('Emulation.setEmulatedMedia', { features: on ? [{ name: 'prefers-reduced-motion', value: 'reduce' }] : [] });
  await calm(true); // bez animacji zrzuty można robić od razu
  await go(`#/lekcja/${S}/procenty`); await ready('lekcja');
  for (const [name, hash] of Object.entries(SCREENS)) {
    await go(hash); ok(await ready(name), `${name}: ekran się otwiera i ma tytuł „${HEAD[name]}”`);
    await ev(`document.querySelectorAll('.group').forEach((g) => { g.open = true; })`);
    for (const w of WIDTHS) {
      await size(w); await wait(60);
      const bad = await ev(LAYOUT); ok(!bad.length, `${name}, ${w} px: ${bad.join('; ')}`);
      if (['start', 'dzialy', 'testy', 'historia'].includes(name)) await shot(`menu-${name}-${w}`);
    }
    if (name !== 'start') ok(await ev(`return document.querySelector('.crumbs a')?.getAttribute('href') === '#/'`), `${name}: okruszki prowadzą na start`);
  }

  console.log('• Dostępność i motyw');
  await size(390); await go(`#/przedmiot/${S}`); await ready('dzialy');
  ok(await ev(`return [...document.querySelectorAll('button, a')].every((el) => el.textContent.trim() || el.getAttribute('aria-label'))`), 'każdy przycisk i link ma nazwę');
  ok(await ev(`const nav = document.querySelector('.menu').getBoundingClientRect(); window.scrollTo(0, 99999); await new Promise((r) => setTimeout(r, 100)); return document.getElementById('theme-btn-foot').getBoundingClientRect().bottom < nav.top`), 'dolne menu nie zasłania końca strony');
  const tab = async () => { for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 }); };
  await ev(`window.scrollTo(0, 0); document.querySelector('.logo').focus()`); await tab();
  ok(await ev(`const a = document.activeElement; return a.dataset.menu === 'start' && getComputedStyle(a).outlineStyle === 'solid'`), 'Tab przechodzi do menu, fokus jest widoczny');
  await ev(`document.querySelector('.group summary').focus()`);
  const before = await ev(`return document.querySelector('.group').open`);
  for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: type === 'keyDown' ? '\r' : undefined });
  ok(await ev(`return document.querySelector('.group').open`) !== before, 'Enter zwija i rozwija grupę');
  // kontrast napisów w obu motywach (WCAG AA: 4,5)
  const CONTRAST = `const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
    const rgb = (s) => s.match(/[\\d.]+/g).map(Number);
    const back = (el) => { for (; el; el = el.parentElement) { const c = rgb(getComputedStyle(el).backgroundColor); if (c.length === 3 || c[3] === 1) return c.slice(0, 3); } return [255, 255, 255]; };
    return [...document.querySelectorAll('.menu a, .tabs a, .status, .btn, .topic h3, .topic__percent, .topic__other, .group__count, .kicker, .stat__label, .stat__value, .countdown__date, .meta, .score-dot, .muted, .foot a')].filter((el) => el.getClientRects().length)
      .map((el) => { const a = lum(rgb(getComputedStyle(el).color).slice(0, 3)), b = lum(back(el)); return [(Math.max(a, b) + .05) / (Math.min(a, b) + .05), el.className + ' ' + el.textContent.trim().slice(0, 20)]; })
      .filter(([c]) => c < 4.5).map(([c, n]) => n + ' ' + c.toFixed(2)).slice(0, 5)`;
  ok(await ev(`return getComputedStyle(document.querySelector('.screen')).animationName === 'none'`), 'ograniczony ruch wyłącza animacje');
  for (const theme of ['light', 'dark']) {
    while (await ev(`return document.documentElement.dataset.theme`) !== theme) await ev(`document.getElementById('theme-btn-foot').click()`);
    for (const name of ['start', 'dzialy', 'testy', 'historia']) {
      await go(SCREENS[name]); await ready(name);
      const low = await ev(CONTRAST); ok(!low.length, `kontrast, ${theme}, ${name}: ${low.join('; ')}`);
      if (theme === 'dark') { await shot(`menu-${name}-ciemny-390`); if (name !== 'historia') { await desktop(); await shot(`menu-${name}-ciemny-komputer`); await size(390); } }
    }
  }
} catch (e) {
  failed++;
  console.log('  ✗ BŁĄD TESTU: ' + e.message);
}

ok(errors.length === 0, 'błędy w konsoli przeglądarki:\n    ' + errors.join('\n    '));
console.log(`\n${failed ? '❌' : '✅'} Menu i układ. Zaliczone: ${passed}, błędy: ${failed}`);
await stop();
process.exit(failed ? 1 : 0);
