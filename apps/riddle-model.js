import { riddles } from './riddle-bank.js';

export const perDay = 3;
const ids = riddles.map((_, i) => i);
const count = n => Number.isSafeInteger(n) && n >= 0;
const known = id => count(id) && id < ids.length;
const unique = list => Array.isArray(list) && list.length <= ids.length &&
  list.every(known) && new Set(list).size === list.length;
const cardState = card => count(card?.hints) && card.hints <= 2 && typeof card.revealed === 'boolean';
const hidden = () => ({ hints: 0, revealed: false });

export function valid(state) {
  if (state?.version !== 1 || !count(state.attempts) || !count(state.correct) ||
      state.correct > state.attempts || !unique(state.recent) || state.recent.length > state.attempts ||
      !unique(state.favorites) || !unique(state.missed)) return false;
  const { today, practice, days } = state;
  const tried = new Set(state.recent);
  return state.missed.every(id => tried.has(id)) &&
    cardState(today) && Number.isSafeInteger(today.day) && unique(today.ids) &&
    today.ids.length === perDay && Array.isArray(today.results) && today.results.length <= perDay &&
    today.results.every((result, i) => typeof result === 'boolean' && tried.has(today.ids[i])) &&
    (practice === null || (cardState(practice) && known(practice.id) && !today.ids.includes(practice.id))) &&
    Array.isArray(days) && days.length * perDay <= state.attempts &&
    days.every((day, i) => Number.isSafeInteger(day) && (!i || day > days[i - 1])) &&
    (today.results.length < perDay || days.includes(today.day));
}

// Count local calendar days, including days shortened or lengthened by daylight saving.
export function localDay(date = new Date()) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;
}

// The bank is pre-shuffled. Choose unseen cards first, then the least recently
// answered cards. Keep today's three separate from an unfinished practice card.
function draw(state, offset, amount, excluded) {
  const used = new Set([...state.recent, ...excluded]);
  const order = ids.slice(offset).concat(ids.slice(0, offset));
  const fresh = order.filter(id => !used.has(id));
  if (fresh.length >= amount) return fresh.slice(0, amount);
  return fresh.concat(state.recent.filter(id => !excluded.includes(id))).slice(0, amount);
}

export function forDay(saved, day) {
  if (saved?.today.day === day) return saved;
  const state = saved ?? {
    version: 1, attempts: 0, correct: 0, days: [], recent: [], favorites: [], missed: [], practice: null,
  };
  const start = (day * perDay) % ids.length;
  const cards = draw(state, start, perDay, state.practice ? [state.practice.id] : []);
  return { ...state, today: { day, ids: cards, results: [], ...hidden() } };
}

export function practice(state) {
  if (state.practice) return state;
  const [id] = draw(state, Math.floor(Math.random() * ids.length), 1, state.today.ids);
  return { ...state, practice: { id, ...hidden() } };
}

export function current(state, mode) {
  if (mode === 'practice') return state.practice?.id;
  if (mode === 'retry') return state.missed[0];
  return state.today.ids[state.today.results.length];
}

export function favorite(state, id) {
  const favorites = state.favorites.includes(id)
    ? state.favorites.filter(item => item !== id) : [id, ...state.favorites];
  return { ...state, favorites };
}

export function grade(state, mode, right) {
  const id = current(state, mode);
  if (!known(id)) throw new RangeError('No riddle to grade.');
  const missed = state.missed.filter(item => item !== id);
  if (!right) missed.push(id);
  const next = {
    ...state, missed,
    attempts: state.attempts + 1,
    correct: state.correct + Number(right),
    recent: [...state.recent.filter(item => item !== id), id],
  };
  if (mode === 'practice') return practice({ ...next, practice: null });
  if (mode === 'today') {
    const { day, results } = state.today;
    next.today = { ...state.today, results: [...results, right], ...hidden() };
    if (next.today.results.length === perDay && !state.days.includes(day)) {
      next.days = [...state.days, day].sort((a, b) => a - b);
    }
  }
  return next;
}

export function streaks({ days, today }) {
  let run = 0, longest = 0;
  for (const [i, day] of days.entries()) {
    run = day === days[i - 1] + 1 ? run + 1 : 1;
    longest = Math.max(run, longest);
  }
  return { longest, current: days.at(-1) >= today.day - 1 ? run : 0 };
}
