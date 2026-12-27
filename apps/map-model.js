import { countries } from './countries.js';
import { shuffle } from './flag-model.js';
import { regions, matches } from './map-regions.js';

const pools = new Map(regions.map(({ id, codes }) => [id, codes]));
const answerFits = text => typeof text === 'string' && text.length <= 80;

function subset(list, pool) {
  return Array.isArray(list) && list.length <= pool.length &&
    new Set(list).size === list.length && [...list].every(code => pool.includes(code));
}

function validRound(id, round) {
  const pool = pools.get(id);
  if (!pool || !round) return false;
  const { order, answers, choices, draft, best, revealed } = round;
  if (!subset(order, pool) || !order.length || !subset(choices, pool) ||
      !Array.isArray(answers) || answers.length > order.length || ![...answers].every(answerFits) ||
      !answerFits(draft) || typeof revealed !== 'boolean' ||
      !(best === null || (Number.isInteger(best) && best >= 0 && best <= pool.length))) return false;

  // A revealed answer still displays the question it just graded. Only
  // advancing past the final reveal clears the choices for the results page.
  if (revealed && (!answers.length || draft)) return false;
  if (answers.length === order.length) {
    if (order.length === pool.length && best === null) return false;
    if (!revealed) return !choices.length && !draft;
  }
  const index = revealed ? answers.length - 1 : answers.length;
  return choices.length === 4 && choices.includes(order[index]);
}

export function valid(data) {
  return data?.version === 1 && (data.mode === 'choice' || data.mode === 'type') &&
    data.rounds !== null && typeof data.rounds === 'object' && !Array.isArray(data.rounds) &&
    Object.entries(data.rounds).every(([id, round]) => validRound(id, round));
}

export function missed({ order, answers }) {
  return order.slice(0, answers.length).filter((code, i) => !matches(code, answers[i]));
}

function choicesFor(id, correct) {
  // Even a one-country retry needs three other options from the region.
  const others = pools.get(id).filter(code => code !== correct);
  return shuffle([correct, ...shuffle(others).slice(0, 3)]);
}

function replace(state, id, round) {
  return { ...state, rounds: { ...state.rounds, [id]: round } };
}

export function start(state, id, codes = pools.get(id)) {
  const pool = pools.get(id);
  if (!pool || !subset(codes, pool) || !codes.length) throw new RangeError('Invalid map selection.');
  state ??= { version: 1, mode: 'choice', rounds: {} };
  const previous = state.rounds[id];
  const order = shuffle(codes);
  return replace(state, id, {
    ...previous, order, answers: [], choices: choicesFor(id, order[0]),
    draft: '', best: previous?.best ?? null, revealed: false,
  });
}

export function submit(state, id, guess) {
  const round = state.rounds[id];
  if (!pools.has(id) || !round || round.revealed || round.answers.length === round.order.length) {
    throw new RangeError('No map question to grade.');
  }
  if (!answerFits(guess)) throw new RangeError('Invalid answer.');
  if (state.mode === 'choice' && guess) {
    const choice = round.choices.find(code => code === guess || countries[code] === guess);
    if (!choice) throw new RangeError('Unknown choice.');
    guess = countries[choice];
  }
  const next = { ...round, answers: [...round.answers, guess], draft: '', revealed: true };
  if (next.answers.length === pools.get(id).length) {
    const correct = next.answers.length - missed(next).length;
    next.best = Math.max(next.best ?? 0, correct);
  }
  return replace(state, id, next);
}

export function advance(state, id) {
  const round = state.rounds[id];
  if (!round?.revealed) throw new RangeError('No map answer to advance past.');
  const correct = round.order[round.answers.length];
  return replace(state, id, {
    ...round, revealed: false, choices: correct ? choicesFor(id, correct) : [],
  });
}
