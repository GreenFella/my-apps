import { countries } from './countries.js';
import { regions, matches } from './map-regions.js';
import { start, submit, advance, missed } from './map-model.js';
import { mountMap } from './map-view.js';
export { valid } from './map-model.js';

const paths = {
  back: 'm14 5-7 7 7 7',
  open: 'm9 5 7 7-7 7',
  next: 'M4 12h16m-7-7 7 7-7 7',
  retry: 'M3 5v6h6M3 11a9 9 0 1 1 2 7',
  check: 'm5 12 4 4L19 6',
  options: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  pen: 'M4 16 17 3l4 4-13 13-5 1zM14 6l4 4',
  expand: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  skip: 'm6 6 7 6-7 6M18 6v12',
};
const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
  stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
const modes = `<div role="group" aria-label="How to answer" class="mq-modes">
  <button class="ghost" data-mode="choice">${icon('options')}Multiple choice</button>
  <button class="ghost" data-mode="type">${icon('pen')}Type a name</button>
</div>`;
const scene = id => `<svg class="mq-scene" aria-hidden="true"><use href="./assets/map-scenes.svg#${id}"/></svg>`;
const mapPanel = `
  <div class="mq-map">
    <canvas role="img" aria-label="Map with the mystery country highlighted in orange and marked by a pin"></canvas>
    <div class="mq-controls">
      <button class="ghost">${icon('expand')}<span>Region</span></button>
      <button class="ghost" aria-label="Zoom out">${icon('minus')}</button>
      <button class="ghost" aria-label="Zoom in">${icon('plus')}</button>
    </div>
    <div class="mq-loading" role="status">Loading map…</div>
  </div>`;

export function mount(root, { read, write }) {
  let state = read() ?? { version: 1, mode: 'choice', rounds: {} };
  let unmountMap;
  const app = document.createElement('div');
  app.className = 'mq';
  root.append(app);
  const find = selector => app.querySelector(selector);
  const focus = el => el.focus({ preventScroll: true });

  function save(next) {
    if (!write(next)) return false;
    state = next;
    return true;
  }

  function screen(markup) {
    unmountMap?.();
    unmountMap = null;
    app.innerHTML = markup;
    root.closest('dialog').scrollTop = 0;
  }

  function menu(previous) {
    screen(`${modes}
      <div class="mq-row mq-heading"><h3>Choose a region</h3><small></small></div>
      <div class="mq-regions"></div>`);
    const buttons = app.querySelectorAll('[data-mode]');
    const setMode = () => {
      for (const button of buttons) button.setAttribute('aria-pressed', button.dataset.mode === state.mode);
    };
    setMode();
    for (const button of buttons) {
      button.onclick = () => {
        if (save({ ...state, mode: button.dataset.mode })) setMode();
      };
    }
    find('.mq-heading small').textContent = Object.keys(countries).length + ' countries';
    for (const region of regions) {
      const { id, name, codes } = region;
      const round = state.rounds[id];
      const button = document.createElement('button');
      button.className = 'ghost mq-region';
      button.innerHTML = `${scene(id)}<span><strong></strong><small></small></span>${icon('open')}`;
      button.querySelector('strong').textContent = name;
      let status = codes.length + ' countries';
      if (round) {
        const { order, choices, answers, best } = round;
        const retry = order.length < codes.length;
        status = choices.length
          ? (retry ? 'Retry' : 'Resume') + ' · ' + answers.length + ' of ' + order.length + ' answered'
          : 'Best ' + best + ' of ' + codes.length + ' · Results';
        if (choices.length) button.classList.add('mq-active');
      }
      button.querySelector('small').textContent = status;
      button.onclick = () => {
        if (state.rounds[id] || save(start(state, id))) play(region);
      };
      find('.mq-regions').append(button);
      if (previous === region) focus(button);
    }
  }

  function play(region) {
    const { id, name } = region;
    const round = state.rounds[id];
    const { order, answers, choices, revealed } = round;
    if (!choices.length) return results(region);
    const index = answers.length - Number(revealed);
    const code = order[index];
    screen(`
      <div class="mq-row mq-bar">
        <button class="ghost mq-back">${icon('back')}<span></span></button>
        <span class="mq-position"></span>
        <span class="mq-score" role="img">${icon('check')}<span></span></span>
      </div>
      <progress aria-label="Countries answered"></progress>
      ${mapPanel}
      <div class="mq-bottom"></div>`);
    find('.mq-back').onclick = () => menu(region);
    find('.mq-back span').textContent = name;
    find('.mq-back').setAttribute('aria-label', name + ', back to regions');
    find('.mq-position').textContent = (index + 1) + ' / ' + order.length;
    find('progress').max = order.length;
    unmountMap = mountMap(find('.mq-map'), id, code);
    const bottom = find('.mq-bottom');

    function score() {
      const current = state.rounds[id];
      const count = current.answers.length - missed(current).length;
      find('progress').value = current.answers.length;
      find('.mq-score span').textContent = count;
      find('.mq-score').setAttribute('aria-label', count + ' correct');
    }
    score();

    function reveal() {
      const guess = state.rounds[id].answers[index];
      const correct = matches(code, guess);
      score();
      bottom.innerHTML = `
        <div class="mq-feedback" role="status">
          <svg aria-hidden="true"><use/></svg>
          <div><small></small><strong></strong><span></span></div>
        </div>
        <button class="mq-next"><span></span>${icon('next')}</button>`;
      const feedback = find('.mq-feedback');
      if (!correct) feedback.classList.add('mq-miss');
      feedback.querySelector('use').setAttribute('href', './assets/countries.svg#' + code);
      feedback.querySelector('small').textContent = correct ? 'Correct!' : guess ? 'Not quite' : 'Skipped';
      feedback.querySelector('strong').textContent = countries[code];
      if (guess && !correct) feedback.querySelector('span').textContent = 'Your guess: ' + guess;
      find('canvas').setAttribute('aria-label', 'Map highlighting ' + countries[code]);
      const next = find('.mq-next');
      next.querySelector('span').textContent = index + 1 === order.length ? 'See results' : 'Next country';
      next.onclick = () => {
        if (save(advance(state, id))) play(region);
      };
      focus(next);
    }
    if (revealed) return reveal();

    function answer(guess) {
      if (save(submit(state, id, guess))) reveal();
    }
    bottom.innerHTML = `
      <div class="mq-row mq-prompt">
        <h3 tabindex="-1">Which country is this?</h3>
        <button class="ghost mq-skip">Skip ${icon('skip')}</button>
      </div>`;
    find('.mq-skip').onclick = () => answer('');
    if (state.mode === 'choice') {
      const options = document.createElement('div');
      options.className = 'mq-choices';
      for (const choice of choices) {
        const button = document.createElement('button');
        button.className = 'ghost';
        button.textContent = countries[choice];
        button.onclick = () => answer(choice);
        options.append(button);
      }
      bottom.append(options);
    } else {
      const form = document.createElement('form');
      form.innerHTML = `<input type="text" aria-label="Country name" placeholder="Country name"
        enterkeyhint="go" spellcheck="false" autocomplete="off" autocorrect="off" maxlength="80">
        <button>Check</button>`;
      const input = form.querySelector('input');
      const check = form.querySelector('button');
      input.value = round.draft;
      check.disabled = !input.value.trim();
      input.oninput = () => {
        check.disabled = !input.value.trim();
        const draft = { ...state.rounds[id], draft: input.value };
        save({ ...state, rounds: { ...state.rounds, [id]: draft } });
      };
      form.onsubmit = event => {
        event.preventDefault();
        if (input.value.trim()) answer(input.value.trim());
      };
      bottom.append(form);
    }
    focus(find('.mq-prompt h3'));
  }

  function results(region) {
    const { id, name, codes } = region;
    const round = state.rounds[id];
    const mistakes = missed(round);
    const total = round.order.length;
    screen(`
      <div class="mq-results">
        ${scene(id)}
        <h3 tabindex="-1"></h3>
        <strong></strong>
        <small></small>
      </div>
      <div class="mq-again">
        <button class="mq-retry">${icon('retry')}<span></span></button>
        <button class="secondary">Play full region again</button>
        <button class="ghost">${icon('back')}Choose a region</button>
      </div>`);
    const heading = find('.mq-results h3');
    heading.textContent = name + (total === codes.length ? ' complete' : ' retry complete');
    focus(heading);
    find('.mq-results strong').textContent = (total - mistakes.length) + ' of ' + total + ' correct';
    find('.mq-results small').textContent = 'Regional best · ' + round.best + ' of ' + codes.length;
    const restart = pool => {
      if (save(start(state, id, pool))) play(region);
    };
    const retry = find('.mq-retry');
    retry.hidden = !mistakes.length;
    retry.querySelector('span').textContent = 'Retry missed (' + mistakes.length + ')';
    retry.onclick = () => restart(mistakes);
    const again = find('.mq-again .secondary');
    if (!mistakes.length) again.classList.remove('secondary');
    again.onclick = () => restart(codes);
    find('.mq-again .ghost').onclick = () => menu(region);
  }

  menu();
  return () => unmountMap?.();
}
