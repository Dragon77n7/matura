// Wczytywanie treści do nauki z plików JSON w folderze /data.
// Nowy przedmiot: dopisz go w data/subjects.json i utwórz jego folder z plikami
// topics.json, tasks.json i tests.json (taki sam format jak matematyka-podstawowa).

const cache = new Map();

async function getJSON(url) {
  if (cache.has(url)) return cache.get(url);
  const promise = fetch(url).then((res) => {
    if (!res.ok) throw new Error(`Nie udało się wczytać pliku ${url} (${res.status})`);
    return res.json();
  });
  cache.set(url, promise);
  try {
    return await promise;
  } catch (e) {
    cache.delete(url); // pozwól spróbować ponownie
    throw e;
  }
}

/** Lista wszystkich przedmiotów (także tych oznaczonych „wkrótce”). */
export async function loadSubjects() {
  return (await getJSON('data/subjects.json')).subjects;
}

/**
 * Lekcja powtórkowa jednego działu: plik <folder przedmiotu>/lekcje/<id działu>.json.
 * Zwraca null, jeśli dział nie ma jeszcze lekcji.
 */
export async function loadLesson(subject, topicId) {
  try {
    return await getJSON(`${subject.folder}/lekcje/${topicId}.json`);
  } catch {
    return null;
  }
}

/** Wszystkie lekcje przedmiotu w kolejności działów (pomija działy bez lekcji). */
export async function loadLessons(subject, topics) {
  const list = await Promise.all(topics.map((t) => loadLesson(subject, t.id)));
  return list.filter(Boolean);
}

/**
 * Wszystko o jednym przedmiocie:
 * { subject, topics, tasks, tests, taskById: Map, topicById: Map }
 */
export async function loadSubject(subjectId) {
  const subjects = await loadSubjects();
  const subject = subjects.find((s) => s.id === subjectId);
  if (!subject || !subject.available) throw new Error('Ten przedmiot nie jest jeszcze dostępny.');
  const [t, k, s] = await Promise.all([
    getJSON(`${subject.folder}/topics.json`),
    getJSON(`${subject.folder}/tasks.json`),
    getJSON(`${subject.folder}/tests.json`),
  ]);
  return {
    subject,
    topics: t.topics,
    tasks: k.tasks,
    tests: s.tests,
    taskById: new Map(k.tasks.map((x) => [x.id, x])),
    topicById: new Map(t.topics.map((x) => [x.id, x])),
  };
}
