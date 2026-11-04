import { gameConfig, lanes } from './config';
import type { Egg, GameState, GameStatus, Lane, RandomSource } from './types';

function hasEggAt(eggs: Egg[], lane: Lane, cell: number): boolean {
  for (let index = 0; index < eggs.length; index += 1) {
    const egg = eggs[index];

    if (egg.lane === lane && egg.cell === cell) {
      return true;
    }
  }

  return false;
}

function withoutEgg(eggs: Egg[], eggId: number): Egg[] {
  return eggs.filter((egg) => egg.id !== eggId);
}

export function intervalForScore(score: number): number {
  const speedUps = Math.floor(score / gameConfig.speedUpEveryPoints);
  const shrunk = gameConfig.initialStepIntervalMs - speedUps * gameConfig.stepIntervalShrinkMs;

  return Math.max(gameConfig.minStepIntervalMs, shrunk);
}

export function createInitialState(): GameState {
  return {
    status: 'playing',
    wolfLane: gameConfig.initialWolfLane,
    eggs: [],
    score: 0,
    lives: gameConfig.lives,
    nextEggId: 1,
    stepIntervalMs: gameConfig.initialStepIntervalMs,
    accumulatorMs: 0,
    stepsUntilSpawn: gameConfig.initialStepsUntilSpawn,
  };
}

export function setWolfLane(state: GameState, lane: Lane): GameState {
  if (state.status !== 'playing' || state.wolfLane === lane) {
    return state;
  }

  return {
    ...state,
    wolfLane: lane,
  };
}

export function catchEgg(state: GameState, eggId: number): GameState {
  const eggs = withoutEgg(state.eggs, eggId);

  if (eggs.length === state.eggs.length) {
    return state;
  }

  const score = state.score + 1;

  return {
    ...state,
    eggs,
    score,
    stepIntervalMs: intervalForScore(score),
  };
}

export function missEgg(state: GameState, eggId: number): GameState {
  const eggs = withoutEgg(state.eggs, eggId);

  if (eggs.length === state.eggs.length) {
    return state;
  }

  const lives = Math.max(0, state.lives - 1);
  const status: GameStatus = lives <= 0 ? 'lost' : state.status;

  return {
    ...state,
    eggs,
    lives,
    status,
  };
}

export function spawnEgg(state: GameState, lane: Lane): GameState {
  if (state.status !== 'playing' || hasEggAt(state.eggs, lane, 0)) {
    return state;
  }

  const egg: Egg = {
    id: state.nextEggId,
    lane,
    cell: 0,
  };

  return {
    ...state,
    eggs: state.eggs.concat(egg),
    nextEggId: state.nextEggId + 1,
  };
}

function pickLane(random: RandomSource): Lane {
  const scaled = Math.floor(random() * lanes.length);

  if (scaled > 0 && scaled < lanes.length) {
    return lanes[scaled];
  }

  return lanes[0];
}

function moveEggToCell(state: GameState, eggId: number, cell: number): GameState {
  const eggs = state.eggs.map((egg) => {
    if (egg.id !== eggId) {
      return egg;
    }

    return {
      id: egg.id,
      lane: egg.lane,
      cell,
    };
  });

  return {
    ...state,
    eggs,
  };
}

function moveEggs(state: GameState): GameState {
  let next = state;
  const { eggs, wolfLane } = state;
  const catchCell = gameConfig.trackLength - 1;

  for (let index = 0; index < eggs.length; index += 1) {
    const egg = eggs[index];
    const destination = egg.cell + 1;

    if (destination >= catchCell) {
      next = wolfLane === egg.lane ? catchEgg(next, egg.id) : missEgg(next, egg.id);
    } else {
      next = moveEggToCell(next, egg.id, destination);
    }
  }

  return next;
}

function maybeSpawn(state: GameState, random: RandomSource): GameState {
  if (state.status !== 'playing') {
    return state;
  }

  const stepsUntilSpawn = state.stepsUntilSpawn - 1;

  if (stepsUntilSpawn > 0) {
    return {
      ...state,
      stepsUntilSpawn,
    };
  }

  const readyToSpawn = {
    ...state,
    stepsUntilSpawn: gameConfig.spawnEverySteps,
  };
  const spawned = spawnEgg(readyToSpawn, pickLane(random));

  if (spawned === readyToSpawn) {
    return {
      ...state,
      stepsUntilSpawn: 1,
    };
  }

  return spawned;
}

export function step(state: GameState, random: RandomSource = Math.random): GameState {
  if (state.status !== 'playing') {
    return state;
  }

  return maybeSpawn(moveEggs(state), random);
}

export function advance(state: GameState, dtMs: number, random: RandomSource = Math.random): GameState {
  if (state.status !== 'playing' || dtMs <= 0) {
    return state;
  }

  let accumulatorMs = state.accumulatorMs + dtMs;
  let current = state;
  let ticks = 0;

  while (
    accumulatorMs >= current.stepIntervalMs &&
    current.status === 'playing' &&
    ticks < gameConfig.maxTicksPerFrame
  ) {
    accumulatorMs -= current.stepIntervalMs;
    current = step(current, random);
    ticks += 1;
  }

  if (ticks >= gameConfig.maxTicksPerFrame) {
    return {
      ...current,
      accumulatorMs: 0,
    };
  }

  return {
    ...current,
    accumulatorMs,
  };
}
