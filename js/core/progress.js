// Postęp w działach, jedna rada „co dalej” i odliczanie do matury.
// Czysta logika (bez wyglądu) – testowana w tests/sprawdz.mjs.
import { MASTERY_PERCENT, MASTERY_TASKS } from '../config.js';
import { latestResults, practiceOrder } from './plan.js';
import { reviewQueue, dueNow } from './review.js';
import { percentOf } from './analysis.js';

/** Statusy działu: napis i klucz koloru (klasa CSS .status--…). */
export const STATUS = {
  new: 'nowe',
  progress: 'w trakcie',
  done: 'opanowane',
  review: 'do powtórki',
};

/**
 * Stan każdego działu. Zwraca listę w kolejności działów:
 * { topic, status, percent, score, answered, mastered, due, count, read, main: {label, href}, other: {label, href} }
 * - score   – wynik (%) z ostatniej odpowiedzi na każde zadanie działu; null, gdy nie ma jeszcze żadnej
 * - percent – postęp na pasku: score, ale przy małej liczbie zadań proporcjonalnie mniejszy
 *             (dwa dobre zadania z testu to jeszcze nie opanowany dział)
 * - main    – co najlepiej teraz zrobić (jeden przycisk), other – druga możliwość (mały link)
 */
export function topicStates({ subjectId, topics, tasks, taskById, attempts, read, now = Date.now() }) {
  const latest = latestResults(attempts);
  const waiting = dueNow(reviewQueue(attempts, taskById), now).map((q) => q.taskId);
  const sums = new Map(topics.map((t) => [t.id, { points: 0, max: 0, answered: 0 }]));
  for (const [id, r] of latest) {
    const s = sums.get(taskById.get(id)?.topic);
    if (s) { s.points += r.points; s.max += r.max; s.answered++; }
  }
  return topics.map((topic) => {
    const { points, max, answered } = sums.get(topic.id);
    const list = practiceOrder(tasks, topic.id);
    const score = answered ? percentOf(points, max) : null;
    const percent = Math.round((score || 0) * Math.min(1, answered / MASTERY_TASKS));
    const mastered = percent >= MASTERY_PERCENT;
    const dueIds = waiting.filter((id) => taskById.get(id).topic === topic.id);
    const isRead = read.has(topic.id);
    const status = dueIds.length ? 'review' : mastered ? 'done' : answered || isRead ? 'progress' : 'new';

    const lesson = `#/lekcja/${subjectId}/${topic.id}`;
    const practice = `#/cwicz/${subjectId}/${topic.id}`;
    // „Ćwicz” zaczyna od pierwszego zadania, którego jeszcze nie było.
    const fresh = list.findIndex((t) => !latest.has(t.id));
    const next = fresh > 0 ? `${practice}/od-${fresh + 1}` : practice;
    // Numery zadań czekających na powtórkę. Zadań z próbnych matur nie ma w ćwiczeniach – wtedy zwykłe powtórki.
    const dueNumbers = dueIds.map((id) => list.findIndex((t) => t.id === id) + 1).filter(Boolean).sort((a, b) => a - b);

    let main = { label: 'Ćwicz', href: next };
    if (dueIds.length) main = { label: 'Powtórz', href: dueNumbers.length ? `${practice}/${dueNumbers.join('-')}` : `#/powtorki/${subjectId}` };
    else if (mastered) main = { label: 'Powtórz', href: next };
    else if (!isRead) main = { label: 'Zacznij lekcję', href: lesson };
    const other = main.href === lesson ? { label: 'Zadania', href: next } : { label: 'Lekcja', href: lesson };
    return { topic, status, percent, score, answered, mastered, due: dueIds.length, count: list.length, read: isRead, main, other };
  });
}

/** Najlepszy wynik testu w procentach albo null, gdy nie był jeszcze rozwiązany. */
export function bestScore(attempts, testId) {
  const all = attempts.filter((a) => a.mode === 'test' && a.testId === testId && a.finishedAt).map((a) => a.percent);
  return all.length ? Math.max(...all) : null;
}

/**
 * Jedna rada „Twój następny krok”: { kind, title, text, label, href }.
 * Kolejność: brak testu → test diagnozujący; są zaległe powtórki → powtórki; dobry wynik → próbna matura;
 * w pozostałych przypadkach → najsłabszy dział.
 */
export function nextStep({ subjectId, attempts, states, tests, dueCount, diagnosticId, drafts = {} }) {
  const done = attempts.filter((a) => a.mode === 'test' && a.finishedAt).sort((a, b) => b.finishedAt - a.finishedAt);
  if (!done.length) {
    const started = !!drafts[diagnosticId];
    return {
      kind: 'diagnosis', title: started ? 'Dokończ test diagnozujący' : 'Zrób test diagnozujący',
      text: '30 zadań bez limitu czasu. Zobaczysz, co już umiesz, i dostaniesz plan nauki.',
      label: started ? 'Dokończ test' : 'Zacznij test', href: `#/test/${subjectId}/${diagnosticId}`,
    };
  }
  if (dueCount) {
    return {
      kind: 'review', title: 'Zrób dzisiejsze powtórki',
      text: 'To zadania, w których wcześniej był błąd. Krótka powtórka dziś oszczędzi dużo nauki przed maturą.',
      label: 'Zacznij powtórki', href: `#/powtorki/${subjectId}`,
    };
  }
  const weak = states.filter((s) => (s.score ?? 0) < MASTERY_PERCENT).sort((a, b) => (a.score ?? 0) - (b.score ?? 0))[0];
  const mock = tests.find((t) => t.type === 'mock' && bestScore(attempts, t.id) === null);
  if (mock && (!weak || done[0].percent >= MASTERY_PERCENT)) {
    return {
      kind: 'mock', title: `Rozwiąż: ${mock.name}`,
      text: `Masz mocne wyniki, więc pora na pełny arkusz. Zarezerwuj ${mock.timeLimitMinutes} minut.`,
      label: 'Przejdź do arkusza', href: `#/test/${subjectId}/${mock.id}`,
    };
  }
  if (weak) {
    return {
      kind: 'topic', topicId: weak.topic.id, title: weak.topic.name,
      text: weak.score === null ? 'W tym dziale nie ma jeszcze żadnej odpowiedzi. Zacznij od niego.' : `To teraz Twój najsłabszy dział: ${weak.score}%. Tu najłatwiej zyskać punkty.`,
      label: weak.main.label, href: weak.main.href,
    };
  }
  return {
    kind: 'cke', title: 'Rozwiąż prawdziwy arkusz CKE',
    text: 'Wszystkie działy i próbne matury idą Ci świetnie. Sprawdź się na arkuszu z poprzednich lat.',
    label: 'Zobacz arkusze', href: '#/arkusze',
  };
}

/** Liczba dni do daty 'RRRR-MM-DD' (0 = dziś, ujemna = już po). Liczymy pełne dni kalendarzowe. */
export function daysUntil(date, now = new Date()) {
  const [y, m, d] = date.split('-').map(Number);
  // Date.UTC: zmiana czasu z zimowego na letni nie psuje liczenia dni.
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
}
