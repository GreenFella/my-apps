import * as notes from './apps/notes.js';
import * as flags from './apps/flags.js';
import * as riddles from './apps/riddles.js';
import * as mapQuiz from './apps/map-quiz.js';
import * as gym from './apps/thinking-gym.js';

// IDs are permanent save keys. Change display text freely.
export const apps = [
  { id: 'notes', name: 'Notes', description: 'Capture thoughts and ideas', app: notes },
  { id: 'flags', name: 'Flag Quiz', description: 'Learn the flags of the world', app: flags },
  { id: 'riddles', name: 'Daily Riddles', description: 'Solve three new riddles a day', app: riddles },
  { id: 'map-quiz', name: 'Map Quiz', description: 'Name the highlighted country', app: mapQuiz },
  { id: 'thinking-gym', name: 'Critical Thinking Gym', description: 'Train five reasoning skills a day', app: gym },
];
