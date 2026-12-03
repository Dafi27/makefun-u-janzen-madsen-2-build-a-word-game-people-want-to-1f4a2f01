// Everything the player sees: the board, the score bar, the word tray and
// the start / end screens. The engine owns the state; this file only draws it.
import { SIZE, key } from './grid.js';
import { currentWord, MIN_WORD } from './engine.js';

export function createView(doc) {
  const view = {
    score: doc.getElementById('score'),
    level: doc.getElementById('level'),
    streak: doc.getElementById('streak'),
    timeText: doc.getElementById('time-text'),
    timeFill: doc.getElementById('time-fill'),
    board: doc.getElementById('board'),
    word: doc.getElementById('word'),
    wordCount: doc.getElementById('word-count'),
    harvest: doc.getElementById('harvest'),
    clear: doc.getElementById('clear'),
    shuffle: doc.getElementById('shuffle'),
    hint: doc.getElementById('hint'),
    message: doc.getElementById('message'),
    found: doc.getElementById('found'),
    startScreen: doc.getElementById('start-screen'),
    endScreen: doc.getElementById('end-screen'),
    playButton: doc.getElementById('play'),
    againButton: doc.getElementById('again'),
    finalScore: doc.getElementById('final-score'),
    finalWords: doc.getElementById('final-words'),
    finalBest: doc.getElementById('final-best'),
    finalStreak: doc.getElementById('final-streak'),
    finalLevel: doc.getElementById('final-level'),
    tiles: [],
  };
  for (let r = 0; r < SIZE; r += 1) {
    for (let c = 0; c < SIZE; c += 1) {
      const tile = doc.createElement('button');
      tile.type = 'button';
      tile.className = 'tile';
      tile.dataset.r = String(r);
      tile.dataset.c = String(c);
      view.board.appendChild(tile);
      view.tiles.push(tile);
    }
  }
  return view;
}

function formatTime(seconds) {
  const whole = Math.ceil(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

export function render(state, view) {
  view.score.textContent = String(state.score);
  view.level.textContent = String(state.level);
  view.streak.textContent = `x${Math.min(Math.max(state.streak, 1), 5)}`;
  view.streak.classList.toggle('hot', state.streak >= 3);
  view.timeText.textContent = formatTime(state.timeLeft);
  view.timeFill.style.width = `${(state.timeLeft / 120) * 100}%`;
  view.timeFill.classList.toggle('low', state.timeLeft <= 20);

  const selected = new Set(state.selection.map(([r, c]) => key(r, c)));
  const order = new Map(state.selection.map(([r, c], i) => [key(r, c), i + 1]));
  view.tiles.forEach((tile, i) => {
    const r = Math.floor(i / SIZE);
    const c = i % SIZE;
    const k = key(r, c);
    tile.textContent = state.board[r][c];
    tile.classList.toggle('selected', selected.has(k));
    tile.classList.toggle('bloom', !!state.bloom && state.bloom[0] === r && state.bloom[1] === c);
    tile.classList.toggle('bad', state.invalidFlash > 0 && selected.has(k));
    const n = order.get(k);
    tile.dataset.order = n ? String(n) : '';
    tile.setAttribute('aria-label', `Tile ${state.board[r][c]} row ${r + 1} column ${c + 1}${n ? `, ${n} in word` : ''}`);
  });

  const word = currentWord(state);
  view.word.textContent = word || '—';
  view.wordCount.textContent = word ? `${word.length} letters` : 'tap tiles to spell';
  view.harvest.disabled = word.length < MIN_WORD || state.screen !== 'play';
  view.clear.disabled = word.length === 0 || state.screen !== 'play';
  view.shuffle.disabled = state.screen !== 'play';
  view.hint.disabled = state.screen !== 'play' || state.hintsLeft <= 0;
  view.hint.textContent = `Hint (-10) · ${state.hintsLeft} left`;

  view.message.textContent = state.message;
  view.message.className = `message ${state.messageKind}`.trim();

  const recent = state.wordsFound.slice(-8).reverse();
  view.found.innerHTML = recent.length === 0
    ? '<li class="empty">No harvest yet — find your first word!</li>'
    : recent.map(({ word: w, points }) => `<li><b>${w}</b> <span>+${points}</span></li>`).join('');

  view.startScreen.hidden = state.screen !== 'start';
  view.endScreen.hidden = state.screen !== 'end';
  if (state.screen === 'end') {
    view.finalScore.textContent = String(state.score);
    view.finalWords.textContent = String(state.wordsFound.length);
    view.finalBest.textContent = state.bestWord ? `${state.bestWord.word} (+${state.bestWord.points})` : '—';
    view.finalStreak.textContent = `x${state.bestStreak}`;
    view.finalLevel.textContent = String(state.level);
  }
}
