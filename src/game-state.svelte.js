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
      if (saved !== undefined) {
        // Add artwork to matching text-only clues without resetting local edits or scores.
        const published = eventGame?.rounds[1].categories.find(c => c.name === 'Eesti Monopol');
        const local = saved.rounds[1].categories.find(c => c.name === 'Eesti Monopol');
        if (published && local) {
          local.clues = local.clues.map(clue => {
            if (clue?.type !== 'regular') return clue;
            const match = published.clues.find(item => item?.monopolySquare &&
              item.question === clue.question && item.answer === clue.answer);
            return match ? { ...match, used: clue.used } : clue;
          });
        }
        // Move the original event activities together with their played state.
        if (eventGame) {
          saved.rounds.forEach((round, index) => {
            for (const { name, clues } of round.categories) {
              const category = eventGame.rounds[index].categories.find(item => item.name === name);
              if (!category) continue;
              const from = name === 'Tao riimi' ? 0 : clues.length - 1;
              const activity = clues[from];
              if (activity?.type !== 'activity') continue;
              const to = category.clues.findIndex(item =>
                item?.type === 'activity' && item.question === activity.question);
              if (to < 0 || to === from || clues[to]?.type === 'activity') continue;
              [clues[from], clues[to]] = [clues[to], clues[from]];
            }
          });
        }
        if (published && local) {
          // Reorder only shared properties, keeping custom clues and activities in place.
          const squares = new Map(local.clues.filter(c => c?.monopolySquare)
            .map(c => [c.monopolySquare, c]));
          const order = published.clues.map(c => c?.monopolySquare).filter(id => squares.has(id));
          const slots = local.clues.flatMap((c, i) => order.includes(c?.monopolySquare) ? [i] : []);
          if (slots.length === order.length && new Set(order).size === order.length) {
            slots.forEach((slot, i) => { local.clues[slot] = squares.get(order[i]); });
          }
        }
        for (const [round, name, type, flag] of [
          [0, 'Kuula ja kuluta', 'audio', 'brandAudioAdded'],
          [1, 'Sarja toimumiskoht', 'image', 'locationPhotosAdded'],
          [1, 'Kuulus kuppel', 'image', 'portraitPhotosAdded'],
        ]) {
          const category = saved.rounds[round].categories.find(c => c.name === name);
          const source = eventGame?.rounds[round].categories.find(c => c.name === name);
          if (!category || !source || saved[flag]) continue;
          category.clues = category.clues.map((clue, i) =>
            clue ?? (source.clues[i]?.type === type ? source.clues[i] : null));
          saved[flag] = true;
        }
        const names = saved.rounds[1].categories.find(c => c.name === 'Kreisiraadio nimed');
        const answers = eventGame?.rounds[1].categories.find(c => c.name === 'Kreisiraadio nimed');
        if (names && answers && !saved.kreisPhotosAdded) {
          for (const clue of names.clues) {
            if (clue?.type !== 'multiple' || clue.answerPhoto) continue;
            const match = answers.clues.find(item => item?.answerPhoto &&
              item.choices?.every((text, i) => text === clue.choices[i]));
            if (match && (clue.correctChoice === null || clue.correctChoice === match.correctChoice)) {
              clue.correctChoice = match.correctChoice;
              clue.answerPhoto = match.answerPhoto;
            }
          }
          saved.kreisPhotosAdded = true;
        }
        for (const [round, name, flag] of [
          [0, 'Halvasti seletatud film', 'filmOrderUpdated'],
          [1, 'Mis? Kes? Eesti', 'estoniaOrderUpdated'],
        ]) {
          const category = saved.rounds[round].categories.find(c => c.name === name);
          const source = eventGame?.rounds[round].categories.find(c => c.name === name);
          if (!category || !source || saved[flag]) continue;
          const previousHints = new Set([
            'Laev kaputt, kõik on tuksis.',
            'Terves maailmas on tuhat kohta, kus maailma lõppu ära hoida. Mingid vellod arvavad, et parim koht, kus seda teha, on ikka Lasnamäe kanal keset päist päeva.',
          ]);
          const slots = [];
          const ordered = [];
          for (const item of source.clues) {
            if (item?.type !== 'regular') continue;
            const index = category.clues.findIndex(c => c?.type === 'regular' && c.answer === item.answer);
            if (index < 0 || slots.includes(index)) continue;
            const localClue = category.clues[index];
            if (round === 0 && previousHints.has(localClue.question)) localClue.question = item.question;
            slots.push(index);
            ordered.push(localClue);
          }
          slots.sort((a, b) => a - b).forEach((slot, i) => { category.clues[slot] = ordered[i]; });
          saved[flag] = true;
        }
        current = saved;
      }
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
