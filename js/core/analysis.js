// Analiza zakończonego testu: wynik, zdany/niezdany próg, wyniki w działach,
// najmocniejsze/najsłabsze działy, typowe błędy, postęp i zalecenie.
// Czysta logika (bez DOM) – testowana w tests/sprawdz.mjs.

/** Progi poziomów opanowania działu (w procentach). */
export const LEVELS = [
  { min: 80, key: 'good', label: 'opanowane' },
  { min: 50, key: 'mid', label: 'do utrwalenia' },
  { min: 0, key: 'weak', label: 'do powtórki' },
];

export function levelFor(percent) {
  return LEVELS.find((l) => percent >= l.min);
}

export const percentOf = (score, max) => (max > 0 ? Math.round((score / max) * 100) : 0);

/**
 * Sumuje wyniki podejścia w każdym dziale.
 * @param attempt  – zapisane podejście, attempt.results[taskId] = { points, max, ... }
 * @param taskById – Map: id zadania → zadanie
 * @param topics   – lista działów przedmiotu (daje kolejność i nazwy)
 */
export function resultsByTopic(attempt, taskById, topics) {
  const sums = new Map();
  for (const taskId of attempt.taskIds) {
    const task = taskById.get(taskId);
    const r = attempt.results[taskId];
    if (!task || !r) continue;
    const s = sums.get(task.topic) || { score: 0, max: 0, tasks: 0 };
    s.score += r.points;
    s.max += r.max;
    s.tasks += 1;
    sums.set(task.topic, s);
  }
  return topics
    .filter((t) => sums.has(t.id))
    .map((t) => {
      const s = sums.get(t.id);
      const percent = percentOf(s.score, s.max);
      return { id: t.id, name: t.name, short: t.short || t.name, ...s, percent, level: levelFor(percent) };
    });
}

/** Sumuje wyniki zadań w grupach. groupOf(zadanie) → klucz grupy; groups – [[klucz, nazwa], …]. */
function resultsBy(attempt, taskById, groups, groupOf) {
  return groups.map(([key, label]) => {
    const list = attempt.taskIds.filter((id) => taskById.has(id) && attempt.results[id] && groupOf(taskById.get(id)) === key);
    const score = list.reduce((s, id) => s + attempt.results[id].points, 0);
    const max = list.reduce((s, id) => s + attempt.results[id].max, 0);
    const percent = percentOf(score, max);
    return { key, name: label, short: label, tasks: list.length, score, max, percent, level: levelFor(percent) };
  }).filter((g) => g.tasks);
}

/** Na maturze zadania z krótką odpowiedzią należą do otwartych. */
export const isOpenTask = (task) => task.type === 'open' || task.type === 'short';

/** Komentarz do wyników według trudności: od czego zacząć. */
export function describeDifficulty(byDifficulty) {
  const at = (k) => byDifficulty.find((d) => d.key === k);
  if (at(1) && at(1).percent < 70) return 'Uciekają punkty w zadaniach łatwych. Zacznij od nich – to najszybszy sposób na lepszy wynik.';
  if (at(2) && at(2).percent < 60) return 'Podstawy są w porządku. Największy zapas punktów masz teraz w zadaniach średnich.';
  if (at(3) && at(3).percent < 60) return 'Zadania łatwe i średnie idą dobrze. Pora na trudne: wielokrokowe i dowody.';
  return 'Wynik jest wyrównany na wszystkich poziomach trudności.';
}

/**
 * Pełna analiza.
 * @param history – wcześniejsze podejścia z tego przedmiotu (dowolna kolejność); służą do wykresu postępu.
 */
export function analyzeAttempt(attempt, { taskById, topics, passPercent = 30, history = [] }) {
  const score = attempt.taskIds.reduce((s, id) => s + (attempt.results[id]?.points || 0), 0);
  const max = attempt.taskIds.reduce((s, id) => s + (attempt.results[id]?.max || 0), 0);
  const percent = percentOf(score, max);
  const passed = percent >= passPercent;

  const byTopic = resultsByTopic(attempt, taskById, topics);

  const byDifficulty = resultsBy(attempt, taskById, [[1, 'łatwe'], [2, 'średnie'], [3, 'trudne']], (t) => t.difficulty);
  const byForm = resultsBy(attempt, taskById, [[false, 'zamknięte'], [true, 'otwarte']], isOpenTask);

  // Najmocniejsze: od najlepszego, tylko wyraźnie dobre. Najsłabsze: od najgorszego, poniżej 80%.
  const strongest = [...byTopic].filter((t) => t.percent >= 80).sort((a, b) => b.percent - a.percent).slice(0, 3);
  const weakest = [...byTopic].filter((t) => t.percent < 80).sort((a, b) => a.percent - b.percent || (b.max - b.score) - (a.max - a.score)).slice(0, 3);

  // Typowe błędy: wyjaśnienia przypięte do błędnych odpowiedzi (bez powtórzeń).
  const topicName = new Map(topics.map((t) => [t.id, t.name]));
  const mistakes = [];
  let skipped = 0;
  for (const id of attempt.taskIds) {
    const r = attempt.results[id];
    const task = taskById.get(id);
    if (!r || !task) continue;
    if (r.status === 'empty') skipped++;
    for (const text of r.mistakes || []) {
      if (!mistakes.some((m) => m.text === text)) mistakes.push({ taskId: id, topic: topicName.get(task.topic), text });
    }
  }

  // Postęp: wcześniejsze podejścia do tego samego testu plus obecne, od najstarszego.
  const same = history
    .filter((h) => h.id !== attempt.id && h.finishedAt && h.subjectId === attempt.subjectId && h.mode === attempt.mode)
    .filter((h) => h.finishedAt <= attempt.finishedAt);
  const progress = [...same, attempt]
    .sort((a, b) => a.finishedAt - b.finishedAt)
    .map((h) => ({ id: h.id, date: h.finishedAt, percent: h.percent ?? percentOf(h.score, h.max) }));
  const previous = progress.length > 1 ? progress[progress.length - 2] : null;
  const change = previous ? percent - previous.percent : null;

  // Zalecenie: do trzech najsłabszych działów (poniżej 80%), od najpilniejszego.
  const recommendation = buildRecommendation(weakest, byTopic, passed);

  return { score, max, percent, passed, passPercent, byTopic, byDifficulty, byForm, strongest, weakest, mistakes, skipped, progress, change, recommendation };
}

/** Krótkie osobiste zalecenie prostym językiem. */
function buildRecommendation(repeat, byTopic, passed) {
  if (!byTopic.length) return { repeat: [], text: 'Rozwiąż test, aby otrzymać zalecenia.' };
  if (!repeat.length) {
    return {
      repeat: [],
      text: 'Świetnie! Wszystkie działy z tego testu masz opanowane. Spróbuj zadań trudniejszych (poziom 3) albo arkusza CKE z poprzednich lat.',
    };
  }
  const names = repeat.map((t) => t.name);
  const list = names.length > 1 ? names.slice(0, -1).join(', ') + ' i ' + names[names.length - 1] : names[0];
  const start = passed ? 'Masz już dobrą bazę.' : 'Nie martw się – po to jest ten test.';
  return {
    repeat,
    text: `${start} Powtórz: ${list} – niżej masz konkretne sekcje lekcji i numery zadań. Idź po kolei: najpierw lekcja, potem zadania.`,
  };
}

/** Przyjazny komentarz o zmianie wyniku względem poprzedniego podejścia. */
export function describeChange(change) {
  if (change === null) return 'To Twoje pierwsze podejście – kolejne wyniki pokażą postęp.';
  if (change > 0) return `To o ${change} pkt proc. lepiej niż poprzednio. Brawo!`;
  if (change < 0) return `To o ${-change} pkt proc. mniej niż poprzednio. Zdarza się – sprawdź, które działy spadły.`;
  return 'Wynik taki sam jak poprzednio.';
}
