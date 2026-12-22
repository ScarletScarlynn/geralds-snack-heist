import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createState,
  chooseSnack,
  advanceWobble,
  completeGrab,
  hasWon,
  nudgePosition,
  SHELF_BOUNDS,
} from '../src/heist.js';

const snacks = [
  { id: 'chips', position: 20 },
  { id: 'cookies', position: 35 },
  { id: 'gummies', position: 50 },
  { id: 'pretzels', position: 70 },
  { id: 'popcorn', position: 85 },
];

test('nudgePosition clamps to shelf boundaries', () => {
  assert.equal(nudgePosition(0, -10, SHELF_BOUNDS), SHELF_BOUNDS.min);
  assert.equal(nudgePosition(100, 10, SHELF_BOUNDS), SHELF_BOUNDS.max);
  assert.equal(nudgePosition(95, 25, SHELF_BOUNDS), SHELF_BOUNDS.max);
  assert.equal(nudgePosition(10, 5, SHELF_BOUNDS), 15);
});

test('nudgePosition tolerates messy input', () => {
  assert.equal(nudgePosition(20, 'fast'), 20);
  assert.equal(nudgePosition(20, null), 20);
  assert.equal(nudgePosition('nonsense', 5, SHELF_BOUNDS), SHELF_BOUNDS.min);
  assert.equal(nudgePosition(NaN, 5, SHELF_BOUNDS), SHELF_BOUNDS.min);
});

test('chooseSnack picks a targeted snack and wobbles toward it', () => {
  const state = createState(snacks);
  const result = chooseSnack(state, 0);
  assert.equal(result.ok, true);
  assert.equal(result.state.targetSnackIndex, 0);
  assert.equal(result.state.phase, 'wobbling');
  assert.equal(result.state.rePicks, 0);
  assert.equal(result.state.wobbleTo, snacks[0].position);
});

test('greedy re-picks are limited per heist', () => {
  let state = createState(snacks, { greedLimit: 3 });
  state = chooseSnack(state, 0).state;
  assert.equal(state.rePicks, 0);
  state = chooseSnack(state, 1).state;
  assert.equal(state.rePicks, 1);
  state = chooseSnack(state, 2).state;
  assert.equal(state.rePicks, 2);
  state = chooseSnack(state, 3).state;
  assert.equal(state.rePicks, 3);
  const rejected = chooseSnack(state, 4);
  assert.equal(rejected.ok, false);
  assert.equal(rejected.reason, 'greed-limit');
  assert.equal(rejected.state.rePicks, 3);
  assert.equal(rejected.state.targetSnackIndex, 3);
});

test('advanceWobble reaches target with enough time', () => {
  let state = createState(snacks);
  state = chooseSnack(state, 1).state;
  state = advanceWobble(state, 0.2).state;
  assert.equal(state.phase, 'wobbling');
  state = advanceWobble(state, 999).state;
  assert.equal(state.phase, 'reached');
  assert.equal(state.geraldPosition, snacks[1].position);
});

test('completeGrab logs snack and fills crumb jar to dawn', () => {
  let state = createState(snacks, { crumbTarget: 2 });
  state = chooseSnack(state, 0).state;
  state = advanceWobble(state, 999).state;
  state = completeGrab(state).state;
  assert.equal(state.crumbCount, 1);
  assert.equal(state.phase, 'idle');
  assert.equal(state.heistLog.length, 1);
  assert.equal(state.heistLog[0].snackId, 'chips');

  state = chooseSnack(state, 1).state;
  state = advanceWobble(state, 999).state;
  state = completeGrab(state).state;
  assert.equal(state.crumbCount, 2);
  assert.equal(state.phase, 'dawn');
  assert.equal(hasWon(state), true);
});

test('choosing same target during wobble does not increment rePicks', () => {
  let state = createState(snacks, { greedLimit: 3 });
  state = chooseSnack(state, 0).state;
  const result = chooseSnack(state, 0);
  assert.equal(result.ok, true);
  assert.equal(result.reason, 'same-target');
  assert.equal(result.state.rePicks, 0);
  assert.equal(result.state.targetSnackIndex, 0);
});

test('re-picking after reached respects greed limit', () => {
  let state = createState(snacks, { greedLimit: 0 });
  state = chooseSnack(state, 0).state;
  state = advanceWobble(state, 999).state;
  const result = chooseSnack(state, 1);
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'greed-limit');
  assert.equal(result.state.phase, 'reached');
});

test('chooseSnack rejects messy index input', () => {
  const state = createState(snacks);
  assert.equal(chooseSnack(state, '0').ok, false);
  assert.equal(chooseSnack(state, null).ok, false);
  assert.equal(chooseSnack(state, NaN).ok, false);
  assert.equal(chooseSnack(state, -1).ok, false);
  assert.equal(chooseSnack(state, 99).ok, false);
});
