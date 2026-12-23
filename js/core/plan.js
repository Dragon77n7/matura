// Konkretny plan nauki po teście: które sekcje lekcji powtórzyć i które zadania (z numerami) potem zrobić.
// Do tego: powtarzające się rodzaje błędów i ostatnie wyniki zadań. Czysta logika, testowana w tests/sprawdz.mjs.
import { MISTAKE_KINDS } from './mistakes.js';
import { levelFor, percentOf } from './analysis.js';

/** Zadania działu w kolejności z ćwiczeń (od najłatwiejszych). Numer zadania to miejsce na tej liście. */
export const practiceOrder = (tasks, topicId) => tasks.filter((t) => t.topic === topicId).sort((a, b) => a.difficulty - b.difficulty);

/** Ostatni znany wynik każdego zadania: Map id → result (pominięte zadania się nie liczą). */
export function latestResults(attempts) {
  const latest = new Map();
  for (const a of [...attempts].filter((x) => x.finishedAt).sort((x, y) => x.finishedAt - y.finishedAt)) {
    for (const [id, r] of Object.entries(a.results || {})) if (r.status !== 'empty') latest.set(id, r);
  }
  return latest;
}

/** Opanowanie działów liczone z ostatniego wyniku każdego zadania: Map id działu → { score, max, percent, level }. */
export function topicMastery(attempts, taskById) {
  const sums = new Map();
  for (const [id, r] of latestResults(attempts)) {
    const topic = taskById.get(id)?.topic;
    if (!topic) continue;
    const s = sums.get(topic) || { score: 0, max: 0 };
    s.score += r.points; s.max += r.max;
    sums.set(topic, s);
  }
  for (const s of sums.values()) { s.percent = percentOf(s.score, s.max); s.level = levelFor(s.percent); }
  return sums;
}

/**
 * Rodzaje błędów, od najczęstszego: [{ kind, label, count, topics: [nazwy działów] }].
 * Ten sam błąd w tym samym zadaniu liczymy raz, nawet jeśli powtórzył się w kilku podejściach.
 */
export function mistakeKinds(attempts, taskById, topics) {
  const seen = new Set(), stats = new Map();
  for (const a of attempts) for (const [id, r] of Object.entries(a.results || {})) for (const kind of r.kinds || []) {
    const task = taskById.get(id);
    if (!task || !(kind in MISTAKE_KINDS) || seen.has(id + kind)) continue;
    seen.add(id + kind);
    const s = stats.get(kind) || { kind, label: MISTAKE_KINDS[kind], count: 0, topicIds: new Set() };
    s.count++; s.topicIds.add(task.topic);
    stats.set(kind, s);
  }
  return [...stats.values()].sort((a, b) => b.count - a.count)
    .map(({ topicIds, ...s }) => ({ ...s, topics: topics.filter((t) => topicIds.has(t.id)).map((t) => t.short || t.name) }));
}

/**
 * Plan: dla każdego działu do powtórki sekcje lekcji (z zadań, w których stracono punkty) i 3–4 zadania do zrobienia.
 * @param repeat  – działy do powtórki, od najpilniejszego
 * @param tasks   – bank zadań (bez zadań z próbnych matur)
 * @param history – wszystkie podejścia ucznia; zadania już zrobione dobrze pomijamy
 * Zwraca [{ topic, sections: [id], tasks: [{ id, no }] }].
 */
export function buildPlan(attempt, { repeat, tasks, taskById, history = [], perTopic = 4 }) {
  const done = latestResults([...history, attempt]);
  const inAttempt = new Set(attempt.taskIds);
  return repeat.map((topic) => {
    const lost = attempt.taskIds.map((id) => taskById.get(id)).filter((t) => t?.topic === topic.id && attempt.results[t.id] && attempt.results[t.id].points < attempt.results[t.id].max);
    const sections = [...new Set(lost.map((t) => t.lesson).filter(Boolean))].slice(0, 3);
    const list = practiceOrder(tasks, topic.id).map((t, i) => ({ id: t.id, no: i + 1, task: t }));
    const free = list.filter(({ id, task }) => !task.extra && !inAttempt.has(id) && !(done.has(id) && done.get(id).points === done.get(id).max));
    // Najpierw zadania z tych samych sekcji lekcji, potem inne z działu; w obu grupach od najłatwiejszych.
    const picked = [...free.filter((x) => sections.includes(x.task.lesson)), ...free.filter((x) => !sections.includes(x.task.lesson))].slice(0, perTopic);
    return { topic, sections, tasks: picked.sort((a, b) => a.no - b.no).map(({ id, no }) => ({ id, no })) };
  });
}
