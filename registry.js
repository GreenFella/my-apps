import * as notes from './apps/notes.js';
import * as flags from './apps/flags.js';
import * as riddles from './apps/riddles.js';
import * as mapQuiz from './apps/map-quiz.js';

// IDs are permanent save keys. Change display text freely.
export const apps = [
  { id: 'notes', name: 'Notes', description: 'Capture thoughts and ideas', app: notes },
  { id: 'flags', name: 'Flag Quiz', description: 'Learn the flags of the world', app: flags },
  { id: 'riddles', name: 'Daily Riddles', description: 'Solve three new riddles a day', app: riddles },
  { id: 'map-quiz', name: 'Map Quiz', description: 'Name the highlighted country', app: mapQuiz },
];
