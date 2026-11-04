import type { Egg, GameState, Lane } from '../../game/types';

export type Resolved = {
  caught: number;
  missed: Lane[];
};

function removedEggs(previous: Egg[], next: Egg[]): Egg[] {
  const removed: Egg[] = [];

  for (let index = 0; index < previous.length; index += 1) {
    const egg = previous[index];
    let remains = false;

    for (let nextIndex = 0; nextIndex < next.length; nextIndex += 1) {
      if (next[nextIndex].id === egg.id) {
        remains = true;
      }
    }

    if (!remains) {
      removed.push(egg);
    }
  }

  return removed;
}

export function splitResolved(previous: GameState, next: GameState): Resolved {
  const removed = removedEggs(previous.eggs, next.eggs);
  const missed: Lane[] = [];
  let caught = 0;

  for (let index = 0; index < removed.length; index += 1) {
    const egg = removed[index];

    if (egg.lane === previous.wolfLane) {
      caught += 1;
    } else {
      missed.push(egg.lane);
    }
  }

  return { caught, missed };
}
