import * as notes from './apps/notes.js';
import * as tasks from './apps/tasks.js';
import * as focus from './apps/focus.js';
import * as habits from './apps/habits.js';
import * as bookmarks from './apps/bookmarks.js';
import * as expenses from './apps/expenses.js';

// IDs are permanent save keys. Change display text freely.
export const apps = [
  { id: 'notes', name: 'Notes', description: 'Capture thoughts and ideas', app: notes },
  { id: 'tasks', name: 'Tasks', description: 'Manage your to-do list', app: tasks },
  { id: 'focus', name: 'Focus Timer', description: 'Work in timed sessions', app: focus },
  { id: 'habits', name: 'Habit Tracker', description: 'Build daily routines', app: habits },
  { id: 'bookmarks', name: 'Bookmarks', description: 'Keep your favorite links', app: bookmarks },
  { id: 'expenses', name: 'Expenses', description: 'Track your spending', app: expenses },
];
