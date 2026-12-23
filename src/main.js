import {
  createState,
  chooseSnack,
  advanceWobble,
  completeGrab,
  hasWon,
  nudgePosition,
  SHELF_BOUNDS,
  DEFAULT_GREED_LIMIT,
  DEFAULT_CRUMB_TARGET,
} from './heist.js';
import { initAudio, playReach, playGrab, playDawn } from './audio.js';
import { drawScene, getSnackIndexAtPoint } from './shelf.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const SNACKS = [
  { id: 'chips', position: 20 },
  { id: 'cookies', position: 35 },
  { id: 'gummies', position: 50 },
  { id: 'pretzels', position: 70 },
  { id: 'popcorn', position: 85 },
];

let state = createState(SNACKS, {
  greedLimit: DEFAULT_GREED_LIMIT,
  crumbTarget: DEFAULT_CRUMB_TARGET,
});
let reachedStart = null;
let lastTimestamp = null;

function getCanvasPoint(e) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const clientX = e.clientX ?? (e.touches?.[0]?.clientX ?? 0);
  const clientY = e.clientY ?? (e.touches?.[0]?.clientY ?? 0);
  return { x: (clientX - rect.left) * scaleX, y: (clientY - rect.top) * scaleY };
}

function onPointerDown(e) {
  e.preventDefault();
  initAudio();
  if (hasWon(state)) return;
  const point = getCanvasPoint(e);
  const index = getSnackIndexAtPoint(state, point.x, point.y, canvas.width, canvas.height);
  if (index === -1) return;
  const result = chooseSnack(state, index);
  if (result.ok) {
    state = result.state;
    if (state.phase !== 'reached') reachedStart = null;
    render();
  }
}

function onKeyDown(e) {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  e.preventDefault();
  initAudio();
  if (hasWon(state) || state.phase === 'wobbling' || state.phase === 'reached') return;
  const delta = e.key === 'ArrowLeft' ? -5 : 5;
  state = {
    ...state,
    geraldPosition: nudgePosition(state.geraldPosition, delta, SHELF_BOUNDS),
  };
  render();
}

function completeGrabAfterReached(timestamp) {
  if (reachedStart === null) return;
  if (timestamp - reachedStart >= 300) {
    const result = completeGrab(state);
    state = result.state;
    playGrab();
    reachedStart = null;
    if (hasWon(state)) {
      playDawn();
    }
    render();
  }
}

function gameLoop(timestamp) {
  if (lastTimestamp === null) lastTimestamp = timestamp;
  const dt = (timestamp - lastTimestamp) / 1000;
  lastTimestamp = timestamp;

  if (state.phase === 'wobbling') {
    const adv = advanceWobble(state, dt);
    state = adv.state;
    if (state.phase === 'reached') {
      playReach();
      reachedStart = timestamp;
    }
    render();
  } else if (state.phase === 'reached') {
    completeGrabAfterReached(timestamp);
  }

  drawScene(ctx, state, canvas.width, canvas.height);
  requestAnimationFrame(gameLoop);
}

function resetHeist() {
  state = createState(SNACKS, {
    greedLimit: DEFAULT_GREED_LIMIT,
    crumbTarget: DEFAULT_CRUMB_TARGET,
  });
  reachedStart = null;
  lastTimestamp = null;
  render();
}

function render() {
  drawScene(ctx, state, canvas.width, canvas.height);
}

canvas.addEventListener('pointerdown', onPointerDown);
window.addEventListener('keydown', onKeyDown);
document.getElementById('resetHeist').addEventListener('click', resetHeist);

render();
requestAnimationFrame(gameLoop);
