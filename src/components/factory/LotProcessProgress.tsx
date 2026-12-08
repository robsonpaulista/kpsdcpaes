"use client";

import type { DashboardFloorRow } from "@/domain/cockpit/dashboard-types";

type RouteStep = DashboardFloorRow["routeSteps"][number];
type LotStatus = DashboardFloorRow["status"];

function currentDotClass(status: LotStatus): string {
  if (status === "stopped") {
    return "border-[var(--factory-danger)] bg-[var(--factory-danger)] size-2.5";
  }
  if (status === "running") {
    return "border-[var(--factory-info)] bg-[var(--factory-info)] size-2.5";
  }
  return "border-[var(--factory-warning)] bg-[var(--factory-warning)] size-2.5";
}

/**
 * Sequência real de etapas do lote (rota efetiva / snapshot).
 * Não usa sequência fixa quando a rota efetivamente diferir.
 */
export function LotProcessProgress({
  steps,
  status = "waiting",
  className = "",
}: {
  steps: RouteStep[];
  status?: LotStatus;
  className?: string;
}) {
  if (steps.length === 0) return null;

  return (
    <div
      className={`flex min-w-0 items-center gap-0 ${className}`}
      role="list"
      aria-label="Progresso da rota"
    >
      {steps.map((step, i) => (
        <div key={`${step.stepType}-${i}`} className="flex items-center" role="listitem">
          <span
            className={`flex size-2 shrink-0 items-center justify-center rounded-full border ${
              step.state === "done"
                ? "border-[var(--factory-success)] bg-[var(--factory-success)]"
                : step.state === "current"
                  ? currentDotClass(status)
                  : "border-[var(--factory-border)] bg-[var(--factory-surface)]"
            }`}
            title={`${step.stepLabel}${
              step.state === "done"
                ? " · concluída"
                : step.state === "current"
                  ? " · atual"
                  : " · futura"
            }`}
          />
          {i < steps.length - 1 ? (
            <span
              className={`h-px w-2.5 sm:w-3 ${
                step.state === "done"
                  ? "bg-[var(--factory-success)]/45"
                  : "bg-[var(--factory-border)]"
              }`}
              aria-hidden
            />
          ) : null}
        </div>
      ))}
    </div>
  );
}
