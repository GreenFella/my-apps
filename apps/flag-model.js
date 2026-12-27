import { countries } from './countries.js';

export const codes = Object.keys(countries).sort((a, b) => countries[a].localeCompare(countries[b], 'en'));

function flagList(list) {
  return Array.isArray(list) && list.length <= codes.length &&
    list.every(code => typeof code === 'string' && Object.hasOwn(countries, code)) &&
    new Set(list).size === list.length;
}

const count = n => Number.isSafeInteger(n) && n >= 0;
const nameFits = name => typeof name === 'string' && name.length <= 60;

function validSection(item) {
  if (!nameFits(item?.name) || !item.name.trim() || !flagList(item.flags) ||
      !item.flags.length || !count(item.rounds)) return false;
  const round = item.round;
  return round === null || (flagList(round?.queue) && count(round.misses) &&
    round.queue.every(code => item.flags.includes(code)));
}

export function valid(data) {
  if (data?.version !== 1 || !Array.isArray(data.sections) || !data.sections.every(validSection)) return false;
  const draft = data.draft;
  return draft == null || (nameFits(draft.name) && flagList(draft.flags) &&
    (draft.index === null || (count(draft.index) && draft.index < data.sections.length)));
}

export function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function split(size) {
  if (!Number.isInteger(size) || size < 1 || size > codes.length) throw new RangeError('Invalid section size');
  const order = shuffle(codes);
  const groups = [];
  for (let i = 0; i < order.length; i += size) groups.push(order.slice(i, i + size));
  return groups;
}

export function section(name, flags) {
  return { name, flags: [...flags], rounds: 0, round: null };
}

// Membership stays fixed. Only the practice queue is shuffled or shortened.
export function start(item) {
  return { ...item, round: { queue: shuffle(item.flags), misses: 0 } };
}

export function answer(item, correct) {
  const [current, ...queue] = item.round.queue;
  if (!current) throw new RangeError('Round already complete');
  // Give a missed flag up to three intervening cards, including in tiny sections.
  if (!correct) queue.splice(3, 0, current);
  return {
    ...item,
    rounds: item.rounds + (queue.length ? 0 : 1),
    round: { ...item.round, queue, misses: item.round.misses + (correct ? 0 : 1) },
  };
}
