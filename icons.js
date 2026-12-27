// Static stroke icons for hub controls.
const cloud = '<path d="M6 19a5 5 0 0 1-.6-10A7 7 0 0 1 19 10a4.5 4.5 0 0 1-.5 9Z"/>';
const shapes = {
  cloud,
  synced: cloud + '<path d="m9 12 2.2 2.2 4-4.5"/>',
  pending: cloud + '<path d="M12 15V9m-3 3 3-3 3 3"/>',
  reconnect: cloud + '<path d="M12 9v6m-3-3h6"/>',
  issue: cloud + '<path d="M12 8.5v3.2m0 3.3v.1"/>',
  conflict: '<path d="M10.3 4a2 2 0 0 1 3.4 0l8 14a2 2 0 0 1-1.7 3H4a2 2 0 0 1-1.7-3ZM12 9v4m0 4v.1"/>',
  offline: '<path d="m3 3 18 18M9 5a7 7 0 0 1 10 5 4.5 4.5 0 0 1 2.7 6M6 9a5 5 0 0 0 0 10h11"/>',
  syncing: '<path d="M21 5v6h-6M3 19v-6h6M4 8a9 9 0 0 1 17 3M3 13a9 9 0 0 0 17 3"/>',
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
