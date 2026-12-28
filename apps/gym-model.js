import { detective, logic } from './gym-deductions.js';
import { argumentsBank } from './gym-arguments.js';
import { probability, statistics } from './gym-numbers.js';

export const skills = [
  { key: 'detective', name: 'Detective case', bank: detective },
  { key: 'argument', name: 'Spot the flaw', bank: argumentsBank },
  { key: 'probability', name: 'Probability', bank: probability },
  { key: 'statistics', name: 'Misleading stats', bank: statistics },
  { key: 'logic', name: 'Logic puzzle', bank: logic },
];
export const levels = ['All', 'Easy', 'Medium', 'Hard'];
export const questions = new Map(skills.flatMap(({ key, bank }) =>
  bank.map(q => [q.id, { ...q, skill: key }])));

export function localDay(date = new Date()) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
}

export function shuffle(items, random = Math.random) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Related puzzles share the last digit of their ID. Visit the ten families
// in a fixed shuffle, cycling difficulty every three days. The two cycles
// cover all 30 pairs before moving on to another variation.
let seed = 1428;
const seeded = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
const decks = skills.map(({ bank }, index) => {
  const families = shuffle(Array.from({ length: 10 }, (_, i) => i), seeded);
  const groups = [1, 2, 3].map(level => families.map(n => shuffle(
    bank.filter(q => q.level === level && Number(q.id.at(-1)) === n), seeded)));
  return Array.from({ length: bank.length }, (_, i) =>
    groups[(i + index) % 3][i % 10][Math.floor(i / 30)].id);
});

export function forDay(saved, day) {
  if (saved?.today.day === day) return saved;
  const progress = saved ?? {
    version: 1, practice: null, days: [], recent: [], missed: [],
    scores: Object.fromEntries(skills.map(({ key }) => [key, { right: 0, total: 0 }])),
  };
  const ids = decks.map(deck => deck[((day % deck.length) + deck.length) % deck.length]);
  return { ...progress, today: { day, ids, answers: ids.map(() => null) } };
}

export function practice(state, skill, level, random = Math.random) {
  const recent = new Set(state.recent);
  function draw(key, size) {
    const pool = skills.find(s => s.key === key).bank
      .filter(q => (!level || q.level === level) && !state.today.ids.includes(q.id))
      .map(q => q.id);
    const fresh = shuffle(pool.filter(id => !recent.has(id)), random);
    const families = new Set();
    const varied = [];
    const repeats = [];
    for (const id of fresh) {
      (families.has(id.at(-1)) ? repeats : varied).push(id);
      families.add(id.at(-1));
    }
    return varied.concat(repeats, state.recent.filter(id => pool.includes(id))).slice(0, size);
  }
  const ids = skill === 'mixed'
    ? shuffle(skills.map(s => draw(s.key, 1)[0]), random)
    : draw(skill, skills.length);
  return { ...state, practice: { skill, level, ids, answers: ids.map(() => null) } };
}

export const finished = round => !round.answers.includes(null);

export function answer(state, mode, id, choice) {
  const q = questions.get(id);
  if (!q || !Number.isInteger(choice) || choice < 0 || choice >= q.choices.length) throw new RangeError('Invalid answer.');
  const missed = state.missed.filter(item => item !== id);
  if (choice !== 0) missed.push(id);
  if (mode === 'review') {
    if (!state.missed.includes(id)) throw new RangeError('Question already cleared.');
    return { ...state, missed };
  }
  const round = state[mode];
  const index = round.ids.indexOf(id);
  if (round.answers[index] !== null) throw new RangeError('Question already answered or outside the set.');
  const answers = [...round.answers];
  answers[index] = choice;
  const next = { ...round, answers };
  const { right, total } = state.scores[q.skill];
  const scores = { ...state.scores, [q.skill]: { right: right + Number(choice === 0), total: total + 1 } };
  const recent = [...state.recent.filter(item => item !== id), id];
  const days = mode === 'today' && finished(next) && !state.days.includes(round.day)
    ? [...state.days, round.day].sort((a, b) => a - b) : state.days;
  return { ...state, [mode]: next, missed, scores, recent, days };
}

export function streaks({ days, today }) {
  let current = 0, best = 0, run = 0;
  for (const [i, day] of days.entries()) {
    run = days[i - 1] === day - 1 ? run + 1 : 1;
    if (day === today.day || day === today.day - 1) current = run;
    best = Math.max(best, run);
  }
  return { current, best };
}

const list = ids => Array.isArray(ids) && ids.length <= questions.size &&
  new Set(ids).size === ids.length && ids.every(id => questions.has(id));
const count = n => Number.isSafeInteger(n) && n >= 0;
const date = n => Number.isInteger(n) && Math.abs(n) <= 100000000;

export function valid(data) {
  if (data?.version !== 1 || !list(data.recent) || !list(data.missed)) return false;
  const { today, practice, days, scores } = data;
  const seen = new Set(data.recent);
  function round(r, skill, level) {
    if (!list(r?.ids) || r.ids.length !== skills.length || !Array.isArray(r.answers) ||
        r.answers.length !== r.ids.length) return false;
    const types = new Set();
    for (const [i, id] of r.ids.entries()) {
      const q = questions.get(id);
      types.add(q.skill);
      const choice = r.answers[i];
      if (choice !== null && (!seen.has(id) || !count(choice) || choice >= q.choices.length)) return false;
      if ((skill !== 'mixed' && q.skill !== skill) || (level && q.level !== level)) return false;
    }
    return skill !== 'mixed' || types.size === skills.length;
  }
  if (!date(today?.day) || !round(today, 'mixed', 0) || !data.missed.every(id => seen.has(id))) return false;
  if (practice !== null && (!count(practice?.level) || practice.level >= levels.length ||
      !round(practice, practice.skill, practice.level))) return false;
  if (!Array.isArray(days) || !days.every((d, i) => date(d) && (!i || d > days[i - 1])) ||
      (finished(today) && !days.includes(today.day))) return false;
  return skills.every(({ key }) => {
    const score = scores?.[key];
    return count(score?.right) && count(score.total) && score.right <= score.total &&
      score.total >= days.length && score.total >= data.recent.filter(id => questions.get(id).skill === key).length;
  });
}
