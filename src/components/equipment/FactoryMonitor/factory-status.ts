import type { Equipment } from "@/types/equipment";
import type {
  FactoryMarkerVisual,
  FactoryOpsFilter,
} from "./factory.types";

export function resolveOpsBucket(
  eq: Equipment,
  operating: boolean,
): Exclude<FactoryOpsFilter, "all"> | "other" {
  if (operating) return "operating";
  if (
    eq.status === "STOPPED" ||
    eq.status === "MAINTENANCE" ||
    eq.status === "UNAVAILABLE"
  ) {
    return "stopped";
  }
  if (eq.status === "AVAILABLE") return "available";
  return "other";
}

export function resolveMarkerVisual(
  eq: Equipment,
  operating: boolean,
): FactoryMarkerVisual {
  if (eq.status === "MAINTENANCE") return "maintenance";
  if (operating) return "operating";
  if (eq.status === "AVAILABLE") return "available";
  if (eq.status === "STOPPED" || eq.status === "UNAVAILABLE") return "stopped";
  if (!eq.active) return "inactive";
  return "unknown";
}

export function markerStatusLabel(visual: FactoryMarkerVisual): string {
  switch (visual) {
    case "operating":
      return "Operando";
    case "available":
      return "Disponível";
    case "stopped":
      return "Parado";
    case "maintenance":
      return "Manutenção";
    case "inactive":
      return "Inativo";
    default:
      return "Sem info";
  }
}

export const MARKER_DOT: Record<FactoryMarkerVisual, string> = {
  operating: "bg-[var(--factory-brand)]",
  available: "bg-[var(--factory-success)]",
  stopped: "bg-[var(--factory-danger)]",
  maintenance: "bg-[var(--factory-warning)]",
  inactive: "bg-[var(--factory-neutral)]",
  unknown: "bg-[var(--factory-neutral)]",
};

export const MARKER_TEXT: Record<FactoryMarkerVisual, string> = {
  operating: "text-[var(--factory-brand-dark)]",
  available: "text-[var(--factory-success)]",
  stopped: "text-[var(--factory-danger)]",
  maintenance: "text-[var(--factory-warning)]",
  inactive: "text-[var(--factory-text-muted)]",
  unknown: "text-[var(--factory-text-muted)]",
};

export const MARKER_RING: Record<FactoryMarkerVisual, string> = {
  operating: "stroke-[var(--factory-brand)]",
  available: "stroke-[var(--factory-success)]",
  stopped: "stroke-[var(--factory-danger)]",
  maintenance: "stroke-[var(--factory-warning)]",
  inactive: "stroke-[var(--factory-neutral)]",
  unknown: "stroke-[var(--factory-neutral)]",
};

export const MARKER_RING_FILL: Record<FactoryMarkerVisual, string> = {
  operating: "fill-[color-mix(in_srgb,var(--factory-brand)_18%,transparent)]",
  available: "fill-[color-mix(in_srgb,var(--factory-success)_16%,transparent)]",
  stopped: "fill-[color-mix(in_srgb,var(--factory-danger)_16%,transparent)]",
  maintenance:
    "fill-[color-mix(in_srgb,var(--factory-warning)_18%,transparent)]",
  inactive: "fill-[color-mix(in_srgb,var(--factory-neutral)_12%,transparent)]",
  unknown: "fill-transparent",
};
