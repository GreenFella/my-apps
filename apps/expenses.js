export function valid(data) {
  return data?.version === 1 && Array.isArray(data.items) && data.items.every(item =>
    typeof item?.label === 'string' && item.label.trim() && item.label.length <= 60 &&
    Number.isSafeInteger(item.cents) && item.cents > 0 && item.cents <= 999_999_999 &&
    typeof item.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date) &&
    Number.isFinite(Date.parse(item.date)) && new Date(item.date).toISOString().startsWith(item.date));
}

export function mount(root, { read, write }) {
  let state = read() ?? { version: 1, items: [] };
  root.innerHTML = `
    <div class="expense-tool">
      <div class="expense-summary">
        <div>Total spent<strong aria-live="polite"></strong></div>
        <select aria-label="View expenses for"></select>
      </div>
      <form>
        <label>Description
          <input name="description" placeholder="e.g. Lunch" required maxlength="60">
        </label>
        <label>Amount (USD)
          <input name="amount" type="number" min="0.01" max="9999999.99" step="0.01"
            inputmode="decimal" required placeholder="0.00">
        </label>
        <label>Date
          <input name="date" type="date" required min="0001-01-01" max="9999-12-31">
        </label>
        <button>Add expense</button>
      </form>
      <div class="expense-list"></div>
    </div>`;

  const form = root.querySelector('form');
  const { date, amount, description } = form.elements;
  const summary = root.querySelector('.expense-summary strong');
  const filter = root.querySelector('select');
  const list = root.querySelector('.expense-list');
  const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  const months = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const dates = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' });
  const now = new Date();
  date.defaultValue = new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);

  function save(items) {
    const updated = { ...state, items };
    if (!write(updated)) return false;
    state = updated;
    return true;
  }

  function render(period = filter.value) {
    const options = [...new Set(state.items.map(item => item.date.slice(0, 7)))].sort().reverse();
    filter.replaceChildren(new Option('All time', ''));
    options.forEach(key => filter.add(new Option(months.format(Date.parse(key + '-01')), key)));
    filter.value = options.includes(period) ? period : '';

    const items = state.items.filter(item => item.date.startsWith(filter.value))
      .sort((a, b) => b.date.localeCompare(a.date));
    summary.textContent = usd.format(items.reduce((sum, item) => sum + item.cents, 0) / 100);
    list.textContent = items.length ? '' : 'No expenses recorded yet.';
    for (const item of items) {
      const row = document.createElement('div');
      row.innerHTML = `
        <div><strong></strong><small></small></div>
        <span></span>
        <button type="button" class="danger" title="Remove expense">×</button>`;
      row.querySelector('strong').textContent = item.label;
      row.querySelector('small').textContent = dates.format(Date.parse(item.date));
      row.querySelector('span').textContent = usd.format(item.cents / 100);
      const remove = row.querySelector('button');
      remove.setAttribute('aria-label', 'Remove ' + item.label);
      remove.onclick = () => {
        if (!confirm('Remove “' + item.label + '” from expenses?')) return;
        if (!save(state.items.filter(entry => entry !== item))) return;
        render();
      };
      list.append(row);
    }
  }

  filter.onchange = () => render();
  description.oninput = () => description.setCustomValidity('');
  form.onsubmit = event => {
    event.preventDefault();
    const label = description.value.trim();
    if (!label) {
      description.setCustomValidity('Enter a description.');
      description.reportValidity();
      return;
    }
    const item = { label, cents: Math.round(amount.valueAsNumber * 100), date: date.value };
    if (!save([item, ...state.items])) return;
    form.reset();
    render(filter.value && item.date.slice(0, 7));
  };
  render();
}
