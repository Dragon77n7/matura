// Zapisywanie postępów w przeglądarce (localStorage) – bez serwera, bez konta, bez danych osobowych.
//
// WAŻNE na przyszłość: reszta aplikacji korzysta TYLKO z funkcji eksportowanych z tego pliku.
// Żeby później przejść na serwer z kontami (np. Supabase/Firebase), wystarczy przepisać ten jeden plik
// (te same nazwy funkcji, ale zapis do bazy danych) – ekranów nie trzeba zmieniać.

const KEY = 'maturapro.v1';

const EMPTY = () => ({
  version: 1,
  attempts: [],          // zakończone testy i sesje ćwiczeń
  activeDays: [],        // dni z aktywnością 'RRRR-MM-DD' (do serii dni nauki)
  settings: { theme: 'auto' },
});

/** Odczytaj cały zapis (ostrożnie: uszkodzone dane → czysty start). */
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY();
    const data = JSON.parse(raw);
    return { ...EMPTY(), ...data, settings: { ...EMPTY().settings, ...(data.settings || {}) } };
  } catch {
    return EMPTY();
  }
}

function save(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    // Pamięć pełna albo zablokowana (np. tryb prywatny w niektórych przeglądarkach).
    return false;
  }
}

/** Dzisiejsza data jako 'RRRR-MM-DD'. */
export function dayKey(date = new Date()) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Nowy unikalny identyfikator podejścia. */
export function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// ---------- podejścia (testy i ćwiczenia) ----------

export function getAttempts(subjectId = null) {
  const list = load().attempts;
  return subjectId ? list.filter((a) => a.subjectId === subjectId) : list;
}

export function getAttempt(id) {
  return load().attempts.find((a) => a.id === id) || null;
}

/** Zapisz (lub podmień) podejście i oznacz dzisiejszy dzień jako aktywny. */
export function saveAttempt(attempt) {
  const state = load();
  const i = state.attempts.findIndex((a) => a.id === attempt.id);
  if (i >= 0) state.attempts[i] = attempt;
  else state.attempts.push(attempt);
  const today = dayKey();
  if (!state.activeDays.includes(today)) state.activeDays.push(today);
  return save(state);
}

export function deleteAllData() {
  localStorage.removeItem(KEY);
  localStorage.removeItem(KEY + '.draft');
  localStorage.removeItem(KEY + '.szkice');
}

// ---------- przeczytane lekcje ----------

/** Zapamiętaj, że uczeń otworzył lekcję danego działu. */
export function markLessonRead(subjectId, topicId) {
  const state = load();
  state.lessonsRead = state.lessonsRead || {};
  const key = `${subjectId}/${topicId}`;
  if (!state.lessonsRead[key]) {
    state.lessonsRead[key] = Date.now();
    save(state);
  }
}

/** Zbiór id działów, których lekcje uczeń już otwierał. */
export function getReadLessons(subjectId) {
  const read = load().lessonsRead || {};
  return new Set(Object.keys(read).filter((k) => k.startsWith(subjectId + '/')).map((k) => k.slice(subjectId.length + 1)));
}

// ---------- niedokończony test (odświeżenie strony nie kasuje odpowiedzi) ----------

// Każdy test ma osobny szkic, więc rozpoczęcie innego testu nie kasuje zaczętej matury.

function loadDrafts() {
  try { return JSON.parse(localStorage.getItem(KEY + '.szkice')) || {}; } catch { return {}; }
}
function storeDrafts(drafts) {
  try { localStorage.setItem(KEY + '.szkice', JSON.stringify(drafts)); } catch { /* pomiń */ }
}
export function saveDraft(draft) {
  storeDrafts({ ...loadDrafts(), [`${draft.subjectId}/${draft.testId}`]: draft });
}
export function getDraft(subjectId, testId) {
  return loadDrafts()[`${subjectId}/${testId}`] || null;
}
export function clearDraft(subjectId, testId) {
  const drafts = loadDrafts();
  delete drafts[`${subjectId}/${testId}`];
  storeDrafts(drafts);
}

/** Wszystkie niedokończone testy przedmiotu: { id testu: szkic }. */
export function getDrafts(subjectId) {
  return Object.fromEntries(Object.values(loadDrafts()).filter((d) => d.subjectId === subjectId).map((d) => [d.testId, d]));
}

// ---------- ostatnio otwarta lekcja, ćwiczenia albo test (karta „Kontynuuj”) ----------

/** Zapisz ostatnie miejsce nauki: { kind: 'lesson' | 'practice' | 'test', path: '#/…', topicId albo testId, task }. */
export function setLast(last) {
  const state = load();
  state.last = { ...last, at: Date.now() };
  save(state);
}
export function getLast() {
  return load().last || null;
}

// ---------- ustawienia i seria dni ----------

export function getSettings() {
  return load().settings;
}
export function setSetting(name, value) {
  const state = load();
  state.settings[name] = value;
  save(state);
}

/** Liczba dni nauki z rzędu, do dziś (albo do wczoraj, żeby seria nie znikała, zanim dziś usiądziesz do nauki). */
export function getStreak() {
  const days = new Set(load().activeDays);
  const d = new Date();
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1);
  let streak = 0;
  while (days.has(dayKey(d))) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

/** Eksport wszystkiego jako tekst JSON (kopia zapasowa / przyszłe przeniesienie na konto). */
export function exportData() {
  return JSON.stringify(load(), null, 2);
}
