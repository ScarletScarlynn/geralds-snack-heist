import {
  createState,
  chooseSnack,
  advanceWobble,
  completeGrab,
  hasWon,
  DEFAULT_GREED_LIMIT,
  DEFAULT_CRUMB_TARGET,
} from './heist.js';
import { initAudio, playReach, playGrab, playDawn } from './audio.js';

const SNACKS = [
  { id: 'chips', position: 20, label: 'Chips', emoji: '🍟' },
  { id: 'cookies', position: 35, label: 'Cookies', emoji: '🍪' },
  { id: 'gummies', position: 50, label: 'Gummies', emoji: '🐻' },
  { id: 'pretzels', position: 70, label: 'Pretzels', emoji: '🥨' },
  { id: 'popcorn', position: 85, label: 'Popcorn', emoji: '🍿' },
];

const app = document.getElementById('app');
let state = createState(SNACKS, { greedLimit: DEFAULT_GREED_LIMIT, crumbTarget: DEFAULT_CRUMB_TARGET });
let snackButtons = [];
let shelfEl, geraldStatusEl, geraldFigureEl, jarFillEl, jarLabelEl, caseListEl, dawnCalloutEl, resetBtn;
let lastTimestamp = 0;
let rafId = null;

function snackLabelById(id) {
  const snack = SNACKS.find(s => s.id === id);
  return snack ? snack.label : id;
}

function render() {
  snackButtons.forEach((btn, index) => {
    btn.classList.toggle('target', index === state.targetSnackIndex && state.phase !== 'idle' && state.phase !== 'dawn');
  });

  geraldFigureEl.classList.toggle('sleepy', state.phase === 'dawn');

  let status = 'Gerald is pacing, eyeing the snacks.';
  if (state.phase === 'wobbling' && state.targetSnackIndex !== null) {
    status = `Gerald is wobbling toward ${snackLabelById(SNACKS[state.targetSnackIndex].id)}...`;
  } else if (state.phase === 'reached' && state.targetSnackIndex !== null) {
    status = `Gerald reached ${snackLabelById(SNACKS[state.targetSnackIndex].id)}.`;
  } else if (state.phase === 'dawn') {
    status = 'Dawn has come. Gerald is full of crumbs.';
  }
  geraldStatusEl.textContent = status;

  const fillPercent = (state.crumbCount / state.crumbTarget) * 100;
  jarFillEl.style.height = `${fillPercent}%`;
  jarLabelEl.textContent = `${state.crumbCount} / ${state.crumbTarget}`;

  caseListEl.innerHTML = '';
  if (state.heistLog.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'No heists logged yet. Gerald is sniffing around the break room.';
    caseListEl.appendChild(empty);
  } else {
    const newestFirst = [...state.heistLog].reverse();
    newestFirst.forEach((entry) => {
      const card = document.createElement('div');
      card.className = 'case-card';
      card.textContent = `Heist #${entry.heistNumber}: ${snackLabelById(entry.snackId)} snatched from shelf position ${entry.position}. Gerald wobbled to ${entry.at.toFixed(1)}. The break room is none the wiser.`;
      caseListEl.appendChild(card);
    });
  }

  dawnCalloutEl.hidden = !hasWon(state);
  if (hasWon(state)) {
    dawnCalloutEl.textContent = 'Dawn breaks. The joint jar is full of crumbs. Gerald has won the heist.';
  }
}

function buildApp() {
  app.innerHTML = '';

  const h1 = document.createElement('h1');
  h1.textContent = "Gerald's Snack Heist";
  app.appendChild(h1);

  shelfEl = document.createElement('div');
  shelfEl.className = 'shelf';
  SNACKS.forEach((snack, index) => {
    const btn = document.createElement('button');
    btn.className = 'snack-btn';
    btn.textContent = `${snack.emoji} ${snack.label}`;
    btn.addEventListener('click', () => onSnackClick(index));
    shelfEl.appendChild(btn);
    snackButtons.push(btn);
  });
  app.appendChild(shelfEl);

  const geraldContainer = document.createElement('div');
  geraldContainer.className = 'gerald';
  geraldFigureEl = document.createElement('div');
  geraldFigureEl.className = 'gerald-figure';
  geraldFigureEl.innerHTML = `
    <div class="gerald-head">
      <div class="gerald-ears"></div>
      <div class="gerald-eye left"></div>
      <div class="gerald-eye right"></div>
      <div class="gerald-nose"></div>
    </div>
  `;
  geraldStatusEl = document.createElement('span');
  geraldStatusEl.className = 'gerald-status';
  geraldContainer.appendChild(geraldFigureEl);
  geraldContainer.appendChild(geraldStatusEl);
  app.appendChild(geraldContainer);

  const jarArea = document.createElement('div');
  jarArea.className = 'jar-area';
  const jar = document.createElement('div');
  jar.className = 'jar';
  jarFillEl = document.createElement('div');
  jarFillEl.className = 'jar-fill';
  jarFillEl.style.height = '0%';
  jar.appendChild(jarFillEl);
  jarLabelEl = document.createElement('div');
  jarLabelEl.className = 'jar-label';
  jar.appendChild(jarLabelEl);
  jarArea.appendChild(jar);
  app.appendChild(jarArea);

  caseListEl = document.createElement('div');
  caseListEl.className = 'case-list';
  app.appendChild(caseListEl);

  dawnCalloutEl = document.createElement('div');
  dawnCalloutEl.className = 'dawn-callout';
  dawnCalloutEl.hidden = true;
  app.appendChild(dawnCalloutEl);

  resetBtn = document.createElement('button');
  resetBtn.className = 'reset-btn';
  resetBtn.textContent = 'Reset Heist';
  resetBtn.addEventListener('click', resetHeist);
  app.appendChild(resetBtn);

  render();

  lastTimestamp = 0;
  rafId = requestAnimationFrame(gameLoop);
}

function onSnackClick(index) {
  initAudio();
  if (hasWon(state)) return;
  const result = chooseSnack(state, index);
  if (result.ok) {
    state = result.state;
    render();
  } else if (result.reason === 'greed-limit') {
    geraldStatusEl.textContent = 'Gerald is too greedy right now.';
  }
}

function gameLoop(timestamp) {
  if (!lastTimestamp) lastTimestamp = timestamp;
  const dt = (timestamp - lastTimestamp) / 1000;
  lastTimestamp = timestamp;

  if (state.phase === 'wobbling') {
    const adv = advanceWobble(state, dt);
    state = adv.state;
    if (state.phase === 'reached') {
      playReach();
      const grab = completeGrab(state);
      state = grab.state;
      playGrab();
      if (hasWon(state)) {
        playDawn();
      }
    }
    render();
  }

  rafId = requestAnimationFrame(gameLoop);
}

function resetHeist() {
  state = createState(SNACKS, { greedLimit: DEFAULT_GREED_LIMIT, crumbTarget: DEFAULT_CRUMB_TARGET });
  snackButtons.forEach(btn => btn.classList.remove('target'));
  render();
}

buildApp();
