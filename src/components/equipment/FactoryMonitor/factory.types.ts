import type { Equipment, EquipmentMaintenance } from "@/types/equipment";
import type { StepType, TimingStatus } from "@/types/production";

export type FactoryLayoutPoint = { x: number; y: number };

export type FactoryLayoutHitbox = {
  x: number;
  y: number;
  w: number;
  h: number;
};

export type FactoryLayoutNodeType =
  | "equipment"
  | "production-output"
  | "damage-area";

export type FactoryLayoutNode = {
  /** Código de associação (AM01, FO01…) ou OUTPUT. */
  code: string;
  type: FactoryLayoutNodeType;
  center: FactoryLayoutPoint;
  label: FactoryLayoutPoint;
  hitbox: FactoryLayoutHitbox;
  /** Polígono opcional em % (x,y pares). */
  polygon?: ReadonlyArray<FactoryLayoutPoint>;
};

export type FactoryOpsFilter =
  | "all"
  | "operating"
  | "available"
  | "stopped";

export type FactoryViewMode = "plant" | "list";

export type FactoryMarkerVisual =
  | "operating"
  | "available"
  | "stopped"
  | "maintenance"
  | "inactive"
  | "unknown";

export type FactoryEquipmentRun = {
  lotId: string;
  lotCode: string;
  productId: string;
  productName: string;
  imageUrl: string | null;
  plannedQuantity: number | null;
  stepType: StepType;
  stepLabel: string;
  orderNumber: string | null;
  startedAt: string | null;
  expectedFinishAt: string | null;
  timing: TimingStatus | null;
};

export type FactoryMonitorEquipment = {
  equipment: Equipment;
  run?: FactoryEquipmentRun;
  nextMaintenance?: EquipmentMaintenance;
  operating: boolean;
  bucket: Exclude<FactoryOpsFilter, "all"> | "other";
  visual: FactoryMarkerVisual;
  stoppedMinutes: number | null;
};

export type FactoryFlowStageState =
  | "idle"
  | "waiting"
  | "running"
  | "done"
  | "blocked";

export type FactoryFlowStage = {
  stepType: StepType;
  label: string;
  state: FactoryFlowStageState;
  activeLots: number;
};

export type FactoryOutputSummary = {
  producedToday: number;
  completedLotsToday: number;
  completedOrdersToday: number;
};

/** Perdas/avarias apontadas no chão hoje (lossQuantity das etapas concluídas). */
export type FactoryDamageSummary = {
  lossToday: number;
  lossEventsToday: number;
  /** Maior motivo apontado hoje, quando existir. */
  topReason: string | null;
};

/** Dimensões do PNG oficial da planta (coordenadas % usam essa proporção). */
export const FACTORY_SVG_WIDTH = 1672;
export const FACTORY_SVG_HEIGHT = 941;
export const FACTORY_IMAGE_SRC = "/images/factory/factory-isometric.png";
