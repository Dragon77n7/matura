// Automatyczne sprawdzanie zadań. Czysta logika (bez DOM) – testowana w tests/sprawdz.mjs.
//
// Format zapisanej odpowiedzi dla każdego typu zadania:
//   single     → numer wybranej odpowiedzi (0 = A) albo null
//   truefalse  → lista true / false / null, po jednym dla każdego zdania
//   matching   → lista wybranych numerów z prawej kolumny (albo null), po jednym dla każdej pozycji z lewej
//   short      → tekst wpisany przez ucznia
//   open       → { text: tekst, criteria: [true/false, ...] } – kryteria zaznaczone w samoocenie
import { compareValues, evaluate, splitValues, nearlyEqual } from './answer-parser.js';

/** Typy zadań sprawdzane przez komputer (zadania otwarte uczeń ocenia sam). */
export const AUTO_TYPES = ['single', 'truefalse', 'matching', 'short'];

export const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

/** Czy odpowiedź jest pusta (uczeń pominął zadanie)? */
export function isEmpty(task, answer) {
  if (answer === null || answer === undefined) return true;
  switch (task.type) {
    case 'single': return typeof answer !== 'number';
    case 'truefalse':
    case 'matching': return !Array.isArray(answer) || answer.every((x) => x === null || x === undefined);
    case 'short': return String(answer).trim() === '';
    case 'open': return !answer.text?.trim() && !(answer.criteria || []).some(Boolean);
    default: return true;
  }
}

/**
 * Sprawdź jedno zadanie.
 * Zwraca {
 *   points, max,
 *   status: 'correct' (dobrze) | 'partial' (częściowo) | 'wrong' (źle) | 'empty' (brak) | 'unreadable' (nieczytelne),
 *   mistakes: [tekst, ...]  – opisy typowych błędów pasujących do tej odpowiedzi,
 *   kinds: [id, ...]        – rodzaje tych błędów (patrz mistakes.js), potrzebne do analizy powtarzających się błędów
 *   wrongItems: [numer,...] – dla P/F i dopasowań: które wiersze są błędne
 * }
 */
export function checkTask(task, answer) {
  const max = task.points;
  const result = { points: 0, max, status: 'wrong', mistakes: [], kinds: [], wrongItems: [] };
  const addKind = (kind) => { if (kind && !result.kinds.includes(kind)) result.kinds.push(kind); };

  if (isEmpty(task, answer)) {
    result.status = 'empty';
    return result;
  }

  switch (task.type) {
    case 'single': {
      if (answer === task.answer) {
        result.points = max;
        result.status = 'correct';
      } else {
        const m = task.mistakes?.[String(answer)];
        if (m) result.mistakes.push(m);
        addKind(task.mistakeKinds?.[String(answer)]);
      }
      return result;
    }

    case 'truefalse':
    case 'matching': {
      const expected = task.type === 'truefalse' ? task.statements.map((s) => s.answer) : task.answer;
      expected.forEach((exp, i) => { if (answer[i] !== exp) result.wrongItems.push(i); });
      const good = expected.length - result.wrongItems.length;
      if (task.scoring === 'perItem') {
        // Punkt za każdą pozycję, przeliczony na punkty zadania (np. 3 pary → 3 pkt).
        result.points = Math.floor((good / expected.length) * max + 1e-9);
      } else {
        // „all”: punkty tylko wtedy, gdy wszystko jest dobrze (typowe dla zadań P/F na maturze).
        result.points = result.wrongItems.length === 0 ? max : 0;
      }
      result.status = result.points === max ? 'correct' : result.points > 0 ? 'partial' : 'wrong';
      for (const i of result.wrongItems) {
        // P/F: błędy przypisane do numeru zdania; dopasowanie: do numeru pozycji z lewej
        const m = task.mistakes?.[String(i)];
        if (m && !result.mistakes.includes(m)) result.mistakes.push(m);
        addKind(task.mistakeKinds?.[String(i)]);
      }
      return result;
    }

    case 'short': {
      const cmp = compareValues(answer, task.answer);
      if (!cmp.understood) {
        result.status = 'unreadable';
        return result;
      }
      if (cmp.ok) {
        result.points = max;
        result.status = 'correct';
        return result;
      }
      // Szukaj znanego typowego błędu o tej samej wartości.
      for (const m of task.mistakes || []) {
        if (compareValues(answer, splitValues(m.value)).ok) { result.mistakes.push(m.text); addKind(m.kind); break; }
      }
      // Oczekiwana wartość dokładna (np. 2√3), a uczeń wpisał bliskie przybliżenie dziesiętne.
      if (!result.mistakes.length) {
        const given = splitValues(answer).map(evaluate);
        const want = task.answer.map(evaluate);
        const close = given.length === want.length && given.every((g, k) => Math.abs(g - want[k]) < 0.01 && !nearlyEqual(g, want[k]));
        if (close) result.mistakes.push('Twój wynik jest bliski poprawnemu, ale to przybliżenie. Na maturze podaje się wartość dokładną (np. ułamek, pierwiastek, π).');
      }
      return result;
    }

    case 'open': {
      // Punkty = suma kryteriów, które uczeń uczciwie zaznaczył w samoocenie.
      const ticked = answer.criteria || [];
      result.points = Math.min(max, task.criteria.reduce((sum, c, i) => sum + (ticked[i] ? c.points : 0), 0));
      result.status = result.points === max ? 'correct' : result.points > 0 ? 'partial' : 'wrong';
      return result;
    }

    default:
      throw new Error(`Nieznany typ zadania: ${task.type}`);
  }
}

/** Polska nazwa statusu (używana w wynikach). */
export const STATUS_LABEL = {
  correct: 'Dobrze',
  partial: 'Częściowo',
  wrong: 'Źle',
  empty: 'Brak odpowiedzi',
  unreadable: 'Nieczytelny zapis',
};
