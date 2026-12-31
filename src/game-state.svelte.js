import { get, set, createStore } from 'idb-keyval';
import { emptyGame, isGame } from './game.js';

const storage = createStore('quizboard', 'games');
const gameKey = 'current';
let eventGame = $state.raw(null);
let current = $state.raw(emptyGame());
let ready = $state(false);
let saveStatus = $state('Loading game…');
let pending = Promise.resolve();
let newestWrite = 0;

export const game = {
  get eventGame() { return eventGame; },
  get current() { return current; },
  get ready() { return ready; },
  get saveStatus() { return saveStatus; },
};

export async function loadGame() {
  let eventError = false;
  try {
    const response = await fetch('./game.json', { cache: 'no-cache' });
    if (!response.ok) throw Error('Event unavailable');
    const data = await response.json();
    if (data !== null && !isGame(data)) throw Error('Invalid event');
    eventGame = data;
    if (eventGame) current = eventGame;
  } catch {
    eventError = true;
  }
  try {
    const saved = await get(gameKey, storage);
    if (saved !== undefined && !isGame(saved)) {
      saveStatus = 'Saved game is invalid. Import a backup or start with an empty board.';
    } else {
      if (saved !== undefined) current = saved;
      saveStatus = eventError ? 'Event unavailable. Reload to try again.' : 'Autosave enabled';
    }
  } catch {
    saveStatus = 'Browser storage is unavailable. Export your game to keep a copy.';
  } finally {
    ready = true;
  }
}

export function replaceGame(next) {
  current = next;
  saveStatus = 'Saving…';
  const write = ++newestWrite;

  pending = pending.then(async () => {
    try {
      await set(gameKey, next, storage);
      if (write === newestWrite) saveStatus = 'Saved on this browser';
    } catch {
      if (write === newestWrite) saveStatus = 'Autosave failed. Export your game to keep a copy.';
    }
  });
}

export function updateGame(update) {
  const next = structuredClone(current);
  update(next);
  replaceGame(next);
}
