import * as notes from './apps/notes.js';
import * as flags from './apps/flags.js';

// IDs are permanent save keys. Change display text freely.
export const apps = [
  { id: 'notes', name: 'Notes', description: 'Capture thoughts and ideas', app: notes },
  { id: 'flags', name: 'Flag Quiz', description: 'Learn the flags of the world', app: flags },
];
