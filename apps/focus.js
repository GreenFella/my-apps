const minutes = [15, 25, 45];
const minute = 60_000;

export function valid(data) {
  return data?.version === 1 && minutes.includes(data.minutes) &&
    Number.isSafeInteger(data.completed) && data.completed >= 0 &&
    Number.isSafeInteger(data.left) && data.left >= 0 && data.left <= data.minutes * minute &&
    (data.until === null || (Number.isSafeInteger(data.until) && data.until > 0 && data.left > 0));
}

export function mount(root, { read, write }) {
  let state = read() ?? { version: 1, minutes: 25, left: 25 * minute, until: null, completed: 0 };
  root.innerHTML = `
    <div class="focus-tool">
      <div class="presets" role="group" aria-label="Session length"></div>
      <div class="dial">
        <span role="timer" aria-label="Time remaining"></span>
        <span role="status"></span>
      </div>
      <div class="timer-buttons">
        <button type="button"></button>
        <button type="button" class="secondary">Reset</button>
      </div>
      <p></p>
    </div>`;

  const presets = root.querySelector('.presets');
  const dial = root.querySelector('.dial');
  const timer = root.querySelector('[role="timer"]');
  const status = root.querySelector('[role="status"]');
  const [toggle, reset] = root.querySelectorAll('button');
  const counter = root.querySelector('p');
  let interval;

  function save(next) {
    if (!write(next)) return;
    state = next;
    render();
  }

  function setMinutes(value) {
    const justFinished = state.until !== null && remaining() === 0;
    save({ ...state, minutes: value, left: value * minute, until: null,
      completed: state.completed + (justFinished ? 1 : 0) });
  }

  for (const value of minutes) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'ghost';
    button.textContent = value + ' min';
    button.onclick = () => setMinutes(value);
    presets.append(button);
  }

  // Use a deadline instead of counting ticks. Background tabs, device sleep
  // and closing the app won't stretch a session or require a write each second.
  function remaining() {
    return state.until === null ? state.left : Math.max(0, Math.min(state.left, state.until - Date.now()));
  }

  function tick() {
    const left = remaining();
    if (state.until !== null && !left) {
      clearInterval(interval);
      save({ ...state, left: 0, until: null, completed: state.completed + 1 });
      return;
    }
    const seconds = Math.ceil(left / 1000);
    timer.textContent = [Math.floor(seconds / 60), seconds % 60]
      .map(number => String(number).padStart(2, '0')).join(':');
    dial.style.setProperty('--remaining', (left / (state.minutes * minute)) * 100 + '%');
  }

  function render() {
    const running = state.until !== null;
    const paused = state.left > 0 && state.left !== state.minutes * minute;
    [...presets.children].forEach((button, index) => {
      button.setAttribute('aria-pressed', minutes[index] === state.minutes);
      button.disabled = running || paused;
    });
    toggle.textContent = running ? 'Pause' : !state.left ? 'Start again' : paused ? 'Resume' : 'Start';
    status.textContent = running ? 'Focusing' : !state.left ? 'Session complete' : paused ? 'Paused' : 'Ready';
    counter.textContent = state.completed + (state.completed === 1 ? ' session' : ' sessions') + ' completed';
    clearInterval(interval);
    if (running) interval = setInterval(tick, 250);
    tick();
  }

  toggle.onclick = () => {
    const left = remaining();
    if (state.until !== null) {
      if (!left) return tick();
      save({ ...state, left, until: null });
    } else {
      const duration = left || state.minutes * minute;
      save({ ...state, left: duration, until: Date.now() + duration });
    }
  };
  reset.onclick = () => setMinutes(state.minutes);
  render();
  return () => clearInterval(interval);
}
