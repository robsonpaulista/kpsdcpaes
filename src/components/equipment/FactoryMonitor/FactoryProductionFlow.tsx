"use client";

import { DEFAULT_PROCESS_ROUTE, stepTypeLabel } from "@/domain/production/process-route";
import type { FactoryFlowStage } from "./factory.types";
import type { StepType } from "@/types/production";

const FLOW_STEPS: StepType[] = DEFAULT_PROCESS_ROUTE.map((s) => s.stepType);

export function FactoryProductionFlow({
  stages,
}: {
  stages: FactoryFlowStage[];
}) {
  const byType = new Map(stages.map((s) => [s.stepType, s]));

  return (
    <section
      aria-label="Fluxo produtivo"
      className="rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-4 py-3"
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h3 className="text-[13px] font-semibold text-[var(--factory-text-primary)]">
          Fluxo produtivo
        </h3>
        <p className="text-[11px] text-[var(--factory-text-muted)]">
          Etapas do processo · dados reais dos lotes ativos
        </p>
      </div>
      <ol className="flex min-w-0 flex-wrap items-center gap-y-2">
        {FLOW_STEPS.map((stepType, index) => {
          const stage = byType.get(stepType);
          const state = stage?.state ?? "idle";
          const count = stage?.activeLots ?? 0;
          return (
            <li key={stepType} className="flex items-center">
              <div
                className={`rounded-[10px] border px-2.5 py-1.5 ${stageTone(state)}`}
                title={
                  count > 0
                    ? `${count} lote(s) nesta etapa`
                    : stepTypeLabel(stepType)
                }
              >
                <p className="text-[11px] font-semibold leading-tight">
                  {stepTypeLabel(stepType)}
                </p>
                <p className="mt-0.5 font-mono text-[10px] tabular-nums opacity-80">
                  {stateLabel(state, count)}
                </p>
              </div>
              {index < FLOW_STEPS.length - 1 ? (
                <span
                  className="mx-1.5 text-[11px] text-[var(--factory-text-muted)]"
                  aria-hidden
                >
                  →
                </span>
              ) : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function stageTone(state: FactoryFlowStage["state"]): string {
  switch (state) {
    case "running":
      return "border-[color-mix(in_srgb,var(--factory-brand)_40%,var(--factory-border))] bg-[var(--factory-brand-surface)] text-[var(--factory-brand-dark)]";
    case "done":
      return "border-[color-mix(in_srgb,var(--factory-success)_35%,var(--factory-border))] bg-[var(--factory-success-bg)] text-[var(--factory-success)]";
    case "waiting":
      return "border-[color-mix(in_srgb,var(--factory-warning)_35%,var(--factory-border))] bg-[var(--factory-warning-bg)] text-[var(--factory-warning)]";
    case "blocked":
      return "border-[color-mix(in_srgb,var(--factory-danger)_35%,var(--factory-border))] bg-[var(--factory-danger-bg)] text-[var(--factory-danger)]";
    default:
      return "border-[var(--factory-border)] bg-[var(--factory-neutral-bg)] text-[var(--factory-text-secondary)]";
  }
}

function stateLabel(
  state: FactoryFlowStage["state"],
  count: number,
): string {
  if (state === "running") return count > 0 ? `${count} em execução` : "Em execução";
  if (state === "waiting") return count > 0 ? `${count} aguardando` : "Aguardando";
  if (state === "blocked") return "Bloqueada";
  if (state === "done") return "Concluída";
  return "—";
}
