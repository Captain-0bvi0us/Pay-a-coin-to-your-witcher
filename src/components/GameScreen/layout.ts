import { gameConfig, laneSide } from '../../game/config';
import type { Lane, LaneSide } from '../../game/types';

export type Point = {
  x: number;
  y: number;
};

const fieldAspect = 16 / 10;
const art = { width: 72, height: 60 };
const basketMouth = { x: 15, highY: 12, lowY: 44 };
const catchX = 26;
const chuteStartX = 11;
const chuteRise = 17;
const coinSize = 6;
const sackSize = 9;

export const actorWidth = 34;
export const actorTop = 30;
export const runMs = 260;
export const groundTop = 71;
export const coinWidth = coinSize;
export const sackWidth = sackSize;

const actorHeight = (actorWidth * fieldAspect * art.height) / art.width;
const coinRadiusY = (coinSize / 2) * fieldAspect;

export function isUpperLane(lane: Lane): boolean {
  return lane === 'topLeft' || lane === 'topRight';
}

function mirror(x: number, side: LaneSide): number {
  return side === 'left' ? x : 100 - x;
}

export function catchPoint(lane: Lane): Point {
  const mouthY = isUpperLane(lane) ? basketMouth.highY : basketMouth.lowY;

  return {
    x: mirror(catchX, laneSide(lane)),
    y: actorTop + (actorHeight * mouthY) / art.height,
  };
}

export function chuteStart(lane: Lane): Point {
  return {
    x: mirror(chuteStartX, laneSide(lane)),
    y: catchPoint(lane).y - chuteRise,
  };
}

function along(lane: Lane, progress: number): Point {
  const start = chuteStart(lane);
  const end = catchPoint(lane);

  return {
    x: start.x + (end.x - start.x) * progress,
    y: start.y + (end.y - start.y) * progress,
  };
}

export function coinPoint(lane: Lane, cell: number): Point {
  const lastCell = Math.max(gameConfig.trackLength - 2, 1);
  const progress = 0.08 + (cell / lastCell) * 0.84;

  return along(lane, progress);
}

export function plankPoints(lane: Lane): string {
  const start = chuteStart(lane);
  const end = along(lane, 0.92);
  const top = coinRadiusY;
  const bottom = coinRadiusY + 2.6;

  return [
    `${start.x},${start.y + top}`,
    `${end.x},${end.y + top}`,
    `${end.x},${end.y + bottom}`,
    `${start.x},${start.y + bottom}`,
  ].join(' ');
}

export function shelfPoints(lane: Lane): string {
  const start = chuteStart(lane);
  const edge = mirror(0, laneSide(lane));
  const top = start.y + coinRadiusY;

  return [`${edge},${top}`, `${start.x},${top}`, `${start.x},${top + 2.6}`, `${edge},${top + 2.6}`].join(' ');
}

export function sackPoint(lane: Lane): Point {
  const start = chuteStart(lane);

  return {
    x: mirror(chuteStartX - sackSize / 2, laneSide(lane)),
    y: start.y + coinRadiusY - (sackSize / 2) * fieldAspect,
  };
}

export function fallenPoint(lane: Lane): Point {
  return {
    x: mirror(catchX - 6, laneSide(lane)),
    y: groundTop + 1,
  };
}

export function actorLeft(side: LaneSide): number {
  if (side === 'left') {
    return catchX - (actorWidth * basketMouth.x) / art.width;
  }

  return 100 - catchX - (actorWidth * (art.width - basketMouth.x)) / art.width;
}
