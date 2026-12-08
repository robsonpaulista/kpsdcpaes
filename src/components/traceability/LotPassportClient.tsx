"use client";

import { ArrowLeft, PackageSearch, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { OrderBadge } from "@/components/pcp/ProductionOrderStatus";
import { QualityEmptyState } from "@/components/quality/QualityEmptyState";
import { LotQrLabel } from "@/components/shared/LotQrLabel";
import { stepTypeLabel } from "@/domain/production/process-route";
import { summarizeAudit } from "@/domain/traceability/audit";
import { buildJourney } from "@/domain/traceability/journey";
import { useFactoryLiveReload } from "@/hooks/useFactoryLiveReload";
import { useFactoryRole } from "@/hooks/useFactoryRole";
import { getFirestoreDb, isFirebaseConfigured } from "@/lib/firebase/client";
import {
  loadLotPassport,
  type LotPassportData,
} from "@/services/traceability.service";
import { LotEventTimeline } from "./LotEventTimeline";
import { LotPassportHeader } from "./LotPassportHeader";
import { LotSummaryMetrics } from "./LotSummaryMetrics";
import { ProductionJourney } from "./ProductionJourney";
import { StagePerformanceTable } from "./StagePerformanceTable";
import { TraceabilityAuditPanel } from "./TraceabilityAuditPanel";
import type { StepType } from "@/types/production";
import { formatQuantity } from "./passport-format";
import "@/components/pcp/pcp.css";

function BackLink() {
  return (
    <Link
      href="/app/traceability"
      className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--factory-text-secondary)] transition-colors hover:text-[var(--factory-text-primary)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)]"
    >
      <ArrowLeft className="size-4" strokeWidth={2} aria-hidden />
      Rastreabilidade
      <span className="font-normal text-[var(--factory-text-muted)]">/ Passaporte do lote</span>
    </Link>
  );
}

/**
 * Passaporte Digital do Lote (/app/traceability/:lotId) — documento vivo do
 * histórico do lote: identificação, jornada, desempenho, eventos e auditoria.
 */
export function LotPassportClient({ lotId }: { lotId: string }) {
  const { can } = useFactoryRole();
  const [data, setData] = useState<LotPassportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!opts?.silent) setLoading(true);
      try {
        if (!isFirebaseConfigured()) throw new Error("Firebase não configurado.");
        setData(await loadLotPassport(getFirestoreDb(), lotId));
        setError(null);
      } catch (err) {
        // Atualização em segundo plano não apaga o que já está na tela.
        if (!opts?.silent) setData(null);
        setError(err instanceof Error ? err.message : "Erro ao carregar lote");
      } finally {
        setLoading(false);
      }
    },
    [lotId],
  );

  useEffect(() => {
    void load();
  }, [load]);

  useFactoryLiveReload(load);

  const derived = useMemo(() => {
    if (!data) return null;
    const { lot, order, steps, events, incidents } = data;
    const journey = buildJourney(lot, steps);
    const equipmentIds = new Set(
      steps.map((s) => s.equipmentId).filter((id): id is string => Boolean(id)),
    );
    const audit = summarizeAudit({ lot, order, steps, events, incidents, equipmentIds });
    const lossSteps = steps.filter((s) => (s.lossQuantity ?? 0) > 0);
    const totalLoss = steps.reduce((sum, s) => sum + (s.lossQuantity ?? 0), 0);
    return { journey, equipmentIds, audit, lossSteps, totalLoss };
  }, [data]);

  if (loading && !data) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Carregando passaporte do lote">
        <BackLink />
        <div className="grid gap-4 xl:grid-cols-[minmax(0,72fr)_minmax(300px,28fr)]">
          <div className="space-y-4">
            <div className="h-36 animate-pulse rounded-[14px] bg-[var(--factory-neutral-bg)]" />
            <div className="grid gap-3 sm:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-24 animate-pulse rounded-[14px] bg-[var(--factory-neutral-bg)]" />
              ))}
            </div>
            <div className="h-56 animate-pulse rounded-[14px] bg-[var(--factory-neutral-bg)]" />
          </div>
          <div className="h-96 animate-pulse rounded-[14px] bg-[var(--factory-neutral-bg)]" />
        </div>
      </div>
    );
  }

  if (!data || !derived) {
    return (
      <div className="space-y-4">
        <BackLink />
        <div className="pcp-card">
          <QualityEmptyState
            icon={PackageSearch}
            title={error === "Lote não encontrado." ? "Lote não encontrado" : "Não foi possível carregar o lote"}
            detail={error ?? undefined}
            actions={
              <>
                <button
                  type="button"
                  onClick={() => void load()}
                  className="h-10 rounded-[10px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-4 text-sm font-semibold text-[var(--factory-text-primary)] hover:border-[var(--factory-brand)]"
                >
                  Tentar novamente
                </button>
                <Link
                  href="/app/traceability"
                  className="inline-flex h-10 items-center rounded-[10px] bg-[var(--factory-text-primary)] px-4 text-sm font-semibold text-[var(--factory-surface)] hover:opacity-90"
                >
                  Buscar outro lote
                </Link>
              </>
            }
          />
        </div>
      </div>
    );
  }

  const { lot, product, order, events, steps, incidents, equipmentById } = data;
  const { journey, equipmentIds, audit, lossSteps, totalLoss } = derived;
  const doneStages = journey.stages.filter((s) => s.state === "done").length;

  return (
    <div className="space-y-4">
      <BackLink />

      {error ? (
        <p className="text-[13px] text-[var(--factory-warning)]" role="status">
          Não foi possível atualizar agora. Exibindo os últimos dados carregados.
        </p>
      ) : null}

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,72fr)_minmax(300px,28fr)]">
        <div className="min-w-0 space-y-4">
          <LotPassportHeader
            lot={lot}
            product={product}
            order={order}
            canViewPcp={can("viewPcp")}
          />

          <LotSummaryMetrics
            doneStages={doneStages}
            totalStages={journey.stages.length}
            fromRoute={journey.fromRoute}
            totalLoss={totalLoss}
            lossStageCount={lossSteps.length}
            auditOk={audit.okCount}
            auditTotal={audit.total}
            auditReady={audit.mvpReady}
          />

          <ProductionJourney
            stages={journey.stages}
            fromRoute={journey.fromRoute}
            events={events}
            incidents={incidents}
            equipmentById={equipmentById}
          />

          <StagePerformanceTable stages={journey.stages} equipmentById={equipmentById} />

          {lossSteps.length > 0 || incidents.length > 0 ? (
            <div className="grid gap-4 lg:grid-cols-2">
              {lossSteps.length > 0 ? (
                <section aria-label="Perdas por etapa" className="pcp-card p-4 sm:p-5">
                  <h2 className="font-display text-[1.05rem] font-bold tracking-tight text-[var(--factory-text-primary)]">
                    Perdas por etapa
                  </h2>
                  <ul className="mt-3 divide-y divide-[var(--factory-border)]">
                    {lossSteps.map((s) => (
                      <li key={s.id} className="flex items-start justify-between gap-3 py-2 text-[13px]">
                        <span className="font-semibold text-[var(--factory-text-primary)]">
                          {stepTypeLabel(s.stepType)}
                          <span className="block text-[12px] font-normal text-[var(--factory-text-secondary)]">
                            {s.lossReason ?? "Motivo não informado"}
                          </span>
                        </span>
                        <span className="text-right tabular-nums text-[var(--factory-text-primary)]">
                          {formatQuantity(s.lossQuantity)}
                          {s.outputQuantity != null ? (
                            <span className="block text-[12px] text-[var(--factory-text-muted)]">
                              Saída {formatQuantity(s.outputQuantity)}
                            </span>
                          ) : null}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}

              {incidents.length > 0 ? (
                <section aria-label="Ocorrências de qualidade" className="pcp-card p-4 sm:p-5">
                  <h2 className="flex items-center gap-2 font-display text-[1.05rem] font-bold tracking-tight text-[var(--factory-text-primary)]">
                    <TriangleAlert className="size-4 text-[var(--factory-warning)]" strokeWidth={2} aria-hidden />
                    Ocorrências de qualidade
                  </h2>
                  <ul className="mt-3 space-y-2">
                    {incidents.map((i) => (
                      <li key={i.id} className="rounded-[12px] bg-[var(--factory-background)] px-3 py-2.5">
                        <p className="text-[13px] font-medium text-[var(--factory-text-primary)]">
                          {i.description}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <OrderBadge
                            tone={i.status === "OPEN" ? (i.blocksLot ? "danger" : "warning") : "success"}
                            label={i.status === "OPEN" ? "Aberta" : "Resolvida"}
                          />
                          {i.blocksLot ? (
                            <span className="text-[11px] font-semibold text-[var(--factory-text-secondary)]">
                              Com bloqueio
                            </span>
                          ) : null}
                          {i.stepType ? (
                            <span className="text-[11px] text-[var(--factory-text-muted)]">
                              · {stepTypeLabel(i.stepType as StepType)}
                            </span>
                          ) : null}
                        </div>
                      </li>
                    ))}
                  </ul>
                  {can("viewQuality") ? (
                    <Link
                      href="/app/quality?fila=ocorrencias"
                      className="mt-3 inline-block text-[13px] font-semibold text-[var(--factory-brand-dark)] underline-offset-2 hover:underline"
                    >
                      Abrir na Central de Qualidade
                    </Link>
                  ) : null}
                </section>
              ) : null}
            </div>
          ) : null}

          <LotEventTimeline events={events} equipmentById={equipmentById} />
        </div>

        <aside className="min-w-0 space-y-4 xl:sticky xl:top-4" aria-label="Auditoria e etiqueta">
          <TraceabilityAuditPanel
            lot={lot}
            order={order}
            steps={steps}
            events={events}
            incidents={incidents}
            equipmentIds={equipmentIds}
          />
          <LotQrLabel
            variant="side"
            lotCode={lot.lotCode}
            productName={product?.name}
            orderNumber={order?.externalOrderNumber}
          />
        </aside>
      </div>
    </div>
  );
}
