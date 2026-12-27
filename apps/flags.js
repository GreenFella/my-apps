import { countries, ratios } from './countries.js';
import { answer, codes, section, split, start } from './flag-model.js';
export { valid } from './flag-model.js';

const symbols = {
  back: 'M19 12H5m6-6-6 6 6 6',
  add: 'M12 5v14M5 12h14',
  edit: 'm15 5 4 4m-16 12 5-1L21 7a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L4 16Z',
  forward: 'm9 6 6 6-6 6',
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM2 12h20M12 2q-8 10 0 20 8-10 0-20Z',
  retry: 'M3 5v6h6M3 11a9 9 0 1 1 2 7',
  tick: 'm5 12 4 4L19 6',
};

function icon(name) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="${symbols[name]}"/></svg>`;
}

function flag(code) {
  // The symbol names and dimensions come only from the local country catalog.
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.classList.add('fq-flag');
  svg.style.setProperty('--ratio', ratios[code]);
  svg.setAttribute('aria-hidden', 'true');
  if (code === 'NP') svg.classList.add('fq-cutout');
  const use = document.createElementNS(ns, 'use');
  use.setAttribute('href', './assets/countries.svg#' + code);
  svg.append(use);
  return svg;
}

const normalize = text => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  .replace(/[^a-z0-9]/g, '');
const aliases = {
  US: 'USA United States of America', GB: 'UK Britain Great Britain', AE: 'UAE',
  TR: 'Turkey', CZ: 'Czech Republic', CI: 'Ivory Coast', TL: 'East Timor',
  CV: 'Cape Verde', CD: 'DR Congo DRC', MM: 'Burma', SZ: 'Swaziland', VA: 'Holy See',
};
const searchText = codes.map(code => normalize(countries[code] + ' ' + (aliases[code] || '')));

export function mount(root, { read, write }) {
  let state = read() ?? { version: 1, sections: [] };
  const panel = document.createElement('div');
  panel.className = 'fq';
  root.append(panel);
  const find = selector => panel.querySelector(selector);

  function save(sections, draft = null) {
    const next = { ...state, sections, draft };
    if (!write(next)) return false;
    state = next;
    return true;
  }

  function screen(html) {
    panel.innerHTML = html;
    root.closest('dialog').scrollTop = 0;
    const back = find('.fq-back');
    if (back) back.onclick = library;
  }

  function library() {
    if (!state.sections.length) return create();
    screen(`
      <div class="fq-bar"><h3>My sections</h3>
        <button class="secondary">${icon('add')} New section</button>
      </div>
      <div class="fq-list"></div>`);
    find('button').onclick = create;
    for (const [index, item] of state.sections.entries()) {
      const row = document.createElement('div');
      row.className = 'fq-section';
      row.innerHTML = `
        <button class="ghost fq-play">
          <span class="fq-preview"></span>
          <span><strong></strong><small></small></span>
          ${icon('forward')}
        </button>
        <button class="ghost fq-edit">${icon('edit')}</button>`;
      row.querySelector('.fq-preview').append(...item.flags.slice(0, 3).map(flag));
      row.querySelector('strong').textContent = item.name;
      const left = item.round?.queue.length;
      const count = item.flags.length;
      const details = [count + (count === 1 ? ' flag' : ' flags')];
      if (left) details.push('Resume · ' + left + ' left');
      else if (item.rounds) details.push(item.rounds === 1 ? '1 round' : item.rounds + ' rounds');
      row.querySelector('small').textContent = details.join(' · ');
      row.querySelector('.fq-play').onclick = () => left ? practice(index) : play(index, start(item));
      const edit = row.querySelector('.fq-edit');
      edit.setAttribute('aria-label', 'Edit ' + item.name);
      edit.onclick = () => editor(index);
      find('.fq-list').append(row);
    }
  }

  const backButton = `<button class="ghost fq-back">${icon('back')} My sections</button>`;

  function create() {
    screen(`
      ${state.sections.length ? backButton : ''}
      <form class="fq-builder">
        <div class="fq-samples" aria-hidden="true"></div>
        <h3>Random sections</h3>
        <p>Shuffle all ${codes.length} flags into saved groups.</p>
        <label>Flags per section
          <input type="number" inputmode="numeric" value="20" min="1" max="${codes.length}" required>
        </label>
        <button type="submit">Create sections</button>
        <small role="status"></small>
      </form>
      <button class="fq-option ghost">
        ${icon('edit')}<span><strong>Custom section</strong><small>Pick countries by name</small></span>${icon('forward')}
      </button>
      <button class="fq-option ghost">
        ${icon('globe')}<span><strong>All flags</strong><small>All ${codes.length} in one section</small></span>${icon('forward')}
      </button>`);
    find('.fq-samples').append(...['BR', 'JP', 'SE'].map(flag));
    const input = find('input');
    const submit = find('form button');
    function preview() {
      const size = input.valueAsNumber;
      const n = Math.ceil(codes.length / size);
      const last = codes.length % size;
      submit.disabled = !input.validity.valid;
      submit.textContent = submit.disabled ? 'Create sections' :
        'Create ' + n + (n === 1 ? ' section' : ' sections');
      find('form small').textContent = submit.disabled ? 'Choose a number from 1 to ' + codes.length + '.' :
        last ? 'The last section will have ' + last + (last === 1 ? ' flag.' : ' flags.') :
        'Every country appears once.';
    }
    input.oninput = preview;
    preview();
    const names = new Set(state.sections.map(item => item.name));
    let number = 1;
    function nextName() {
      while (names.has('Section ' + number)) number++;
      return 'Section ' + number++;
    }
    find('form').onsubmit = event => {
      event.preventDefault();
      const groups = split(input.valueAsNumber).map(flags => section(nextName(), flags));
      if (save([...groups, ...state.sections])) library();
    };
    const [custom, all] = panel.querySelectorAll('.fq-option');
    custom.onclick = () => editor(null);
    all.onclick = () => {
      const name = names.has('All flags') ? nextName() : 'All flags';
      if (save([section(name, codes), ...state.sections])) library();
    };
  }

  function editor(index) {
    const original = state.sections[index];
    const picked = new Set(state.draft?.flags ?? original?.flags);
    screen(`
      <form class="fq-editor">
        <div class="fq-bar">
          <button type="button" class="ghost fq-cancel">Cancel</button>
          <button type="submit">Save section</button>
        </div>
        <label>Section name<input maxlength="60" placeholder="e.g. Island nations"></label>
        <input aria-label="Search countries" type="search" autocomplete="off" placeholder="Search countries…">
        <div class="fq-bar">
          <small role="status"></small>
          <button type="button" class="ghost fq-all">Select all</button>
        </div>
        <div class="fq-countries"></div>
        <button type="button" class="danger">Delete section</button>
      </form>`);
    const name = find('label input');
    name.value = state.draft?.name ?? original?.name ?? '';
    const search = find('[type="search"]');
    const list = find('.fq-countries');
    const all = find('.fq-all');
    const rows = codes.map(code => {
      const label = document.createElement('label');
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = picked.has(code);
      box.onchange = () => {
        if (box.checked) picked.add(code);
        else picked.delete(code);
        draft();
      };
      const text = document.createElement('span');
      text.textContent = countries[code];
      label.append(flag(code), text, box);
      return label;
    });
    function filter() {
      const query = normalize(search.value);
      const matches = rows.filter((_, i) => searchText[i].includes(query) || codes[i].toLowerCase() === query);
      list.replaceChildren(...matches);
      if (!matches.length) list.textContent = 'No countries found.';
      list.scrollTop = 0;
    }
    function count() {
      find('small').textContent = picked.size + ' of ' + codes.length + ' selected';
      find('[type="submit"]').disabled = picked.size === 0;
      all.textContent = picked.size === codes.length ? 'Clear all' : 'Select all';
    }
    function draft() {
      count();
      save(state.sections, { index, name: name.value, flags: [...picked] });
    }
    search.oninput = filter;
    name.oninput = draft;
    all.onclick = () => {
      const select = picked.size !== codes.length;
      picked.clear();
      rows.forEach((row, i) => {
        row.querySelector('input').checked = select;
        if (select) picked.add(codes[i]);
      });
      draft();
    };
    find('.fq-cancel').onclick = () => {
      if (!state.draft || save(state.sections)) library();
    };
    const remove = find('.danger');
    remove.hidden = !original;
    remove.onclick = () => {
      if (confirm('Delete “' + original.name + '” and its practice progress?') &&
          save(state.sections.filter((_, i) => i !== index))) library();
    };
    find('form').onsubmit = event => {
      event.preventDefault();
      if (!picked.size) return;
      const title = name.value.trim() || original?.name || 'Section ' + (state.sections.length + 1);
      const sections = [...state.sections];
      if (!original) sections.unshift(section(title, [...picked]));
      else {
        const changed = original.flags.length !== picked.size || !original.flags.every(code => picked.has(code));
        if (changed && original.round?.queue.length &&
            !confirm('Changing the flags will restart this section’s current round. Continue?')) return;
        sections[index] = changed ? { ...original, name: title, flags: [...picked], round: null } :
          { ...original, name: title };
      }
      if (save(sections)) library();
    };
    filter();
    count();
  }

  function play(index, item) {
    const sections = [...state.sections];
    sections[index] = item;
    if (save(sections)) practice(index);
  }

  function practice(index) {
    const item = state.sections[index];
    const { queue, misses } = item.round;
    if (!queue.length) {
      screen(`
        <div class="fq-finish">
          ${icon('tick')}
          <h3>Section complete</h3>
          <p>${item.flags.length} correct · ${misses} ${misses === 1 ? 'repeat' : 'repeats'}</p>
          <button>Practice again</button>
          ${backButton}
        </div>`);
      const restart = find('button');
      restart.onclick = () => play(index, start(item));
      restart.focus({ preventScroll: true });
      return;
    }
    const total = item.flags.length;
    const done = total - queue.length;
    screen(`
      <div class="fq-bar">${backButton}<small>${done} / ${total} correct</small></div>
      <progress value="${done}" max="${total}" aria-label="Flags answered correctly"></progress>
      <div class="fq-card">
        <small></small>
        <div class="fq-picture" role="img" aria-label="Country flag"></div>
        <h3 class="fq-answer" aria-live="polite">Which country?</h3>
      </div>
      <div class="fq-grade"><button>Check</button></div>
      <small class="fq-hint">Name the country, then check your answer.</small>`);
    find('.fq-card small').textContent = item.name;
    find('.fq-picture').append(flag(queue[0]));
    const check = find('.fq-grade button');
    check.focus({ preventScroll: true });
    check.onclick = () => {
      find('.fq-answer').textContent = countries[queue[0]];
      find('.fq-grade').innerHTML = `
        <button class="secondary">${icon('retry')} Again</button>
        <button>Next ${icon('tick')}</button>`;
      find('.fq-hint').textContent = 'Missed it? Choose Again to repeat this flag.';
      const [again, next] = panel.querySelectorAll('.fq-grade button');
      again.onclick = () => play(index, answer(item, false));
      next.onclick = () => play(index, answer(item, true));
      next.focus({ preventScroll: true });
    };
  }

  if (state.draft) editor(state.draft.index);
  else library();
}
