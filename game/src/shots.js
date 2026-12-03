// Fixed states for the entry's screenshots (?shot=start|play|end&seed=1).
// Each one drives the real engine, so the pictures show the real game.
import { findWordPath } from './grid.js';
import { WORDS } from './words.js';
import { startRound } from './engine.js';

function longWordOnBoard(state) {
  const long = WORDS.filter((w) => w.length >= 5).sort((a, b) => b.length - a.length);
  for (const word of long) {
    const path = findWordPath(state.board, word);
    if (path) return { word, path };
  }
  return null;
}

export function applyShot(state, shot) {
  if (shot === 'start') {
    state.screen = 'start';
    return;
  }
  startRound(state);
  if (shot === 'play') {
    const found = longWordOnBoard(state);
    if (found) state.selection = found.path;
    state.score = 120;
    state.streak = 3;
    state.bestStreak = 3;
    state.timeLeft = 87;
    state.wordsFound = [
      { word: 'APPLE', points: 56 },
      { word: 'GARDEN', points: 64 },
    ];
    state.bestWord = { word: 'GARDEN', points: 64 };
    state.harvests = 5;
    if (state.selection.length > 0) state.bloom = state.selection[0];
    state.message = 'A golden Bloom sprouted — use it for 5x its letter.';
    state.messageKind = 'info';
    return;
  }
  if (shot === 'end') {
    state.score = 342;
    state.streak = 0;
    state.bestStreak = 4;
    state.level = 3;
    state.timeLeft = 0;
    state.wordsFound = [
      { word: 'APPLE', points: 56 },
      { word: 'GARDEN', points: 64 },
      { word: 'HARVEST', points: 96 },
      { word: 'BLOOM', points: 48 },
      { word: 'RIVER', points: 52 },
      { word: 'MEADOW', points: 71 },
    ];
    state.bestWord = { word: 'HARVEST', points: 96 };
    state.harvests = 9;
    state.screen = 'end';
  }
}
