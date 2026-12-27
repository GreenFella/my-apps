// Copy to apps/<permanent-id>.js and register it as described in AGENTS.md.
// A working counter, deliberately not registered on the home screen.
export function valid(data) {
  return data?.version === 1 && Number.isSafeInteger(data.count);
}

export function mount(root, { read, write }) {
  // A null read means no progress. Don't upload defaults merely by opening.
  let state = read() ?? { version: 1, count: 0 };
  const number = document.createElement('output');
  const add = document.createElement('button');
  number.value = String(state.count);
  add.textContent = 'Add one';
  add.onclick = () => {
    const next = { ...state, count: state.count + 1 };
    if (!write(next)) return; // Synchronous and validated. On failure the hub displays a warning.
    state = next;
    number.value = String(next.count);
  };
  root.append(number, ' ', add);
  // Return a cleanup function here if you start timers or attach global listeners.
}
