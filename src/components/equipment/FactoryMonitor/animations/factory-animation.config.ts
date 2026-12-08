import type { FactoryAnimationConfig } from "./factory-animation.types";

/**
 * Regiões de animação — coordenadas % independentes dos rótulos.
 * Ajuste fino: /app/cockpit?debugFactory=1 → aba Animações
 * (arrastar/redimensionar + Salvar no navegador / Copiar JSON).
 */
export const factoryAnimationConfig: ReadonlyArray<FactoryAnimationConfig> = [
  {
    equipmentCode: "AM01",
    effect: "mixer-motion",
    region: { x: 12.2, y: 54.7, width: 5.7, height: 4.6, rotation: -8 },
    durationMs: 2500,
    intensity: 1,
    activeWhen: ["operating"],
  },
  {
    equipmentCode: "AM02",
    effect: "mixer-motion",
    region: { x: 24.6, y: 49, width: 5.6, height: 3.7, rotation: -6 },
    durationMs: 2500,
    intensity: 1,
    activeWhen: ["operating"],
  },
  {
    equipmentCode: "MD01",
    effect: "conveyor-flow",
    region: { x: 39.5, y: 39.1, width: 7.2, height: 3.8, rotation: 0 },
    durationMs: 3000,
    intensity: 1,
    activeWhen: ["operating"],
  },
  {
    equipmentCode: "CF01",
    effect: "warm-light",
    region: { x: 38, y: 65.6, width: 13.1, height: 12.4, rotation: 8 },
    durationMs: 6000,
    intensity: 0.85,
    activeWhen: ["operating"],
  },
  {
    equipmentCode: "FO01",
    effect: "oven-glow",
    region: { x: 56.6, y: 24.5, width: 5.3, height: 9.9, rotation: 3 },
    durationMs: 4000,
    intensity: 1,
    activeWhen: ["operating"],
  },
  {
    equipmentCode: "FO02",
    effect: "oven-glow",
    region: { x: 71.1, y: 30, width: 5.5, height: 10.5, rotation: 3 },
    durationMs: 4000,
    intensity: 1,
    activeWhen: ["operating"],
  },
  {
    equipmentCode: "EM01",
    effect: "conveyor-flow",
    region: { x: 70.4, y: 59.2, width: 3.3, height: 8.5, rotation: 100 },
    durationMs: 2400,
    intensity: 1.15,
    activeWhen: ["operating"],
  },
  {
    equipmentCode: "OUTPUT",
    effect: "output-pulse",
    region: { x: 88.6, y: 65.4, width: 8, height: 8 },
    durationMs: 1200,
    intensity: 1,
    activeWhen: ["operating"],
  },
];
