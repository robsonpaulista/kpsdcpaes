export type FactoryMotionLevel = "off" | "subtle" | "immersive";

export type FactoryAnimationEffect =
  | "mixer-motion"
  | "conveyor-flow"
  | "warm-light"
  | "oven-glow"
  | "output-pulse";

export type FactoryAnimationRegion = {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
};

export type FactoryAnimationConfig = {
  equipmentCode: string;
  effect: FactoryAnimationEffect;
  region: FactoryAnimationRegion;
  /** Polígono opcional em % (x,y). */
  polygon?: ReadonlyArray<{ x: number; y: number }>;
  durationMs: number;
  intensity: number;
  /** Estados que habilitam o efeito contínuo. */
  activeWhen: ReadonlyArray<"operating">;
};
