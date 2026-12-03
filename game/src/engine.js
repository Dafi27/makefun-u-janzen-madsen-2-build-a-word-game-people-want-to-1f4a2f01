// Word Harvest's rules, as pure state: no DOM here, so the same code can be
// tested headlessly and driven by the screenshot shots.
//
// The twist: the board is a garden. Spell a word and its tiles are harvested:
// they vanish, the letters above fall, and fresh letters rain in. Valid
// words in a row build a streak multiplier (up to x5); one wrong word breaks
// it. Every fifth harvest plants a golden Bloom tile worth 5x its letter.
import { WORD_SET, LETTER_VALUES } from './words.js';
import { createBoard, findAnyWord, findWordPath, neighbours, removeAndRefill } from './grid.js';
import { makeRng } from './random.js';

export const ROUND_SECONDS = 120;
export const MIN_WORD = 3;
export const BLOOM_EVERY = 5;
export const BLOOM_VALUE = 5;
export const MAX_MULTIPLIER = 5;
export const SHUFFLE_COST = 10;
export const HINT_COST = 10;
export const HINTS_PER_ROUND = 3;
export const LEVEL_EVERY = 150;

export function letterValue(letter, isBloom) {
  const base = LETTER_VALUES[letter] ?? 1;
  return isBloom ? base * BLOOM_VALUE : base;
}

// Points for a word: letter values, a length bonus, then the streak multiplier.
export function scoreWord(word, bloomIndex, multiplier) {
  let sum = 0;
  for (let i = 0; i < word.length; i += 1) {
    sum += letterValue(word[i], i === bloomIndex);
  }
  const lengthBonus = word.length >= 7 ? 3 : word.length >= 6 ? 2 : word.length >= 5 ? 1.5 : 1;
  return Math.round(sum * lengthBonus * multiplier);
}

export function newGame(seed) {
  const rng = makeRng(seed);
  return {
    seed,
    rng,
    screen: 'start', // 'start' | 'play' | 'end'
    board: createBoard(rng),
    selection: [], // [[r, c], ...] in tap order
    score: 0,
    streak: 0,
    bestStreak: 0,
    level: 1,
    timeLeft: ROUND_SECONDS,
    wordsFound: [], // { word, points } newest last
    bestWord: null, // { word, points }
    harvests: 0, // valid words this round
    bloom: null, // [r, c] of the golden tile, or null
    hintsLeft: HINTS_PER_ROUND,
    shuffles: 0,
    hintsUsed: 0,
    message: '',
    messageKind: '', // '' | 'good' | 'bad' | 'info'
    invalidFlash: 0, // counts invalid attempts (lets the view shake)
  };
}

export function startRound(state) {
  state.screen = 'play';
  state.message = 'Tap touching tiles to spell a word, then HARVEST it!';
  state.messageKind = 'info';
}

export function currentWord(state) {
  return state.selection.map(([r, c]) => state.board[r][c]).join('');
}

function isAdjacentToLast(state, r, c) {
  if (state.selection.length === 0) return true;
  const [lr, lc] = state.selection[state.selection.length - 1];
  return neighbours(lr, lc).some(([nr, nc]) => nr === r && nc === c);
}

function alreadySelected(state, r, c) {
  return state.selection.some(([sr, sc]) => sr === r && sc === c);
}

// Tap a tile: add it if it touches the last tile, tap the last tile again to
// undo it, tap the first tile again to clear the whole word.
export function tapTile(state, r, c) {
  if (state.screen !== 'play') return;
  if (state.selection.length > 0) {
    const [fr, fc] = state.selection[0];
    if (r === fr && c === fc) {
      state.selection = [];
      return;
    }
    const [lr, lc] = state.selection[state.selection.length - 1];
    if (r === lr && c === lc) {
      state.selection = state.selection.slice(0, -1);
      return;
    }
  }
  if (alreadySelected(state, r, c)) return;
  if (!isAdjacentToLast(state, r, c)) {
    state.message = 'Tiles must touch — pick a neighbour of the last tile.';
    state.messageKind = 'bad';
    return;
  }
  state.selection.push([r, c]);
  state.message = '';
  state.messageKind = '';
}

export function clearSelection(state) {
  state.selection = [];
}

// Harvest the selected word: score it if it is real, break the streak if not.
export function submitWord(state) {
  if (state.screen !== 'play') return null;
  const word = currentWord(state);
  if (word.length < MIN_WORD) {
    state.message = `Too short — words need at least ${MIN_WORD} letters.`;
    state.messageKind = 'bad';
    state.invalidFlash += 1;
    return null;
  }
  if (!WORD_SET.has(word)) {
    state.streak = 0;
    state.message = `"${word}" is not in the garden dictionary — streak lost.`;
    state.messageKind = 'bad';
    state.invalidFlash += 1;
    state.selection = [];
    return null;
  }
  const bloomIndex = state.bloom
    ? state.selection.findIndex(([r, c]) => r === state.bloom[0] && c === state.bloom[1])
    : -1;
  const multiplier = Math.min(state.streak + 1, MAX_MULTIPLIER);
  const points = scoreWord(word, bloomIndex, multiplier);
  state.score += points;
  state.streak += 1;
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  state.harvests += 1;
  const found = { word, points };
  state.wordsFound.push(found);
  if (!state.bestWord || points > state.bestWord.points) state.bestWord = found;
  state.level = Math.floor(state.score / LEVEL_EVERY) + 1;
  const usedBloom = bloomIndex !== -1;
  state.board = removeAndRefill(state.board, state.selection, state.rng);
  state.selection = [];
  if (usedBloom) state.bloom = null;
  if (state.harvests % BLOOM_EVERY === 0 && !state.bloom) {
    state.bloom = [Math.floor(state.rng() * 6), Math.floor(state.rng() * 6)];
    state.message = `+${points} for ${word}! A golden Bloom sprouted — use it for 5x its letter.`;
  } else {
    const streakNote = state.streak >= 2 ? ` Streak x${Math.min(state.streak, MAX_MULTIPLIER)}!` : '';
    const bloomNote = usedBloom ? ' Bloom x5!' : '';
    state.message = `+${points} for ${word}!${streakNote}${bloomNote}`;
  }
  state.messageKind = 'good';
  return found;
}

// Shuffle the board for a few points. The streak survives a shuffle.
export function shuffleBoard(state) {
  if (state.screen !== 'play') return false;
  if (state.score < SHUFFLE_COST) {
    state.message = `Shuffle costs ${SHUFFLE_COST} points — keep harvesting first.`;
    state.messageKind = 'bad';
    return false;
  }
  state.score -= SHUFFLE_COST;
  state.board = createBoard(state.rng);
  state.selection = [];
  state.bloom = null;
  state.shuffles += 1;
  state.message = `Board shuffled (-${SHUFFLE_COST} pts). Fresh words are hiding in there.`;
  state.messageKind = 'info';
  return true;
}

// Hint: reveal one word the board holds, for a few points.
export function useHint(state) {
  if (state.screen !== 'play') return null;
  if (state.hintsLeft <= 0) {
    state.message = 'No hints left this round.';
    state.messageKind = 'bad';
    return null;
  }
  if (state.score < HINT_COST) {
    state.message = `A hint costs ${HINT_COST} points — keep harvesting first.`;
    state.messageKind = 'bad';
    return null;
  }
  const found = findAnyWord(state.board);
  if (!found) return null;
  state.score -= HINT_COST;
  state.hintsLeft -= 1;
  state.hintsUsed += 1;
  state.selection = found.path;
  state.message = `Hint: try ${found.word} (-${HINT_COST} pts). Tap HARVEST to take it.`;
  state.messageKind = 'info';
  return found;
}

export function tick(state, seconds) {
  if (state.screen !== 'play') return;
  state.timeLeft = Math.max(0, state.timeLeft - seconds);
  if (state.timeLeft === 0) endRound(state);
}

export function endRound(state) {
  state.screen = 'end';
  state.selection = [];
  state.message = '';
  state.messageKind = '';
}

// The path of a word already found, for re-highlighting on the end screen.
export function pathOf(state, word) {
  return findWordPath(state.board, word);
}
