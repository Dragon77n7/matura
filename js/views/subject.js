// Strona matematyki podzielona na trzy zakładki: Działy, Testy i Historia. Każda ma własny adres, więc „Wstecz” działa.
import { GROUPS, TOPIC_ICON, MASTERY_PERCENT, MASTERY_TASKS } from '../config.js';
import { loadSubject } from '../core/data.js';
import { getAttempts, getReadLessons, getDrafts } from '../core/storage.js';
import { topicStates, bestScore, STATUS } from '../core/progress.js';
import { esc, formatDate, plural, $$ } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { crumbs, LINKS } from '../ui/nav.js';

/** Przełącznik zakładek u góry strony. */
function tabs(active) {
  const list = [['dzialy', 'Działy', LINKS.learn], ['testy', 'Testy', LINKS.tests], ['historia', 'Historia', LINKS.history]];
  return `<nav class="tabs" aria-label="Części strony">${list.map(([id, label, href]) =>
    `<a href="${href}" ${id === active ? 'class="is-active" aria-current="page"' : ''}>${label}</a>`).join('')}</nav>`;
}

/** Cienki pasek postępu. name – opis dla czytników ekranu. */
const progressBar = (percent, name) => `<span class="progress" role="progressbar" aria-label="${esc(name)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}">
  <span class="progress__fill" style="width:${percent}%"></span></span>`;

// ---------------------------------------------------------------- Działy

const openGroups = new Map(); // które grupy są rozwinięte (pamiętane do zamknięcia strony)

function topicHTML(s) {
  const id = `dzial-${esc(s.topic.id)}`;
  return `<li class="topic" data-topic="${esc(s.topic.id)}">
    <span class="tile" aria-hidden="true">${icon(TOPIC_ICON[s.topic.id])}</span>
    <div class="topic__main">
      <h3 id="${id}">${esc(s.topic.name)}</h3>
      <div class="topic__progress">${progressBar(s.percent, `Postęp: ${s.topic.name}`)}<span class="topic__percent">${s.percent}%</span></div>
    </div>
    <div class="topic__actions">
      <span class="status status--${s.status}">${STATUS[s.status]}</span>
      <a class="topic__other" href="${esc(s.other.href)}" aria-describedby="${id}">${s.other.label}</a>
      <a class="btn btn--small ${s.mastered && !s.due ? 'btn--ghost' : ''}" href="${esc(s.main.href)}" aria-describedby="${id}">${s.main.label}</a>
    </div>
  </li>`;
}

export async function topicsView({ subject: subjectId }, root) {
  const data = await loadSubject(subjectId);
  const states = topicStates({ ...data, subjectId, attempts: getAttempts(subjectId), read: getReadLessons(subjectId) });
  const byId = new Map(states.map((s) => [s.topic.id, s]));

  // Na telefonie rozwijamy na początku tylko grupę, w której jest co robić, a na szerokim ekranie wszystkie.
  const wide = window.matchMedia('(min-width: 820px)').matches;
  const current = GROUPS.find((g) => g.topics.some((id) => byId.get(id).due))
    || GROUPS.find((g) => g.topics.some((id) => byId.get(id).status === 'progress')) || GROUPS[0];
  const isOpen = (g) => openGroups.get(g.id) ?? (wide || g === current);

  root.innerHTML = `
    ${crumbs(['Nauka'])}
    <h1>Nauka według działów</h1>
    ${tabs('dzialy')}
    <div class="groups">${GROUPS.map((g) => {
      const list = g.topics.map((id) => byId.get(id));
      const done = list.filter((s) => s.mastered).length;
      const percent = Math.round(list.reduce((sum, s) => sum + s.percent, 0) / list.length);
      return `<details class="card group group--${g.color}" data-group-id="${g.id}" ${isOpen(g) ? 'open' : ''}>
        <summary>
          <span class="tile tile--big" aria-hidden="true">${icon(g.icon)}</span>
          <span class="group__text"><span class="group__name">${esc(g.name)}</span>
            <span class="group__count">${done}/${list.length} ${plural(list.length, 'dział opanowany', 'działy opanowane', 'działów opanowanych')}</span></span>
          ${icon('down', 'group__arrow')}
          ${progressBar(percent, `Postęp w grupie: ${g.name}`)}
        </summary>
        <ul class="topics">${list.map(topicHTML).join('')}</ul>
      </details>`;
    }).join('')}</div>
    <p class="muted small legend">Dział jest opanowany od ${MASTERY_PERCENT}%. Liczą się ostatnie odpowiedzi z co najmniej ${MASTERY_TASKS} zadań.</p>`;

  for (const el of $$('.group', root)) el.addEventListener('toggle', () => openGroups.set(el.dataset.groupId, el.open));
}

// ---------------------------------------------------------------- Testy

export async function testsView({ subject: subjectId }, root) {
  const data = await loadSubject(subjectId);
  const attempts = getAttempts(subjectId);
  const drafts = getDrafts(subjectId);

  const rows = data.tests.map((t) => {
    const best = bestScore(attempts, t.id);
    const n = t.taskIds.length;
    const diagnostic = t.type === 'diagnostic';
    const [label, ghost] = drafts[t.id] ? ['Dokończ', false] : best !== null ? ['Powtórz', true] : ['Rozpocznij', false];
    const id = `test-${esc(t.id)}`;
    return `<li class="card row-card test-row">
      <span class="tile" aria-hidden="true">${icon(diagnostic ? 'target' : 'test')}</span>
      <div class="row-card__main">
        <h2 id="${id}">${esc(diagnostic ? 'Test diagnozujący' : t.name)}</h2>
        <p class="meta"><span>${icon('clock')}${t.timeLimitMinutes ? `${t.timeLimitMinutes} min` : 'bez limitu'}</span>
          <span>${n} ${plural(n, 'zadanie', 'zadania', 'zadań')}</span>
          ${best !== null ? `<span class="test-row__best">Najlepszy wynik: <b>${best}%</b></span>` : ''}</p>
      </div>
      <a class="btn btn--small ${ghost ? 'btn--ghost' : ''}" href="#/test/${esc(subjectId)}/${esc(t.id)}" aria-describedby="${id}">${label}</a>
    </li>`;
  }).join('');

  root.innerHTML = `
    ${crumbs(['Testy'])}
    <h1>Testy i próbne matury</h1>
    ${tabs('testy')}
    <ul class="rows">${rows}</ul>
    <h2>Więcej arkuszy</h2>
    <a class="card row-card" href="${LINKS.cke}">
      <span class="tile" aria-hidden="true">${icon('file')}</span>
      <span class="row-card__main"><b>Arkusze CKE</b><span class="muted small">Prawdziwe matury z poprzednich lat i zasady oceniania</span></span>
      ${icon('right')}
    </a>`;
}

// ---------------------------------------------------------------- Historia

export async function historyView({ subject: subjectId }, root) {
  const tests = getAttempts(subjectId).filter((a) => a.mode === 'test' && a.finishedAt).sort((a, b) => b.finishedAt - a.finishedAt);
  root.innerHTML = `
    ${crumbs(['Testy', LINKS.tests], ['Historia'])}
    <h1>Historia testów</h1>
    ${tabs('historia')}
    ${tests.length ? `<ul class="rows">${tests.map((a) => `<li><a class="card row-card" href="#/wynik/${esc(a.id)}">
        <span class="score-dot ${a.passed ? 'score-dot--ok' : 'score-dot--bad'}">${a.percent}%</span>
        <span class="row-card__main"><b>${esc((a.testName || 'Test').split(' – ')[0])}</b>
          <span class="muted small">${esc(formatDate(a.finishedAt))} · ${a.score}/${a.max} pkt · ${a.passed ? 'zdane' : 'poniżej progu'}</span></span>
        ${icon('right')}</a></li>`).join('')}</ul>`
      : `<section class="card empty"><span class="tile tile--big" aria-hidden="true">${icon('chart')}</span>
        <h2>Tu pojawią się Twoje wyniki</h2><p class="muted">Po każdym teście znajdziesz tu wynik, analizę i plan nauki.</p>
        <a class="btn" href="${LINKS.tests}">Wybierz test</a></section>`}`;
}
