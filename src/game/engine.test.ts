import { advance, catchEgg, createInitialState, missEgg, step } from './engine';
import type { GameState, Lane } from './types';

function withCoin(lane: Lane, lives = 3, wolfLane: Lane = 'topLeft'): GameState {
  return {
    ...createInitialState(),
    lives,
    wolfLane,
    eggs: [{ id: 1, lane, cell: 2 }],
    nextEggId: 2,
    stepsUntilSpawn: 5,
  };
}

describe('движок', () => {
  test('ловит монету, если Геральт стоит на той же дорожке', () => {
    const caught = catchEgg(withCoin('topLeft'), 1);

    expect(caught.score).toBe(1);
    expect(caught.lives).toBe(3);
    expect(caught.eggs).toHaveLength(0);
    expect(caught.status).toBe('playing');
    expect(step(withCoin('topLeft')).score).toBe(1);
  });

  test('промах забирает одну жизнь, партия продолжается', () => {
    const missed = missEgg(withCoin('topRight'), 1);

    expect(missed.score).toBe(0);
    expect(missed.lives).toBe(2);
    expect(missed.status).toBe('playing');
    expect(step(withCoin('topRight')).lives).toBe(2);
  });

  test('монета проходит клетки по одной, даже если кадр очень длинный', () => {
    const started = {
      ...withCoin('topLeft'),
      eggs: [{ id: 1, lane: 'topLeft' as const, cell: 0 }],
      stepIntervalMs: 320,
    };

    const first = advance(started, 5000, () => 0);
    const second = step(first, () => 0);
    const caught = step(second, () => 0);

    expect(first.eggs[0].cell).toBe(1);
    expect(second.eggs[0].cell).toBe(2);
    expect(caught.score).toBe(1);
    expect(caught.eggs).toHaveLength(0);
  });

  test('последняя жизнь заканчивает игру, и поле замирает', () => {
    const lost = step(withCoin('bottomLeft', 1));

    expect(lost.lives).toBe(0);
    expect(lost.status).toBe('lost');
    expect(step(lost)).toBe(lost);
    expect(missEgg(withCoin('bottomRight', 1), 1).status).toBe('lost');
  });
});
