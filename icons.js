// Static stroke icons for hub controls.
const shapes = {
  cloud: '<path d="M6 18a5 5 0 0 1-.55-9.97A7 7 0 0 1 18.9 10 4 4 0 0 1 18 18Z"/>',
  install: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4"/>',
  settings: '<path d="M10 2h4l.8 2.5 2.3 1.3 2.5-.5 2 3.4-1.7 2v2.6l1.7 2-2 3.4-2.5-.5-2.3 1.3L14 22h-4l-.8-2.5-2.3-1.3-2.5.5-2-3.4 1.7-2v-2.6l-1.7-2 2-3.4 2.5.5 2.3-1.3Z"/><circle cx="12" cy="12" r="3.4"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7.5 3v4m9-4v4M3 10h18"/>',
  search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  list: '<path d="M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5"/>',
  star: '<path d="M11.1 3.4q.9-1.7 1.8 0l2.5 5.1 5.6.8q1.8.3.5 1.6l-4 4 .9 5.5q.3 1.8-1.3 1l-5.1-2.7-5.1 2.7q-1.6.8-1.3-1l.9-5.5-4-4q-1.3-1.3.5-1.6l5.6-.8z"/>',
  arrow: '<path d="M5 19 19 5M7 5h12v12"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
};

export function icons(root) {
  for (const node of root.querySelectorAll('[data-icon]')) {
    node.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">' +
      shapes[node.dataset.icon] + '</svg>';
  }
}
