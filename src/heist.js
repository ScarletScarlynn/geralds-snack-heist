export const SHELF_BOUNDS = Object.freeze({ min: 0, max: 100 });
export const WOBBLE_SPEED = 35;
export const WOBBLE_CYCLES = 2;
export const WOBBLE_AMPLITUDE = 4;
export const DEFAULT_GREED_LIMIT = 3;
export const DEFAULT_CRUMB_TARGET = 10;

function clamp(value, min, max) {
  if (min > max) {
    [min, max] = [max, min];
  }
  return Math.min(Math.max(value, min), max);
}

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

function safeShelfBounds(options) {
  if (
    options &&
    isFiniteNumber(options.shelfBounds?.min) &&
    isFiniteNumber(options.shelfBounds?.max)
  ) {
    return { min: options.shelfBounds.min, max: options.shelfBounds.max };
  }
  return { min: SHELF_BOUNDS.min, max: SHELF_BOUNDS.max };
}

export function createState(snacks, options = {}) {
  const shelfBounds = safeShelfBounds(options);
  const safeSnacks = Array.isArray(snacks) ? snacks : [];
  const state = {
    snacks: safeSnacks.map((snack, index) => ({
      id: snack && (snack.id !== undefined && snack.id !== null) ? snack.id : `snack-${index}`,
      position: isFiniteNumber(snack?.position) ? clamp(snack.position, shelfBounds.min, shelfBounds.max) : shelfBounds.min,
    })),
    geraldPosition: shelfBounds.min,
    targetSnackIndex: null,
    wobbleFrom: shelfBounds.min,
    wobbleTo: shelfBounds.min,
    wobbleProgress: 1,
    phase: 'idle',
    rePicks: 0,
    greedLimit: isFiniteNumber(options.greedLimit) ? Math.max(0, options.greedLimit) : DEFAULT_GREED_LIMIT,
    crumbCount: 0,
    crumbTarget: isFiniteNumber(options.crumbTarget) ? Math.max(1, options.crumbTarget) : DEFAULT_CRUMB_TARGET,
    heistLog: [],
    lastReason: null,
  };
  return state;
}

export function nudgePosition(position, delta, bounds = SHELF_BOUNDS) {
  const safeBounds = safeShelfBounds({ shelfBounds: bounds });
  if (!isFiniteNumber(position)) {
    return safeBounds.min;
  }
  const start = position;
  const change = isFiniteNumber(delta) ? delta : 0;
  return clamp(start + change, safeBounds.min, safeBounds.max);
}

export function chooseSnack(state, index) {
  if (!state || !Array.isArray(state.snacks)) {
    return { state, ok: false, reason: 'invalid-state' };
  }
  if (!Number.isInteger(index) || index < 0 || index >= state.snacks.length) {
    return { state, ok: false, reason: 'invalid-snack' };
  }
  if (state.phase === 'dawn') {
    return { state, ok: false, reason: 'dawn' };
  }
  const snack = state.snacks[index];
  if (state.targetSnackIndex !== null) {
    if (state.targetSnackIndex === index) {
      return { state, ok: true, reason: 'same-target' };
    }
    if (state.phase === 'wobbling' || state.phase === 'reached') {
      if (state.rePicks >= state.greedLimit) {
        return { state, ok: false, reason: 'greed-limit' };
      }
      return {
        state: {
          ...state,
          targetSnackIndex: index,
          wobbleFrom: state.geraldPosition,
          wobbleTo: snack.position,
          wobbleProgress: 0,
          phase: 'wobbling',
          rePicks: state.rePicks + 1,
          lastReason: 're-pick',
        },
        ok: true,
      };
    }
  }
  return {
    state: {
      ...state,
      targetSnackIndex: index,
      wobbleFrom: state.geraldPosition,
      wobbleTo: snack.position,
      wobbleProgress: 0,
      rePicks: 0,
      phase: 'wobbling',
      lastReason: 'new-target',
    },
    ok: true,
  };
}

export function advanceWobble(state, dt) {
  if (state.phase !== 'wobbling' || state.targetSnackIndex === null) {
    return { state, ok: false, reason: 'not-wobbling' };
  }
  const safeDt = isFiniteNumber(dt) ? Math.max(0, dt) : 0;
  const distance = Math.abs(state.wobbleTo - state.wobbleFrom);
  const duration = distance > 0 ? distance / WOBBLE_SPEED : 0.0001;
  const nextProgress = Math.min(1, state.wobbleProgress + safeDt / duration);
  const nextState = {
    ...state,
    wobbleProgress: nextProgress,
  };
  if (nextProgress >= 1) {
    nextState.phase = 'reached';
    nextState.geraldPosition = state.wobbleTo;
    nextState.wobbleProgress = 1;
  } else {
    const base = state.wobbleFrom + (state.wobbleTo - state.wobbleFrom) * nextProgress;
    const wobble = Math.sin(nextProgress * Math.PI * WOBBLE_CYCLES) * WOBBLE_AMPLITUDE * (1 - nextProgress);
    nextState.geraldPosition = base + wobble;
  }
  return { state: nextState, ok: true };
}

export function completeGrab(state) {
  if (state.phase !== 'reached' || state.targetSnackIndex === null) {
    return { state, ok: false, reason: 'not-reached' };
  }
  const snack = state.snacks[state.targetSnackIndex];
  const crumbCount = state.crumbCount + 1;
  const heistLog = [
    ...state.heistLog,
    {
      snackId: snack.id,
      position: snack.position,
      heistNumber: state.heistLog.length + 1,
      at: state.geraldPosition,
    },
  ];
  const phase = crumbCount >= state.crumbTarget ? 'dawn' : 'idle';
  return {
    state: {
      ...state,
      crumbCount,
      heistLog,
      phase,
      targetSnackIndex: null,
      wobbleProgress: 1,
      rePicks: 0,
      lastReason: 'grabbed',
    },
    ok: true,
  };
}

export function hasWon(state) {
  return state.crumbCount >= state.crumbTarget || state.phase === 'dawn';
}

export const isDawn = hasWon;
