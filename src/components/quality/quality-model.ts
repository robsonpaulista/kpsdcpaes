import type { StepType } from "@/types/production";
import type { QualityIncident, QualityLossSignal } from "@/types/quality";
import type { ProductionLot } from "@/types/production";

/** Filas da Central — complementares, não exclusivas (um lote pode estar em mais de uma). */
export type QualityQueue = "analise" | "ocorrencias" | "bloqueados" | "historico";

export const QUALITY_QUEUES: ReadonlyArray<QualityQueue> = [
  "analise",
  "ocorrencias",
  "bloqueados",
  "historico",
];

export function parseQueue(raw: string | null | undefined): QualityQueue {
  return QUALITY_QUEUES.find((q) => q === raw) ?? "analise";
}

/** Alvo aberto no painel lateral. Os dados vivos são resolvidos a cada render. */
export type DrawerTarget =
  | { kind: "signal"; stepRunId: string }
  | { kind: "manual"; prefillLot?: string }
  | { kind: "incident"; incidentId: string }
  | { kind: "lot"; lotId: string };

export type BlockedLotRow = {
  lot: ProductionLot;
  incidents: QualityIncident[];
  openCount: number;
  /** Ocorrência aberta que pediu o bloqueio (fonte do motivo), se houver. */
  blockingIncident?: QualityIncident;
};

/** Identificação curta e estável derivada do id real (sem numeração inventada). */
export function shortId(id: string): string {
  return `#${id.replace(/^[a-z]+_/i, "").slice(0, 6).toUpperCase()}`;
}

export function signalStepType(signal: QualityLossSignal): StepType {
  return signal.stepType as StepType;
}

export function buildBlockedRows(
  lots: ProductionLot[],
  incidents: QualityIncident[],
): BlockedLotRow[] {
  // Uma linha por lote, mesmo com várias ocorrências vinculadas.
  return lots.map((lot) => {
    const related = incidents.filter((i) => i.lotId === lot.id);
    const open = related.filter((i) => i.status === "OPEN");
    const blockingIncident =
      open.find((i) => i.blocksLot) ?? related.find((i) => i.blocksLot);
    return {
      lot,
      incidents: related,
      openCount: open.length,
      blockingIncident,
    };
  });
}
