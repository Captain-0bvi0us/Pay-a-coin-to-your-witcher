export type Lane = 'topLeft' | 'bottomLeft' | 'topRight' | 'bottomRight';

export type LaneSide = 'left' | 'right';

export type GameStatus = 'playing' | 'lost';

export type Egg = {
  id: number;
  lane: Lane;
  cell: number;
};

export type GameState = {
  status: GameStatus;
  wolfLane: Lane;
  eggs: Egg[];
  score: number;
  lives: number;
  nextEggId: number;
  stepIntervalMs: number;
  accumulatorMs: number;
  stepsUntilSpawn: number;
};

export type RandomSource = () => number;
