"use client";

import { ChevronDown } from "lucide-react";
import { Fragment, useState, type ReactNode } from "react";
import { OrderBadge } from "@/components/pcp/ProductionOrderStatus";
import { stepTypeLabel } from "@/domain/production/process-route";
import {
  stageDeviation,
  stageStandardMinutes,
  type JourneyStage,
} from "@/domain/traceability/journey";
import { formatMinutesLabel } from "@/lib/labels/timing";
import type { Equipment } from "@/types/equipment";
import {
  NOT_RECORDED,
  STAGE_TONE,
  equipmentLabel,
  formatQuantity,
  formatShortDateTime,
  stageStatusText,
  stationLabel,
} from "./passport-format";
import "@/components/pcp/pcp.css";
import "./traceability.css";

const GRID =
  "grid grid-cols-[2rem_minmax(0,1.4fr)_minmax(0,0.8fr)_minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,1fr)_1.5rem] items-center gap-3";

function Deviation({ stage }: { stage: JourneyStage }) {
  const dev = stageDeviation(stage);
  if (!dev || dev.minutes === 0) return null;
  const over = dev.minutes > 0;
  return (
    <span
      className="ml-1.5 text-[11px] font-semibold"
      style={{
        color: !over
          ? "var(--factory-success)"
          : dev.overTolerance
            ? "var(--factory-warning)"
            : "var(--factory-text-muted)",
      }}
      title={
        over
          ? dev.overTolerance
            ? "Acima da meta e da tolerância"
            : "Acima da meta, dentro da tolerância"
          : "Abaixo da meta"
      }
    >
      {over ? "+" : "−"}
      {formatMinutesLabel(Math.abs(dev.minutes))}
    </span>
  );
}

function Detail({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <dt className="text-[11px] text-[var(--factory-text-muted)]">{label}</dt>
      <dd className="text-[13px] font-medium tabular-nums text-[var(--factory-text-primary)]">
        {value}
      </dd>
    </div>
  );
}

function StageDetails({
  stage,
  equipmentById,
}: {
  stage: JourneyStage;
  equipmentById: Record<string, Equipment>;
}) {
  const run = stage.run;
  if (!run) {
    return (
      <p className="text-[13px] text-[var(--factory-text-secondary)]">
        Etapa ainda sem registro de execução.
      </p>
    );
  }
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 sm:grid-cols-4">
      <Detail label="Estação" value={stationLabel(run.stationId) ?? NOT_RECORDED} />
      <Detail
        label="Equipamento"
        value={equipmentLabel(run.equipmentId, equipmentById) ?? NOT_RECORDED}
      />
      <Detail label="Operador" value={run.operatorId ?? NOT_RECORDED} />
      <Detail label="Entrada na fila" value={formatShortDateTime(run.readyAt)} />
      <Detail label="Início" value={formatShortDateTime(run.startedAt)} />
      <Detail label="Finalização" value={formatShortDateTime(run.finishedAt)} />
      {run.inputQuantity != null ? (
        <Detail label="Entrada" value={formatQuantity(run.inputQuantity)} />
      ) : null}
      {run.outputQuantity != null ? (
        <Detail label="Saída" value={formatQuantity(run.outputQuantity)} />
      ) : null}
      {run.lossQuantity != null ? (
        <Detail
          label="Perda"
          value={`${formatQuantity(run.lossQuantity)}${
            run.lossQuantity > 0 ? ` · ${run.lossReason ?? "motivo não informado"}` : ""
          }`}
        />
      ) : null}
    </dl>
  );
}

/**
 * Desempenho por etapa. Espera (fila até iniciar), processo (execução) e
 * meta (referência) são exibidos lado a lado, nunca somados; ausência = "—".
 */
export function StagePerformanceTable({
  stages,
  equipmentById,
}: {
  stages: JourneyStage[];
  equipmentById: Record<string, Equipment>;
}) {
  const [open, setOpen] = useState<string | null>(null);

  return (
    <section
      aria-label="Desempenho por etapa"
      className="pcp-card pcp-enter pcp-enter-3 overflow-hidden"
    >
      <div className="px-4 pt-4 sm:px-5">
        <h2 className="font-display text-[1.05rem] font-bold tracking-tight text-[var(--factory-text-primary)]">
          Desempenho por etapa
        </h2>
        <p className="text-[12px] text-[var(--factory-text-secondary)]">
          Espera = fila até iniciar · Processo = tempo em execução · Meta = tempo de referência
        </p>
      </div>

      {stages.length === 0 ? (
        <p className="px-5 py-4 text-[13px] text-[var(--factory-text-secondary)]">
          Nenhuma etapa registrada.
        </p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <div className="min-w-[640px]" role="table" aria-label="Desempenho por etapa">
            <div
              role="row"
              className={`${GRID} border-y border-[var(--factory-border)] bg-[color-mix(in_srgb,var(--factory-neutral-bg)_70%,var(--factory-surface))] px-4 py-2 text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--factory-text-muted)] sm:px-5`}
            >
              <span role="columnheader">#</span>
              <span role="columnheader">Etapa</span>
              <span role="columnheader">Espera</span>
              <span role="columnheader">Processo</span>
              <span role="columnheader">Meta</span>
              <span role="columnheader">Status</span>
              <span role="columnheader" className="sr-only">
                Detalhes
              </span>
            </div>
            {stages.map((stage) => {
              const isOpen = open === stage.stepType;
              const run = stage.run;
              const detailId = `stage-detail-${stage.stepType}`;
              return (
                <Fragment key={stage.stepType}>
                  <div
                    role="row"
                    className={`pcp-row ${GRID} border-t border-[var(--factory-border)] px-4 py-2.5 text-[13px] first:border-t-0 sm:px-5`}
                  >
                    <span role="cell" className="tabular-nums text-[var(--factory-text-muted)]">
                      {String(stage.position).padStart(2, "0")}
                    </span>
                    <span role="cell" className="font-semibold text-[var(--factory-text-primary)]">
                      {stepTypeLabel(stage.stepType)}
                    </span>
                    <span role="cell" className="tabular-nums text-[var(--factory-text-secondary)]">
                      {formatMinutesLabel(run?.waitingDurationMinutes)}
                    </span>
                    <span role="cell" className="tabular-nums text-[var(--factory-text-primary)]">
                      {formatMinutesLabel(run?.processDurationMinutes)}
                      <Deviation stage={stage} />
                    </span>
                    <span role="cell" className="tabular-nums text-[var(--factory-text-secondary)]">
                      {formatMinutesLabel(stageStandardMinutes(stage))}
                    </span>
                    <span role="cell">
                      <OrderBadge tone={STAGE_TONE[stage.state]} label={stageStatusText(stage)} />
                    </span>
                    <span role="cell">
                      <button
                        type="button"
                        onClick={() => setOpen(isOpen ? null : stage.stepType)}
                        aria-expanded={isOpen}
                        aria-controls={detailId}
                        aria-label={`${isOpen ? "Ocultar" : "Mostrar"} detalhes de ${stepTypeLabel(stage.stepType)}`}
                        className="flex size-7 items-center justify-center rounded-full text-[var(--factory-text-muted)] transition-colors hover:bg-[var(--factory-neutral-bg)] hover:text-[var(--factory-text-primary)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--factory-brand)]"
                      >
                        <ChevronDown
                          className={`size-4 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
                          strokeWidth={2}
                          aria-hidden
                        />
                      </button>
                    </span>
                  </div>
                  <div
                    id={detailId}
                    role="row"
                    className="trace-expand"
                    data-open={isOpen}
                    hidden={!isOpen}
                  >
                    <div role="cell" className="bg-[var(--factory-background)] px-4 sm:px-5">
                      <div className="py-3 pl-[2.75rem]">
                        <StageDetails stage={stage} equipmentById={equipmentById} />
                      </div>
                    </div>
                  </div>
                </Fragment>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
