import { riddles } from './riddle-bank.js';
import { current, favorite, forDay, grade, localDay, perDay, practice, streaks } from './riddle-model.js';
export { valid } from './riddle-model.js';

const paths = {
  star: 'M12 2 15 8.6 22 9.4 16.9 14.4 18.2 21.6 12 18.2 5.8 21.6 7.1 14.4 2 9.4 9 8.6Z',
  bulb: 'M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9ZM10 21h4M12 17v-6m-2-2 2 2 2-2',
  check: 'm5 12 4 4L19 6',
  missed: 'M3 5v6h6M3 11a9 9 0 1 1 2 7',
  flame: 'M12 22c-6 0-9-5-7.5-10L7 7c0 3 2 4 2 4 3-3 4-6 3-9 5 3 8 9 8 12 0 4-3 8-8 8Z',
  next: 'M4 12h15m-6-6 6 6-6 6',
};
const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;

export function mount(root, { read, write }) {
  let state = forDay(read(), localDay());
  let mode = 'today';
  let retry = { hints: 0, revealed: false };
  const app = document.createElement('div');
  app.className = 'rd';
  app.innerHTML = `
    <div class="rd-tabs" role="group" aria-label="Riddle modes">
      <button class="ghost" data-mode="today">Today</button>
      <button class="ghost" data-mode="practice">Practice</button>
      <button class="ghost" data-mode="library">Library</button>
      <button class="ghost" data-mode="stats">Stats</button>
    </div>
    <div class="rd-page"></div>`;
  root.append(app);
  const find = selector => app.querySelector(selector);
  const page = find('.rd-page');
  const tabs = app.querySelectorAll('[data-mode]');

  function save(next) {
    if (!write(next)) return false;
    state = next;
    return true;
  }

  function navigate(next) {
    if (next === 'practice' && !state.practice && !save(practice(state))) return;
    if (next === 'retry') retry = { hints: 0, revealed: false };
    mode = next;
    render();
  }

  for (const tab of tabs) tab.onclick = () => navigate(tab.dataset.mode);

  function render() {
    for (const tab of tabs) {
      tab.setAttribute('aria-pressed', tab.dataset.mode === (mode === 'retry' ? 'library' : mode));
    }
    root.closest('dialog').scrollTop = 0;
    if (mode === 'stats') return statistics();
    if (mode === 'library') return library();
    if (mode === 'today' && state.today.results.length === perDay) return complete();
    card();
  }

  function card() {
    const id = current(state, mode);
    const [question, answer, ...hints] = riddles[id];
    const progress = mode === 'retry' ? retry : state[mode];
    const { hints: used, revealed } = progress;
    const daily = mode === 'today';
    const position = state.today.results.length;
    const eyebrow = daily ? 'Riddle ' + (position + 1) + ' of ' + perDay :
      mode === 'retry' ? 'Retry · ' + state.missed.length + ' left' : 'Practice';
    page.innerHTML = `
      <div class="rd-card">
        <div class="rd-row">
          <strong>${eyebrow}</strong>
          <button class="ghost rd-star" aria-label="Favorite riddle">${icon('star')}</button>
        </div>
        <p class="rd-question" aria-live="polite"></p>
        <div class="rd-reveal" aria-live="polite"></div>
      </div>
      <div class="rd-actions"></div>
      <div class="rd-foot"></div>`;
    find('.rd-question').textContent = question;
    const star = find('.rd-star');
    star.setAttribute('aria-pressed', state.favorites.includes(id));
    star.onclick = () => {
      if (save(favorite(state, id))) star.setAttribute('aria-pressed', state.favorites.includes(id));
    };

    const foot = find('.rd-foot');
    if (daily) {
      const streak = streaks(state).current;
      foot.innerHTML = `<span>${icon('flame')}${streak}-day streak</span><span class="rd-dots" aria-hidden="true"></span>`;
      for (let i = 0; i < perDay; i++) {
        const dot = document.createElement('i');
        dot.className = i === position ? 'current' : i < position ? 'done' : '';
        find('.rd-dots').append(dot);
      }
    } else if (mode === 'retry') {
      foot.textContent = 'Correct answers leave the missed list.';
    } else {
      foot.textContent = state.recent.length + ' of ' + riddles.length + ' riddles tried';
    }

    const reveal = find('.rd-reveal');
    const actions = find('.rd-actions');
    function detail(label, text) {
      const line = document.createElement('p');
      const title = document.createElement('b');
      title.textContent = label;
      line.append(title, ' ', text);
      reveal.append(line);
    }

    function show(changes) {
      if (mode === 'retry') retry = { ...retry, ...changes };
      else if (!save({ ...state, [mode]: { ...progress, ...changes } })) return;
      card();
      const focus = changes.revealed ? find('.rd-right') : find('.rd-hint:enabled') || find('.rd-show');
      focus.focus({ preventScroll: true });
      focus.scrollIntoView({ block: 'nearest' });
    }

    if (!revealed) {
      for (let i = 0; i < used; i++) detail('Hint ' + (i + 1), hints[i]);
      actions.innerHTML = `
        <button class="secondary rd-hint">${icon('bulb')}${used === 0 ? 'Hint' : used === 1 ? 'Hint 2' : '2 hints'}</button>
        <button class="rd-show">Show answer</button>`;
      find('.rd-hint').disabled = used === 2;
      find('.rd-hint').onclick = () => show({ hints: used + 1 });
      find('.rd-show').onclick = () => show({ revealed: true });
      return;
    }

    detail('Answer', answer);
    actions.innerHTML = `
      <button class="secondary rd-wrong">${icon('missed')} Missed it</button>
      <button class="rd-right">${icon('check')} Got it</button>`;
    function score(right) {
      if (checkDate() || !save(grade(state, mode, right))) return;
      if (mode === 'retry') {
        retry = { hints: 0, revealed: false };
        if (!state.missed.length) mode = 'library';
      }
      render();
      find('.rd-show, .rd-more')?.focus({ preventScroll: true });
    }
    find('.rd-wrong').onclick = () => score(false);
    find('.rd-right').onclick = () => score(true);
  }

  function complete() {
    const correct = state.today.results.filter(Boolean).length;
    page.innerHTML = `
      <div class="rd-card rd-complete">
        ${icon('check')}
        <h3>Daily challenge complete</h3>
        <p>${correct} of ${perDay} correct · ${streaks(state).current}-day streak</p>
      </div>
      <button class="rd-more">Keep practicing ${icon('next')}</button>
      <h3>Today’s answers</h3>`;
    find('.rd-more').onclick = () => navigate('practice');
    for (const id of state.today.ids) archiveItem(id);
  }

  function archiveItem(id) {
    const [question, answer] = riddles[id];
    const details = document.createElement('details');
    details.innerHTML = '<summary></summary><p></p><button class="secondary"></button>';
    details.querySelector('summary').textContent = question;
    details.querySelector('p').textContent = answer;
    const toggle = details.querySelector('button');
    const label = () => state.favorites.includes(id) ? 'Remove from favorites' : 'Add to favorites';
    toggle.textContent = label();
    toggle.onclick = () => {
      if (!save(favorite(state, id))) return;
      if (mode === 'library') library();
      else toggle.textContent = label();
    };
    page.append(details);
  }

  function library() {
    page.innerHTML = `
      <div class="rd-retry rd-row">
        <span><b>Missed riddles</b><small>${state.missed.length ? state.missed.length + ' to revisit' : 'All caught up'}</small></span>
        <button>Retry missed</button>
      </div>
      <h3>Favorites · ${state.favorites.length}</h3>`;
    const button = find('.rd-retry button');
    button.disabled = !state.missed.length;
    button.onclick = () => navigate('retry');
    if (!state.favorites.length) {
      const tip = document.createElement('p');
      tip.className = 'rd-tip';
      tip.textContent = 'Tap the star on a riddle to save it here.';
      page.append(tip);
    }
    for (const id of state.favorites) archiveItem(id);
  }

  function statistics() {
    const { current, longest } = streaks(state);
    const numbers = [
      ['Current streak', current + (current === 1 ? ' day' : ' days')],
      ['Best streak', longest + (longest === 1 ? ' day' : ' days')],
      ['Answers', state.attempts],
      ['Accuracy', state.attempts ? Math.round(100 * state.correct / state.attempts) + '%' : '—'],
    ];
    page.innerHTML = `
      <div class="rd-grid"></div>
      <div class="rd-row"><b>Riddles tried</b><span>${state.recent.length} of ${riddles.length}</span></div>
      <progress aria-label="Riddles tried" max="${riddles.length}" value="${state.recent.length}"></progress>
      <p class="rd-tip">Finish all three daily riddles to build your streak. Accuracy includes practice and retries.</p>`;
    for (const [label, value] of numbers) {
      const tile = document.createElement('div');
      tile.innerHTML = '<small></small><strong></strong>';
      tile.firstChild.textContent = label;
      tile.lastChild.textContent = value;
      find('.rd-grid').append(tile);
    }
  }

  function checkDate() {
    const day = localDay();
    if (day === state.today.day) return false;
    state = forDay(state, day);
    if (mode === 'today' || mode === 'stats') render();
    return mode === 'today';
  }

  render();
  const clock = setInterval(checkDate, 30_000);
  document.addEventListener('visibilitychange', checkDate);
  return () => {
    clearInterval(clock);
    document.removeEventListener('visibilitychange', checkDate);
  };
}
