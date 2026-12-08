import type { FactoryLayoutNode } from "./factory.types";

/**
 * Fonte única de posicionamento da planta 2.5D.
 * Coordenadas normalizadas 0–100 sobre viewBox 1672×941.
 * Códigos alinhados ao seed (FO01/FO02).
 *
 * Recalibrado visualmente: rótulos próximos ao topo do equipamento,
 * centros na base/silhueta, sem apontar para mesas auxiliares.
 * Ajuste fino: /app/cockpit?debugFactory=1
 */
export const factoryLayout = [
  {
    code: "AM01",
    type: "equipment",
    center: { x: 13.2, y: 64 },
    label: { x: 13.2, y: 50 },
    hitbox: { x: 8, y: 50, w: 12, h: 26 },
  },
  {
    code: "AM02",
    type: "equipment",
    center: { x: 25.8, y: 55 },
    label: { x: 25.8, y: 43 },
    hitbox: { x: 20, y: 43, w: 12, h: 22 },
  },
  {
    code: "MD01",
    type: "equipment",
    center: { x: 46, y: 48 },
    label: { x: 46, y: 36 },
    hitbox: { x: 36, y: 38, w: 20, h: 22 },
  },
  {
    code: "CF01",
    type: "equipment",
    center: { x: 51.5, y: 74 },
    label: { x: 51.5, y: 58 },
    hitbox: { x: 41, y: 58, w: 21, h: 30 },
  },
  {
    code: "FO01",
    type: "equipment",
    center: { x: 62.5, y: 34 },
    label: { x: 62.5, y: 22 },
    hitbox: { x: 55.5, y: 22, w: 14, h: 24 },
  },
  {
    code: "FO02",
    type: "equipment",
    center: { x: 76.5, y: 38 },
    label: { x: 76.5, y: 25 },
    hitbox: { x: 69.5, y: 26, w: 14, h: 24 },
  },
  {
    code: "EM01",
    type: "equipment",
    center: { x: 81, y: 66 },
    label: { x: 81, y: 52 },
    hitbox: { x: 74, y: 54, w: 14, h: 24 },
  },
  {
    code: "OUTPUT",
    type: "production-output",
    center: { x: 91.5, y: 78 },
    label: { x: 91.5, y: 66 },
    hitbox: { x: 85.5, y: 66, w: 12, h: 24 },
  },
  {
    // Setor de avaria — posição inicial em área livre; ajuste em ?debugFactory=1 (Rótulos).
    code: "AVARIA",
    type: "damage-area",
    center: { x: 8, y: 88 },
    label: { x: 8, y: 80 },
    hitbox: { x: 2.5, y: 80, w: 11, h: 16 },
  },
] as const satisfies ReadonlyArray<FactoryLayoutNode>;

export type FactoryLayoutCode = (typeof factoryLayout)[number]["code"];

export function getFactoryLayoutNode(
  code: string,
): FactoryLayoutNode | undefined {
  return factoryLayout.find((n) => n.code === code);
}

export function factoryEquipmentLayout(): FactoryLayoutNode[] {
  return factoryLayout.filter((n) => n.type === "equipment");
}

export function factoryOutputLayout(): FactoryLayoutNode | undefined {
  return factoryLayout.find((n) => n.type === "production-output");
}

export function factoryDamageLayout(): FactoryLayoutNode | undefined {
  return factoryLayout.find((n) => n.type === "damage-area");
}
