// Powtórki rozłożone w czasie: zadanie rozwiązane źle wraca po 1 dniu, a po każdej udanej powtórce po coraz dłuższej przerwie.
// Nic nie zapisujemy osobno – terminy wynikają z historii podejść (storage.js). Czysta logika, testowana w tests/sprawdz.mjs.

/** Przerwy w dniach: po błędzie, po 1., 2., 3. i 4. udanej powtórce. Po piątej zadanie znika z powtórek. */
export const INTERVALS = [1, 3, 7, 14, 30];

/** Początek dnia, przesunięty o podaną liczbę dni (działa też przy zmianie czasu). */
function dayStart(time, plusDays = 0) {
  const d = new Date(time);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + plusDays).getTime();
}

/**
 * Stan powtórek na podstawie historii.
 * Zwraca listę { taskId, step (ile udanych powtórek), due (początek dnia, od którego zadanie czeka) } – od najdawniejszego terminu.
 * - Do powtórek trafia zadanie sprawdzone, za które nie ma kompletu punktów. Pominięte zadania nie trafiają (nie wiadomo, czy był błąd).
 * - Dobra odpowiedź przed terminem nie wydłuża przerwy – liczy się pamiętanie po czasie.
 */
export function reviewQueue(attempts, taskById) {
  const state = new Map();
  for (const a of [...attempts].filter((x) => x.finishedAt).sort((x, y) => x.finishedAt - y.finishedAt)) {
    for (const [id, r] of Object.entries(a.results || {})) {
      if (!taskById.has(id) || r.status === 'empty' || r.status === 'unreadable') continue;
      const good = r.points === r.max && !r.failedBefore; // failedBefore: poprawione dopiero za drugim razem
      const s = state.get(id);
      if (!good) state.set(id, { step: 0, due: dayStart(a.finishedAt, INTERVALS[0]) });
      else if (s && a.finishedAt >= s.due) {
        const step = s.step + 1;
        if (step >= INTERVALS.length) state.delete(id);
        else state.set(id, { step, due: dayStart(a.finishedAt, INTERVALS[step]) });
      }
    }
  }
  return [...state].map(([taskId, s]) => ({ taskId, ...s })).sort((a, b) => a.due - b.due || a.step - b.step);
}

/** Zadania, które czekają dziś. */
export const dueNow = (queue, now = Date.now()) => queue.filter((q) => q.due <= now);
