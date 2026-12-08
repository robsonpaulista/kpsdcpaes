import {
  FACTORY_SVG_HEIGHT,
  FACTORY_SVG_WIDTH,
  type FactoryLayoutHitbox,
  type FactoryLayoutPoint,
} from "./factory.types";

export function pctToSvgX(x: number): number {
  return (x / 100) * FACTORY_SVG_WIDTH;
}

export function pctToSvgY(y: number): number {
  return (y / 100) * FACTORY_SVG_HEIGHT;
}

export function pctPointToSvg(point: FactoryLayoutPoint): FactoryLayoutPoint {
  return { x: pctToSvgX(point.x), y: pctToSvgY(point.y) };
}

export function pctHitboxToSvg(hitbox: FactoryLayoutHitbox) {
  return {
    x: pctToSvgX(hitbox.x),
    y: pctToSvgY(hitbox.y),
    width: pctToSvgX(hitbox.w),
    height: pctToSvgY(hitbox.h),
  };
}

export function svgToPctX(x: number): number {
  return (x / FACTORY_SVG_WIDTH) * 100;
}

export function svgToPctY(y: number): number {
  return (y / FACTORY_SVG_HEIGHT) * 100;
}

export function clampPct(value: number): number {
  return Math.round(Math.min(100, Math.max(0, value)) * 10) / 10;
}
