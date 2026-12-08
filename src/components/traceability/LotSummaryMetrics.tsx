"use client";

import { OrderBadge } from "@/components/pcp/ProductionOrderStatus";
import { useCountUp } from "@/hooks/useCountUp";
import "@/components/pcp/pcp.css";
import "./traceability.css";

function Metric({
  label,
  children,
  detail,
  className = "",
}: {
  label: string;
  children: React.ReactNode;
  detail?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`pcp-card pcp-enter pcp-enter-1 px-4 py-3.5 ${className}`}>
      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--factory-text-muted)]">
        {label}
      </p>
      <div className="mt-1">{children}</div>
      {detail ? (
        <div className="mt-1.5 text-[12px] text-[var(--factory-text-secondary)]">{detail}</div>
      ) : null}
    </div>
  );
}

const valueClass =
  "font-display text-[1.7rem] font-extrabold leading-none tracking-tight tabular-nums";

/** Indicadores resumidos — todos derivados do histórico do lote. */
export function LotSummaryMetrics({
  doneStages,
  totalStages,
  fromRoute,
  totalLoss,
  lossStageCount,
  auditOk,
  auditTotal,
  auditReady,
}: {
  doneStages: number;
  totalStages: number;
  fromRoute: boolean;
  totalLoss: number;
  lossStageCount: number;
  auditOk: number;
  auditTotal: number;
  auditReady: boolean;
}) {
  const done = useCountUp(doneStages, { durationMs: 450 });
  const loss = useCountUp(totalLoss, { durationMs: 450 });
  const pct = totalStages > 0 ? Math.round((doneStages / totalStages) * 100) : 0;
  const allDone = totalStages > 0 && doneStages === totalStages;

  return (
    <section
      aria-label="Indicadores do lote"
      className="grid grid-cols-1 gap-3 sm:grid-cols-3"
    >
      <Metric
        label="Etapas concluídas"
        detail={
          <div
            className="h-1.5 overflow-hidden rounded-full bg-[var(--factory-neutral-bg)]"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={totalStages}
            aria-valuenow={doneStages}
            aria-label={`${doneStages} de ${totalStages} etapas concluídas`}
            title={fromRoute ? "Rota registrada na liberação" : "Etapas registradas (lote sem snapshot de rota)"}
          >
            <div
              className="trace-progress-fill h-full rounded-full"
              style={{
                width: `${pct}%`,
                backgroundColor: allDone ? "var(--factory-success)" : "var(--factory-brand)",
              }}
            />
          </div>
        }
      >
        <p
          className={valueClass}
          style={{ color: allDone ? "var(--factory-success)" : "var(--factory-text-primary)" }}
        >
          {totalStages > 0 ? `${Math.round(done ?? doneStages)}/${totalStages}` : "—"}
        </p>
      </Metric>

      <Metric
        label="Perda acumulada"
        detail={
          totalLoss > 0
            ? `Registrada em ${lossStageCount} etapa${lossStageCount === 1 ? "" : "s"}`
            : "Nenhuma perda registrada"
        }
      >
        <p className={`${valueClass} text-[var(--factory-text-primary)]`}>
          {Math.round(loss ?? totalLoss).toLocaleString("pt-BR")}
          <span className="ml-1 text-[15px] font-bold text-[var(--factory-text-secondary)]">un.</span>
        </p>
      </Metric>

      <Metric
        label="Auditoria E2E"
        detail={
          <OrderBadge
            tone={auditReady ? "success" : "warning"}
            label={auditReady ? "Pronto para validar" : "Incompleto"}
          />
        }
      >
        <p className={`${valueClass} text-[var(--factory-text-primary)]`}>
          {auditOk}/{auditTotal}
        </p>
      </Metric>
    </section>
  );
}
