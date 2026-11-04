import classNames from 'classnames';
import { useEffect, useRef, useState } from 'react';

import coinUrl from '../../assets/images/coin.png';
import fallenCoinUrl from '../../assets/images/fallen-coin.png';
import geraltHighUrl from '../../assets/images/geralt-high.png';
import geraltLowUrl from '../../assets/images/geralt-low.png';
import geraltRunUrl from '../../assets/images/geralt-run.png';
import lifeUrl from '../../assets/images/life.png';
import sackUrl from '../../assets/images/sack.png';
import getCoinUrl from '../../assets/sound/getcoin.wav';
import lostCoinUrl from '../../assets/sound/lostcoin.wav';
import { gameConfig, laneFromCode, laneLabel, laneSide, laneTitle, lanes } from '../../game/config';
import { advance, createInitialState, setWolfLane } from '../../game/engine';
import type { Egg, GameState, Lane, LaneSide } from '../../game/types';
import { Device } from '../Device';
import { playEffect, warmEffect } from '../sound';

import style from './GameScreen.module.less';
import {
  actorLeft,
  actorTop,
  actorWidth,
  coinPoint,
  coinWidth,
  fallenPoint,
  isUpperLane,
  plankPoints,
  runMs,
  sackPoint,
  sackWidth,
  shelfPoints,
} from './layout';
import { splitResolved } from './resolve';

type GameScreenProps = {
  onLose: (score: number) => void;
};

type DroppedCoin = {
  id: number;
  lane: Lane;
};

const catchVolume = 0.22;
const missVolume = 1;
const dropMs = 900;

type ControlProps = {
  lane: Lane;
  active: boolean;
  onChoose: (lane: Lane) => void;
};

const arrows: Record<Lane, string> = {
  topLeft: '◤',
  bottomLeft: '◣',
  topRight: '◥',
  bottomRight: '◢',
};

function applyLane(currentRef: { current: GameState }, publish: (state: GameState) => void, lane: Lane): void {
  const next = setWolfLane(currentRef.current, lane);

  if (next === currentRef.current) {
    return;
  }

  currentRef.current = next;
  publish(next);
}

function hasVisibleChange(previous: GameState, next: GameState): boolean {
  return (
    previous.eggs !== next.eggs ||
    previous.score !== next.score ||
    previous.lives !== next.lives ||
    previous.status !== next.status ||
    previous.wolfLane !== next.wolfLane
  );
}

const Lives = ({ lives }: { lives: number }) => {
  const marks: JSX.Element[] = [];

  for (let index = 0; index < gameConfig.lives; index += 1) {
    marks.push(
      <img key={index} className={classNames(style.life, index >= lives && style.lifeLost)} src={lifeUrl} alt="" />,
    );
  }

  return (
    <span className={style.lives} aria-label={`Жизни: ${lives}`}>
      {marks}
    </span>
  );
};

const Scenery = () => (
  <>
    <div className={style.ground} />
    <svg className={style.planks} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {lanes.map((lane) => (
        <g key={lane}>
          <polygon className={style.plank} points={shelfPoints(lane)} />
          <polygon className={style.plank} points={plankPoints(lane)} />
        </g>
      ))}
    </svg>
    {lanes.map((lane) => {
      const point = sackPoint(lane);

      return (
        <img
          key={lane}
          className={classNames(style.sack, laneSide(lane) === 'right' && style.mirrored)}
          style={{ left: `${point.x}%`, top: `${point.y}%`, width: `${sackWidth}%` }}
          src={sackUrl}
          alt=""
        />
      );
    })}
  </>
);

const Coins = ({ eggs }: { eggs: Egg[] }) => (
  <>
    {eggs.map((egg) => {
      const point = coinPoint(egg.lane, egg.cell);
      const turn = laneSide(egg.lane) === 'left' ? 90 : -90;

      return (
        <img
          key={egg.id}
          className={style.coin}
          style={{
            left: `${point.x}%`,
            top: `${point.y}%`,
            width: `${coinWidth}%`,
            transform: `translate(-50%, -50%) rotate(${egg.cell * turn}deg)`,
          }}
          src={coinUrl}
          alt=""
        />
      );
    })}
  </>
);

const Control = ({ lane, active, onChoose }: ControlProps) => (
  <button
    type="button"
    className={classNames(style.control, active && style.controlActive)}
    aria-label={laneTitle(lane)}
    aria-pressed={active}
    onPointerDown={(event) => {
      if (event.button !== 0) {
        return;
      }

      event.preventDefault();
      onChoose(lane);
    }}
    onClick={() => onChoose(lane)}
  >
    <span className={style.arrow}>{arrows[lane]}</span>
    <span className={style.key}>{laneLabel(lane)}</span>
  </button>
);

function useRunning(side: LaneSide): boolean {
  const previousSide = useRef(side);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (previousSide.current === side) {
      return undefined;
    }

    previousSide.current = side;
    setRunning(true);
    const timer = window.setTimeout(() => setRunning(false), runMs);

    return () => window.clearTimeout(timer);
  }, [side]);

  return running;
}

function geraltSprite(running: boolean, lane: Lane): string {
  if (running) {
    return geraltRunUrl;
  }

  return isUpperLane(lane) ? geraltHighUrl : geraltLowUrl;
}

export const GameScreen = ({ onLose }: GameScreenProps) => {
  const stateRef = useRef<GameState>(createInitialState());
  const [snapshot, setSnapshot] = useState<GameState>(stateRef.current);
  const [drops, setDrops] = useState<DroppedCoin[]>([]);
  const dropId = useRef(1);
  const dropTimers = useRef<number[]>([]);
  const lane = snapshot.wolfLane;
  const side = laneSide(lane);
  const running = useRunning(side);

  useEffect(() => {
    warmEffect(getCoinUrl);
    warmEffect(lostCoinUrl);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const nextLane = laneFromCode(event.code);

      if (nextLane === null) {
        return;
      }

      event.preventDefault();
      applyLane(stateRef, setSnapshot, nextLane);
    };

    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(
    () => () => {
      dropTimers.current.forEach((timer) => window.clearTimeout(timer));
    },
    [],
  );

  useEffect(() => {
    let frameId = 0;
    let lastTime = performance.now();
    let active = true;
    const loop = (now: number) => {
      if (!active) {
        return;
      }

      const previous = stateRef.current;
      const next = advance(previous, now - lastTime);
      lastTime = now;
      stateRef.current = next;

      if (hasVisibleChange(previous, next)) {
        const resolved = splitResolved(previous, next);

        if (resolved.caught > 0) {
          playEffect(getCoinUrl, catchVolume);
        }

        resolved.missed.forEach((missedLane) => {
          const id = dropId.current;
          dropId.current += 1;
          playEffect(lostCoinUrl, missVolume);
          setDrops((current) => current.concat({ id, lane: missedLane }));
          const timer = window.setTimeout(() => {
            setDrops((current) => current.filter((drop) => drop.id !== id));
          }, dropMs);
          dropTimers.current.push(timer);
        });

        setSnapshot(next);
      }

      if (next.status === 'lost') {
        onLose(next.score);
        return;
      }

      frameId = window.requestAnimationFrame(loop);
    };

    frameId = window.requestAnimationFrame(loop);

    return () => {
      active = false;
      window.cancelAnimationFrame(frameId);
    };
  }, [onLose]);

  const chooseLane = (nextLane: Lane) => {
    applyLane(stateRef, setSnapshot, nextLane);
  };
  const control = (controlLane: Lane) => (
    <Control lane={controlLane} active={lane === controlLane} onChoose={chooseLane} />
  );

  return (
    <Device>
      <div className={style.console}>
        <div className={classNames(style.controls, style.controlsLeft)}>
          {control('topLeft')}
          {control('bottomLeft')}
        </div>
        <div className={style.field}>
          <Scenery />
          <Coins eggs={snapshot.eggs} />
          {drops.map((drop) => {
            const point = fallenPoint(drop.lane);

            return (
              <img
                key={drop.id}
                className={style.fallen}
                style={{ left: `${point.x}%`, top: `${point.y}%` }}
                src={fallenCoinUrl}
                alt=""
              />
            );
          })}
          <img
            className={classNames(style.actor, side === 'right' && style.mirrored)}
            style={{ left: `${actorLeft(side)}%`, top: `${actorTop}%`, width: `${actorWidth}%` }}
            src={geraltSprite(running, lane)}
            alt="Геральт"
          />
          <div className={style.hud}>
            <span className={style.score}>{snapshot.score}</span>
            <Lives lives={snapshot.lives} />
          </div>
        </div>
        <div className={classNames(style.controls, style.controlsRight)}>
          {control('topRight')}
          {control('bottomRight')}
        </div>
      </div>
      <p className={style.caption}>Используйте клавиши Q, A, E, D для управления корзиной</p>
    </Device>
  );
};
