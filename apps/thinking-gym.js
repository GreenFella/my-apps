import {
  answer, finished, forDay, levels, localDay, practice, questions, shuffle, skills, streaks,
} from './gym-model.js';
export { valid } from './gym-model.js';

const shapes = {
  detective: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6M7 10a3 3 0 0 1 3-3',
  argument: 'M5 3h14q2 0 2 2v10q0 2-2 2h-7l-6 4v-4H5q-2 0-2-2V5q0-2 2-2ZM8 8h8m-8 4h5',
  probability: 'M6 3h12q3 0 3 3v12q0 3-3 3H6q-3 0-3-3V6q0-3 3-3Zm2 5h.3m7.4 0h.3m-4.2 4h.4M8 16h.3m7.4 0h.3',
  statistics: 'M3 21V11h4v10Zm7 0V3h4v18Zm7 0V7h4v14Z',
  logic: 'M3 5h5a3 3 0 1 1 6 0h5v5a3 3 0 1 1 0 6v5h-5a3 3 0 1 0-6 0H3v-5a3 3 0 0 0 0-6Z',
  mixed: 'm12 2 10 6-10 6L2 8Zm-10 11 10 6 10-6M2 17l10 6 10-6',
  flame: 'M12 22C2 22 2 12 6 7q0 3 3 4 5-5 3-10c7 4 12 21 0 21Z',
  check: 'm5 12 4 4L19 6',
  again: 'M3 5v6h6M3 11a9 9 0 1 1 2 7',
  cross: 'm6 6 12 12M6 18 18 6',
  arrow: 'M4 12h15m-6-6 6 6-6 6',
  back: 'M20 12H5m6-6-6 6 6 6',
  right: 'm9 6 6 6-6 6',
};
const names = { mixed: 'Mixed practice', ...Object.fromEntries(skills.map(s => [s.key, s.name])) };
const tabs = { today: 'Today', practice: 'Practice', review: 'Review', stats: 'Stats' };
const score = round => round.answers.filter(a => a === 0).length;
const done = round => round.answers.filter(a => a !== null).length;
const percent = (right, total) => total ? Math.round(100 * right / total) + '%' : '—';

function el(tag, cls, ...children) {
  const node = document.createElement(tag);
  node.className = cls;
  node.append(...children);
  return node;
}

// Keep the question banks plain text. Give paragraphs and clues their own
// structure so wrapped lines stay together and screen readers announce lists.
function passage(text) {
  const parts = text.split('\n\n').map(block => {
    if (!block.startsWith('• ')) return el('p', '', block);
    return el('ul', '', ...block.split('\n').map(line => el('li', '', line.slice(2))));
  });
  return el('div', 'tg-passage', ...parts);
}

function icon(key) {
  const span = el('span', 'tg-icon tg-' + key);
  span.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="' + shapes[key] + '"/></svg>';
  return span;
}

function button(cls, action, ...children) {
  const node = el('button', cls, ...children);
  node.type = 'button';
  node.onclick = action;
  return node;
}

function meter(label, value, max) {
  const bar = el('progress', '');
  bar.setAttribute('aria-label', label);
  bar.max = max || 1;
  bar.value = value;
  return bar;
}

function row(skill, title, subtitle, action, level, choice) {
  const item = button('ghost tg-row', action, icon(skill),
    el('span', 'tg-label', el('strong', '', title), el('small', '', subtitle)));
  if (level) item.append(el('span', 'tg-level', levels[level]));
  if (choice == null) item.append(icon('right'));
  else {
    const mark = icon(choice === 0 ? 'check' : 'cross');
    mark.setAttribute('role', 'img');
    mark.setAttribute('aria-label', choice === 0 ? 'Correct' : 'Incorrect');
    item.append(mark);
  }
  return item;
}

function chart({ base, unit, bars }) {
  const figure = el('figure', 'tg-chart');
  const max = Math.max(...bars.map(([, n]) => n));
  for (const [label, n] of bars) {
    figure.append(el('div', '', label, meter(label, n - base, max - base), el('b', '', n + unit)));
  }
  figure.append(el('figcaption', '', 'Axis starts at ' + base + unit));
  return figure;
}

export function mount(root, { read, write }) {
  let state = forDay(read(), localDay());
  let level = state.practice?.level ?? 0;
  let mode = 'today';
  const app = el('div', 'tg');
  const nav = el('div', 'tg-tabs');
  nav.setAttribute('role', 'group');
  nav.setAttribute('aria-label', 'Gym modes');
  for (const [key, name] of Object.entries(tabs)) {
    const tab = button('ghost', () => show(key), name);
    tab.dataset.mode = key;
    nav.append(tab);
  }
  const page = el('div', 'tg-page');
  app.append(nav, page);
  root.append(app);

  function save(next) {
    if (!write(next)) return false;
    state = next;
    return true;
  }

  function top() {
    root.closest('dialog').scrollTop = 0;
  }

  function show(key) {
    mode = key;
    state = forDay(state, localDay());
    nav.hidden = false;
    for (const tab of nav.children) tab.setAttribute('aria-pressed', tab.dataset.mode === key);
    page.replaceChildren();
    if (key === 'today') daily();
    if (key === 'practice') training();
    if (key === 'review') review();
    if (key === 'stats') stats();
    top();
  }

  function daily() {
    const round = state.today;
    const complete = finished(round);
    const date = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
    const banner = el('div', 'tg-hero', el('div', 'tg-date', date),
      el('h3', '', complete ? 'Workout done' : 'Daily workout'),
      el('p', '', complete ? score(round) + ' of 5 correct' : done(round) ? done(round) + ' of 5 complete' : '5 challenges · 5–10 min'));
    if (complete) {
      banner.append(button('tg-primary', () => show('practice'), 'Practice more', icon('arrow')));
    } else {
      banner.append(button('tg-primary', () => play(round.ids[round.answers.indexOf(null)]),
        done(round) ? 'Continue' : 'Start workout', icon('arrow')));
    }
    page.append(banner, el('div', 'tg-heading', el('h3', '', complete ? 'Your results' : 'Today’s challenges'),
      el('span', 'tg-streak', icon('flame'), streaks(state).current + '-day streak')));
    page.append(rounds(round));
  }

  function rounds(round) {
    const list = el('div', 'tg-list');
    for (const [i, id] of round.ids.entries()) {
      const q = questions.get(id);
      list.append(row(q.skill, names[q.skill], q.title, () => play(id), q.level, round.answers[i]));
    }
    return list;
  }

  function training() {
    const round = state.practice;
    if (round) {
      const complete = finished(round);
      const caption = names[round.skill] + ' · ' + (round.level ? levels[round.level] : 'All levels');
      const info = el('div', 'tg-summary', el('small', '', caption),
        el('h3', '', complete ? score(round) + ' of 5 correct' : done(round) + ' of 5 complete'));
      if (!complete) {
        info.append(button('tg-primary', () => play(round.ids[round.answers.indexOf(null)]), 'Resume practice', icon('arrow')));
      }
      page.append(info);
      const details = el('details', 'tg-details', el('summary', '', complete ? 'See results' : 'View set'));
      details.append(rounds(round));
      page.append(details);
    }
    page.append(el('h3', '', round ? 'Start a new set' : 'Practice a skill'),
      el('p', 'tg-note', 'Choose a difficulty, then pick a skill for five questions.'));
    const filters = el('div', 'tg-tabs');
    filters.setAttribute('role', 'group');
    filters.setAttribute('aria-label', 'Difficulty');
    function select(value) {
      level = value;
      for (const [i, btn] of Array.from(filters.children).entries()) btn.setAttribute('aria-pressed', i === level);
    }
    levels.forEach((name, i) => filters.append(button('ghost', () => select(i), name)));
    select(level);
    const list = el('div', 'tg-list');
    for (const [key, name] of Object.entries(names)) {
      const { total = 0, right } = state.scores[key] ?? {};
      const subtitle = key === 'mixed' ? 'One from each skill' :
        total ? right + ' of ' + total + ' correct' : 'No attempts yet';
      list.append(row(key, name, subtitle, () => {
        if (round && !finished(round) && !confirm('Replace your unfinished practice set? Your scores and missed questions will stay.')) return;
        if (save(practice(state, key, level))) play(state.practice.ids[0]);
      }));
    }
    page.append(filters, list);
  }

  function review() {
    const count = state.missed.length;
    const intro = el('div', 'tg-summary', icon(count ? 'again' : 'check'),
      el('h3', '', count ? count + ' missed ' + (count === 1 ? 'question' : 'questions') : 'All caught up'),
      el('p', 'tg-note', count ? 'Get a question right to clear it. Retries keep your original score.' :
        'Questions you miss in a workout or practice will appear here.'));
    if (count) {
      intro.append(button('tg-primary', () => play(state.missed[0]), 'Retry missed', icon('arrow')));
    } else {
      intro.append(button('tg-primary', () => show('practice'), 'Go to practice', icon('arrow')));
    }
    page.append(intro);
    if (!count) return;
    const list = el('div', 'tg-list');
    for (const id of state.missed) {
      const q = questions.get(id);
      list.append(row(q.skill, q.title, names[q.skill], () => play(id), q.level));
    }
    page.append(list);
  }

  function stats() {
    const { current, best } = streaks(state);
    const scores = skills.map(s => state.scores[s.key]);
    const overall = percent(scores.reduce((n, s) => n + s.right, 0), scores.reduce((n, s) => n + s.total, 0));
    const grid = el('div', 'tg-grid');
    for (const [value, label] of [[current + (current === 1 ? ' day' : ' days'), 'Current streak'],
      [best + (best === 1 ? ' day' : ' days'), 'Best streak'], [String(state.days.length), 'Workouts done'], [overall, 'Accuracy']]) {
      grid.append(el('div', '', el('strong', '', value), label));
    }
    page.append(grid, el('h3', '', 'Accuracy by skill'), el('p', 'tg-note', 'Daily workouts and practice. Review attempts are excluded.'));
    const list = el('div', 'tg-list');
    for (const { key, name } of skills) {
      const { total, right } = state.scores[key];
      list.append(el('div', 'tg-row', icon(key), el('div', 'tg-label',
        el('strong', '', name), meter(name, right, total), el('small', '', right + ' of ' + total + ' correct')),
        el('strong', '', percent(right, total))));
    }
    page.append(list, el('p', 'tg-note', state.recent.length + ' of ' + questions.size + ' challenges tried'));
  }

  function play(id) {
    const q = questions.get(id);
    const retry = mode === 'review';
    const round = state[mode];
    const index = retry ? -1 : round.ids.indexOf(id);
    const saved = retry ? null : round.answers[index];
    const back = () => show(mode);
    nav.hidden = true;
    const head = el('div', 'tg-head', button('ghost', back, icon('back'), tabs[mode]),
      el('span', '', retry ? state.missed.length + ' to review' : 'Question ' + (index + 1) + ' of 5'));
    const title = el('h3', '', q.title);
    title.tabIndex = -1;
    const card = el('div', 'tg-card tg-' + q.skill,
      el('div', 'tg-meta', icon(q.skill), names[q.skill], el('span', 'tg-level', levels[q.level])),
      title, passage(q.prompt));
    if (q.chart) card.append(chart(q.chart));
    card.append(el('strong', '', q.ask));
    const choices = el('div', 'tg-choices');
    const buttons = [];
    for (const [position, choice] of shuffle(q.choices.keys()).entries()) {
      const letter = el('span', '', 'ABCD'[position]);
      letter.setAttribute('aria-hidden', 'true');
      const btn = button('ghost', () => {
        if (save(answer(state, mode, id, choice))) reveal(choice);
      }, letter, q.choices[choice]);
      buttons[choice] = btn;
      choices.append(btn);
    }
    page.replaceChildren(head, card, choices);
    top();
    title.focus({ preventScroll: true });
    if (saved !== null) reveal(saved);

    function reveal(choice) {
      for (const [i, btn] of buttons.entries()) {
        btn.disabled = true;
        if (!i || i === choice) {
          btn.classList.add(i ? 'tg-wrong' : 'tg-correct');
          btn.firstChild.replaceWith(icon(i ? 'cross' : 'check'));
        }
      }
      const result = el('div', 'tg-result', el('strong', '', choice === 0 ? 'Correct!' : 'Correct answer'),
        passage(q.why));
      if (choice !== 0) result.firstChild.after(el('div', 'tg-solution', q.choices[0]));
      result.tabIndex = -1;
      let next = button('tg-primary', back, 'Back to ' + tabs[mode]);
      if (retry && state.missed.some(other => other !== id)) {
        next = button('tg-primary', () => play(state.missed[0]), 'Next review', icon('arrow'));
      } else if (!retry && !finished(state[mode])) {
        const { ids, answers } = state[mode];
        const after = answers.indexOf(null, index + 1);
        const nextId = ids[after < 0 ? answers.indexOf(null) : after];
        next = button('tg-primary', () => play(nextId), 'Next challenge', icon('arrow'));
      } else if (!retry && saved === null) {
        next = button('tg-primary', back, 'See results', icon('arrow'));
      }
      const footer = el('div', 'tg-footer', result, next);
      page.append(footer);
      if (saved === null) {
        result.focus({ preventScroll: true });
        const dialog = root.closest('dialog');
        const space = dialog.clientHeight - dialog.querySelector('header').offsetHeight;
        footer.scrollIntoView({ block: footer.offsetHeight > space ? 'start' : 'nearest' });
      }
    }
  }

  // An open challenge stays answerable across midnight. Refresh the date
  // on return to the dashboard, including after the device wakes.
  function refresh() {
    if (!nav.hidden && state.today.day !== localDay()) show(mode);
  }
  show(mode);
  const timer = setInterval(refresh, 60000);
  document.addEventListener('visibilitychange', refresh);
  return () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', refresh);
  };
}
