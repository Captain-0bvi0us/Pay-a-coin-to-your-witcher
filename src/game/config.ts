import type { Lane, LaneSide } from './types';

export const gameConfig = {
  lives: 3,
  trackLength: 4,
  initialStepIntervalMs: 900,
  minStepIntervalMs: 320,
  speedUpEveryPoints: 10,
  stepIntervalShrinkMs: 70,
  spawnEverySteps: 2,
  initialStepsUntilSpawn: 1,
  maxTicksPerFrame: 1,
  initialWolfLane: 'topLeft' as const,
};

type LaneSetup = {
  lane: Lane;
  code: string;
  label: string;
  title: string;
  side: LaneSide;
};

export const laneSetups: LaneSetup[] = [
  { lane: 'topLeft', code: 'KeyQ', label: 'Q', title: 'Верхняя левая', side: 'left' },
  { lane: 'bottomLeft', code: 'KeyA', label: 'A', title: 'Нижняя левая', side: 'left' },
  { lane: 'topRight', code: 'KeyE', label: 'E', title: 'Верхняя правая', side: 'right' },
  { lane: 'bottomRight', code: 'KeyD', label: 'D', title: 'Нижняя правая', side: 'right' },
];

function cellIndexes(count: number): number[] {
  const cells: number[] = [];

  for (let cell = 0; cell < count; cell += 1) {
    cells.push(cell);
  }

  return cells;
}

export const travelCells = cellIndexes(gameConfig.trackLength - 1);

function collectLanes(): Lane[] {
  const list: Lane[] = [];

  for (let index = 0; index < laneSetups.length; index += 1) {
    list.push(laneSetups[index].lane);
  }

  return list;
}

export const lanes = collectLanes();

function findSetup(match: (setup: LaneSetup) => boolean): LaneSetup | null {
  for (let index = 0; index < laneSetups.length; index += 1) {
    const setup = laneSetups[index];

    if (match(setup)) {
      return setup;
    }
  }

  return null;
}

export function laneFromCode(code: string): Lane | null {
  const setup = findSetup((item) => item.code === code);

  if (setup === null) {
    return null;
  }

  return setup.lane;
}

export function laneLabel(lane: Lane): string {
  const setup = findSetup((item) => item.lane === lane);

  if (setup === null) {
    return '';
  }

  return setup.label;
}

export function laneTitle(lane: Lane): string {
  const setup = findSetup((item) => item.lane === lane);

  if (setup === null) {
    return '';
  }

  return setup.title;
}

export function laneSide(lane: Lane): LaneSide {
  const setup = findSetup((item) => item.lane === lane);

  if (setup === null) {
    return 'left';
  }

  return setup.side;
}
