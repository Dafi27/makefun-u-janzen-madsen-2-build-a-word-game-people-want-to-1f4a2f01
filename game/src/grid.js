// The letter board: a 6x6 grid of tiles. Words are spelled by tapping
// tiles that touch each other (including diagonally), each tile once.
// The board is built so it always holds at least one real word.
import { WORDS, randomLetter } from './words.js';
import { pick, roll, shuffled } from './random.js';

export const SIZE = 6;

const DIRS = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1], [0, 1],
  [1, -1], [1, 0], [1, 1],
];

export function key(r, c) {
  return `${r},${c}`;
}

export function inside(r, c) {
  return r >= 0 && r < SIZE && c >= 0 && c < SIZE;
}

export function neighbours(r, c) {
  const out = [];
  for (const [dr, dc] of DIRS) {
    const nr = r + dr;
    const nc = c + dc;
    if (inside(nr, nc)) out.push([nr, nc]);
  }
  return out;
}

// A random walk of `length` steps across the board, never revisiting a tile.
export function randomPath(rng, length) {
  const startR = roll(rng, SIZE);
  const startC = roll(rng, SIZE);
  const path = [[startR, startC]];
  const seen = new Set([key(startR, startC)]);
  while (path.length < length) {
    const [r, c] = path[path.length - 1];
    const options = neighbours(r, c).filter(([nr, nc]) => !seen.has(key(nr, nc)));
    if (options.length === 0) return null;
    const [nr, nc] = pick(rng, options);
    path.push([nr, nc]);
    seen.add(key(nr, nc));
  }
  return path;
}

// Write a word onto the board along a random path.
function plantWord(board, rng, word) {
  for (let tries = 0; tries < 40; tries += 1) {
    const path = randomPath(rng, word.length);
    if (!path) continue;
    path.forEach(([r, c], i) => {
      board[r][c] = word[i];
    });
    return path;
  }
  return null;
}

// Find a path spelling `word` on the board, or null. Depth-first search.
export function findWordPath(board, word) {
  const seen = new Set();
  const path = [];
  function walk(r, c, i) {
    if (board[r][c] !== word[i]) return false;
    const k = key(r, c);
    if (seen.has(k)) return false;
    seen.add(k);
    path.push([r, c]);
    if (i === word.length - 1) return true;
    for (const [nr, nc] of neighbours(r, c)) {
      if (walk(nr, nc, i + 1)) return true;
    }
    path.pop();
    seen.delete(k);
    return false;
  }
  for (let r = 0; r < SIZE; r += 1) {
    for (let c = 0; c < SIZE; c += 1) {
      if (walk(r, c, 0)) return path.slice();
    }
  }
  return null;
}

// The first dictionary word the board holds, with its path, or null.
// Short words are tried first so hints stay readable.
export function findAnyWord(board) {
  const sorted = WORDS.slice().sort((a, b) => a.length - b.length);
  for (const word of sorted) {
    if (word.length < 3) continue;
    const path = findWordPath(board, word);
    if (path) return { word, path };
  }
  return null;
}

// A fresh board: two real words planted, the rest random letters.
export function createBoard(rng) {
  const board = [];
  for (let r = 0; r < SIZE; r += 1) {
    const row = [];
    for (let c = 0; c < SIZE; c += 1) row.push(randomLetter(rng));
    board.push(row);
  }
  const plantable = shuffled(rng, WORDS.filter((w) => w.length >= 4 && w.length <= 6));
  plantWord(board, rng, plantable[0]);
  plantWord(board, rng, plantable[1]);
  return board;
}

// Drop the used tiles out: letters above fall down, fresh letters rain in
// from the top. Returns the new board.
export function removeAndRefill(board, cells, rng) {
  const gone = new Set(cells.map(([r, c]) => key(r, c)));
  const next = board.map((row) => row.slice());
  for (let c = 0; c < SIZE; c += 1) {
    const kept = [];
    for (let r = SIZE - 1; r >= 0; r -= 1) {
      if (!gone.has(key(r, c))) kept.push(board[r][c]);
    }
    let r = SIZE - 1;
    for (const letter of kept) {
      next[r][c] = letter;
      r -= 1;
    }
    while (r >= 0) {
      next[r][c] = randomLetter(rng);
      r -= 1;
    }
  }
  // Never strand the player: if the refill holds no word at all, plant one.
  if (!findAnyWord(next)) {
    const plantable = shuffled(rng, WORDS.filter((w) => w.length >= 4 && w.length <= 5));
    plantWord(next, rng, plantable[0]);
  }
  return next;
}
