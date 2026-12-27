export function valid(data) {
  return data?.version === 1 && Array.isArray(data.tasks) &&
    data.tasks.every(task => typeof task?.title === 'string' &&
      task.title.trim() && typeof task.done === 'boolean');
}

export function mount(root, { read, write }) {
  let tasks = read()?.tasks ?? [];
  root.innerHTML = `
    <form class="basic-form">
      <input aria-label="Task name" placeholder="Add a task" required>
      <button>Add</button>
    </form>
    <p class="basic-status" role="status"></p>
    <div class="basic-list"></div>`;
  const form = root.querySelector('form');
  const input = form.querySelector('input');
  const rows = root.querySelector('.basic-list');

  function save(next) {
    if (!write({ version: 1, tasks: next })) return false;
    tasks = next;
    progress();
    return true;
  }

  function progress() {
    const count = tasks.filter(task => task.done).length;
    root.querySelector('.basic-status').textContent = tasks.length
      ? count + ' of ' + tasks.length + ' complete'
      : 'Your task list is empty.';
  }

  function render() {
    rows.replaceChildren();
    tasks.forEach((task, index) => {
      const row = document.createElement('div');
      row.className = 'basic-row';
      row.innerHTML = `
        <label><input type="checkbox"><span></span></label>
        <button class="danger" type="button">Delete</button>`;
      row.querySelector('span').textContent = task.title;
      const checkbox = row.querySelector('input');
      checkbox.checked = task.done;
      checkbox.onchange = () => {
        const next = [...tasks];
        next[index] = { ...task, done: checkbox.checked };
        if (!save(next)) checkbox.checked = task.done;
      };
      const remove = row.querySelector('button');
      remove.setAttribute('aria-label', 'Delete task: ' + task.title);
      remove.onclick = () => {
        if (!save(tasks.filter((_, i) => i !== index))) return;
        render();
        input.focus();
      };
      rows.append(row);
    });
  }

  form.onsubmit = event => {
    event.preventDefault();
    const title = input.value.trim();
    if (title) {
      if (!save([{ title, done: false }, ...tasks])) return;
      input.value = '';
      render();
    }
    input.focus();
  };
  progress();
  render();
}
