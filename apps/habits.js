function dateKey(day) {
  // Calendar dates are local, even near midnight and across daylight saving.
  return [day.getFullYear(), day.getMonth() + 1, day.getDate()]
    .map(n => String(n).padStart(2, '0')).join('-');
}

export function valid(data) {
  return data?.version === 1 && Array.isArray(data.habits) && data.habits.every(habit =>
    typeof habit?.name === 'string' && habit.name.trim() && habit.name.length <= 60 &&
    Array.isArray(habit.days) && habit.days.every(day =>
      typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) &&
      dateKey(new Date(day + 'T12:00:00')) === day));
}

export function mount(root, { read, write }) {
  let state = read() ?? { version: 1, habits: [] };
  let weeksAgo = 0;
  root.innerHTML = `
    <div class="habit-tool">
      <form>
        <input name="habit" aria-label="New habit" placeholder="New habit" required maxlength="60">
        <button>Add</button>
      </form>
      <div class="week-picker">
        <button type="button" class="secondary" aria-label="Previous week">←</button>
        <span aria-live="polite"></span>
        <button type="button" class="secondary" aria-label="Next week">→</button>
      </div>
      <div class="habit-list"></div>
    </div>`;

  const form = root.querySelector('form');
  const input = form.elements.habit;
  const [previous, next] = root.querySelectorAll('.week-picker button');
  const range = root.querySelector('.week-picker span');
  const list = root.querySelector('.habit-list');
  const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'short' });
  const dates = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

  function save(habits) {
    const updated = { ...state, habits };
    if (!write(updated)) return false;
    state = updated;
    return true;
  }

  function render() {
    const now = new Date();
    const week = Array.from({ length: 7 }, (_, i) =>
      new Date(now.getFullYear(), now.getMonth(), now.getDate() - weeksAgo * 7 - 6 + i, 12));
    next.disabled = weeksAgo === 0;
    range.textContent = dates.formatRange(week[0], week[6]);
    list.textContent = state.habits.length ? '' : 'Add a habit to track it each day.';

    state.habits.forEach(({ name, days }, index) => {
      const row = document.createElement('section');
      row.innerHTML = `
        <div class="habit-name">
          <strong></strong>
          <button type="button" class="danger">Remove</button>
        </div>
        <div class="habit-week"></div>`;
      row.querySelector('strong').textContent = name;
      row.querySelector('button').onclick = () => {
        if (!confirm('Remove “' + name + '” and its history?')) return;
        if (!save(state.habits.filter((_, i) => i !== index))) return;
        render();
      };

      const grid = row.querySelector('.habit-week');
      week.forEach(day => {
        const key = dateKey(day);
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'ghost';
        button.textContent = weekday.format(day);
        button.setAttribute('aria-label', name + ', ' + dates.format(day));
        button.setAttribute('aria-pressed', days.includes(key));
        if (key === dateKey(now)) button.setAttribute('aria-current', 'date');
        button.onclick = () => {
          const habit = state.habits[index];
          const done = habit.days.includes(key);
          const updated = done ? habit.days.filter(d => d !== key) : [...habit.days, key];
          if (!save(state.habits.map((h, i) => i === index ? { ...h, days: updated } : h))) return;
          button.setAttribute('aria-pressed', !done);
        };
        grid.append(button);
      });
      list.append(row);
    });
  }

  previous.onclick = () => { weeksAgo++; render(); };
  next.onclick = () => { weeksAgo--; render(); };
  input.oninput = () => input.setCustomValidity('');
  form.onsubmit = event => {
    event.preventDefault();
    const name = input.value.trim();
    if (!name) {
      input.setCustomValidity('Enter a habit name.');
      input.reportValidity();
      return;
    }
    if (!save([...state.habits, { name, days: [] }])) return;
    form.reset();
    weeksAgo = 0;
    render();
  };
  render();
}
