import { equipmentStatusLabel } from "@/lib/labels/equipment";
import type { EquipmentStatus } from "@/types/equipment";

type VisualStatus = "operating" | "available" | "stopped" | "attention" | "other";

function resolveVisual(
  status: EquipmentStatus,
  operating: boolean,
): VisualStatus {
  if (operating) return "operating";
  if (status === "AVAILABLE") return "available";
  if (
    status === "STOPPED" ||
    status === "MAINTENANCE" ||
    status === "UNAVAILABLE"
  ) {
    return "stopped";
  }
  if (status === "WAITING") return "attention";
  return "other";
}

const STYLES: Record<VisualStatus, string> = {
  operating:
    "bg-[var(--factory-brand-surface)] text-[var(--factory-brand-dark)]",
  available: "bg-[var(--factory-success-bg)] text-[var(--factory-success)]",
  stopped: "bg-[var(--factory-danger-bg)] text-[var(--factory-danger)]",
  attention: "bg-[var(--factory-warning-bg)] text-[var(--factory-warning)]",
  other: "bg-[var(--factory-neutral-bg)] text-[var(--factory-neutral)]",
};

const DOT: Record<VisualStatus, string> = {
  operating: "bg-[var(--factory-brand)]",
  available: "bg-[var(--factory-success)]",
  stopped: "bg-[var(--factory-danger)]",
  attention: "bg-[var(--factory-warning)]",
  other: "bg-[var(--factory-neutral)]",
};

export function EquipmentStatusPill({
  status,
  operating,
  label,
}: {
  status: EquipmentStatus;
  operating: boolean;
  label?: string;
}) {
  const visual = resolveVisual(status, operating);
  const text = label ?? (operating ? "Operando" : equipmentStatusLabel(status));

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${STYLES[visual]}`}
    >
      <span className={`size-1.5 rounded-full ${DOT[visual]}`} aria-hidden />
      {text}
    </span>
  );
}
