// Bootstrap: wire the engine to the page, run the clock, and honour the
// ?shot= query used for the entry's screenshots.
import { newGame, startRound, tapTile, clearSelection, submitWord, shuffleBoard, useHint, tick } from './engine.js';
import { createView, render } from './render.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isInteger(seedParam) && seedParam > 0 ? seedParam : (Date.now() % 2147483647);
const shot = params.get('shot');

const state = newGame(seed);
const view = createView(document);

function draw() {
  render(state, view);
}

view.tiles.forEach((tile) => {
  tile.addEventListener('click', () => {
    tapTile(state, Number(tile.dataset.r), Number(tile.dataset.c));
    draw();
  });
});

view.harvest.addEventListener('click', () => {
  submitWord(state);
  draw();
});

view.clear.addEventListener('click', () => {
  clearSelection(state);
  draw();
});

view.shuffle.addEventListener('click', () => {
  shuffleBoard(state);
  draw();
});

view.hint.addEventListener('click', () => {
  useHint(state);
  draw();
});

view.playButton.addEventListener('click', () => {
  startRound(state);
  draw();
});

view.againButton.addEventListener('click', () => {
  const fresh = newGame((Date.now() % 2147483647) || 1);
  Object.keys(state).forEach((k) => delete state[k]);
  Object.assign(state, fresh);
  startRound(state);
  draw();
});

// Keyboard: Enter harvests, Backspace clears, H hints, S shuffles.
document.addEventListener('keydown', (event) => {
  if (state.screen !== 'play') return;
  if (event.key === 'Enter') {
    submitWord(state);
    draw();
  } else if (event.key === 'Backspace') {
    clearSelection(state);
    draw();
  } else if (event.key === 'h' || event.key === 'H') {
    useHint(state);
    draw();
  } else if (event.key === 's' || event.key === 'S') {
    shuffleBoard(state);
    draw();
  }
});

// The round clock: one tick every 250 ms, so the timer bar moves smoothly.
let last = Date.now();
setInterval(() => {
  const now = Date.now();
  const elapsed = (now - last) / 1000;
  last = now;
  if (state.screen === 'play') {
    tick(state, elapsed);
    draw();
  }
}, 250);

if (shot === 'start' || shot === 'play' || shot === 'end') {
  applyShot(state, shot);
}

draw();
// Expose the state for the shot states and for debugging in the console.
window.__wordHarvest = state;
