import { sentenceCase, type OrderTone } from "@/components/pcp/ProductionOrderStatus";
import { getStation } from "@/domain/production/stations";
import type { JourneyStage, JourneyState } from "@/domain/traceability/journey";
import { stepStatusLabel } from "@/lib/labels/production-status";
import type { Equipment } from "@/types/equipment";

export const NOT_RECORDED = "Não registrado";

export function equipmentLabel(
  id: string | undefined,
  equipmentById: Record<string, Equipment>,
): string | null {
  if (!id) return null;
  const eq = equipmentById[id];
  return eq ? `${eq.code} · ${eq.name}` : id;
}

export function stationLabel(id: string | undefined): string | null {
  if (!id) return null;
  return getStation(id)?.label ?? id;
}

/** Situação exibida: status real do registro; sem registro = não iniciada. */
export function stageStatusText(stage: JourneyStage): string {
  return stage.run ? sentenceCase(stepStatusLabel(stage.run.status)) : "Não iniciada";
}

export const STAGE_TONE: Record<JourneyState, OrderTone> = {
  done: "success",
  current: "warning",
  blocked: "danger",
  pending: "neutral",
};

/** "06/12 14:32" — data curta + hora (eventos e horários de etapa). */
export function formatShortDateTime(value: string | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatQuantity(value: number | undefined): string | null {
  return value == null ? null : `${value.toLocaleString("pt-BR")} un.`;
}
