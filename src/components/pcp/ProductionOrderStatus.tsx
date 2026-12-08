import {
  integrationStatusLabel,
  lotStatusLabel,
  productionStatusLabel,
  stepStatusLabel,
} from "@/lib/labels/production-status";
import type {
  IntegrationStatus,
  LotStatus,
  ProductionStatus,
  StepStatus,
} from "@/types/production";

/**
 * Apresentação central dos status do PCP (listagem + detalhamento).
 * Status operacional e status de integração são informações distintas.
 */

export type OrderTone =
  | "brand"
  | "success"
  | "warning"
  | "danger"
  | "neutral";

const BADGE_CLASS: Record<OrderTone, string> = {
  brand:
    "bg-[var(--factory-brand-surface)] text-[var(--factory-brand-dark)]",
  success: "bg-[var(--factory-success-bg)] text-[var(--factory-success)]",
  warning: "bg-[var(--factory-warning-bg)] text-[var(--factory-warning)]",
  danger: "bg-[var(--factory-danger-bg)] text-[var(--factory-danger)]",
  neutral: "bg-[var(--factory-neutral-bg)] text-[var(--factory-neutral)]",
};

const DOT_CLASS: Record<OrderTone, string> = {
  brand: "bg-[var(--factory-brand)]",
  success: "bg-[var(--factory-success)]",
  warning: "bg-[var(--factory-warning)]",
  danger: "bg-[var(--factory-danger)]",
  neutral: "bg-[var(--factory-neutral)]",
};

/** "EM PRODUÇÃO" → "Em produção" (labels do projeto vêm em caixa alta). */
export function sentenceCase(text: string): string {
  const lower = text.toLocaleLowerCase("pt-BR");
  return lower.charAt(0).toLocaleUpperCase("pt-BR") + lower.slice(1);
}

export function productionStatusTone(status: ProductionStatus): OrderTone {
  switch (status) {
    case "IN_PROGRESS":
      return "brand";
    case "RELEASED":
    case "COMPLETED":
      return "success";
    case "CANCELLED":
      return "danger";
    default:
      return "neutral";
  }
}

export function integrationStatusTone(status: IntegrationStatus): OrderTone {
  switch (status) {
    case "SYNCED":
      return "success";
    case "PENDING_VALIDATION":
    case "OUTDATED":
      return "warning";
    case "ERROR":
      return "danger";
    default:
      return "neutral";
  }
}

export function lotStatusTone(status: LotStatus): OrderTone {
  switch (status) {
    case "IN_PROGRESS":
      return "brand";
    case "COMPLETED":
      return "success";
    case "BLOCKED":
    case "CANCELLED":
      return "danger";
    default:
      return "neutral";
  }
}

export function stepStatusTone(status: StepStatus): OrderTone {
  switch (status) {
    case "IN_PROGRESS":
      return "brand";
    case "COMPLETED":
      return "success";
    case "BLOCKED":
      return "danger";
    default:
      return "neutral";
  }
}

export function OrderBadge({
  tone,
  label,
  strong = false,
  dot = true,
}: {
  tone: OrderTone;
  label: string;
  /** Destaque maior (ex.: cabeçalho da OP). */
  strong?: boolean;
  dot?: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full font-semibold ${BADGE_CLASS[tone]} ${
        strong ? "px-3 py-1 text-[13px]" : "px-2.5 py-0.5 text-[11px]"
      }`}
    >
      {dot ? (
        <span
          className={`size-1.5 shrink-0 rounded-full ${DOT_CLASS[tone]}`}
          aria-hidden
        />
      ) : null}
      {label}
    </span>
  );
}

export function ProductionOrderStatusBadge({
  status,
  strong,
}: {
  status: ProductionStatus;
  strong?: boolean;
}) {
  return (
    <OrderBadge
      tone={productionStatusTone(status)}
      label={sentenceCase(productionStatusLabel(status))}
      strong={strong}
    />
  );
}

export function IntegrationStatusBadge({
  status,
}: {
  status: IntegrationStatus;
}) {
  return (
    <OrderBadge
      tone={integrationStatusTone(status)}
      label={sentenceCase(integrationStatusLabel(status))}
    />
  );
}

export function LotStatusBadge({ status }: { status: LotStatus }) {
  return (
    <OrderBadge
      tone={lotStatusTone(status)}
      label={sentenceCase(lotStatusLabel(status))}
    />
  );
}

export function StepStatusBadge({ status }: { status: StepStatus }) {
  return (
    <OrderBadge
      tone={stepStatusTone(status)}
      label={sentenceCase(stepStatusLabel(status))}
    />
  );
}
