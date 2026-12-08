"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ChartNoAxesCombined,
  Gauge,
  Package,
  Target,
} from "lucide-react";
import { FactoryMetricCard } from "@/components/factory/FactoryMetricCard";
import {
  FactoryPeriodFilter,
  type FactoryPeriodPreset,
} from "@/components/factory/FactoryPeriodFilter";
import { FactoryProductRanking } from "@/components/factory/FactoryProductRanking";
import { FactoryProductionTrend } from "@/components/factory/FactoryProductionTrend";
import { FactoryShiftDistribution } from "@/components/factory/FactoryShiftDistribution";
import { FactoryStageLosses } from "@/components/factory/FactoryStageLosses";
import { FactoryStageTimingChart } from "@/components/factory/FactoryStageTimingChart";
import { FactoryTimingSummary } from "@/components/factory/FactoryTimingSummary";
import { Alert, EmptyState } from "@/components/ui";
import { formatBrl } from "@/domain/cockpit/format-dashboard";
import { useCockpitPageTitle } from "@/hooks/useCockpitPageTitle";
import { useFactoryLiveReload } from "@/hooks/useFactoryLiveReload";
import { getFirestoreDb, isFirebaseConfigured } from "@/lib/firebase/client";
import { formatDateBr } from "@/lib/format/date";
import {
  defaultOverviewPeriod,
  formatMinutes,
  getProductionOverviewMetrics,
  overviewPeriodPreset,
  type ProductionOverviewMetrics,
  type ProductionOverviewPeriod,
} from "@/services/production-overview.service";

function formatUnits(n: number): string {
  return `${n.toLocaleString("pt-BR")} un.`;
}

function formatPct(n: number | null): string {
  if (n == null) return "—";
  return `${n.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
}

function periodsEqual(
  a: ProductionOverviewPeriod,
  b: ProductionOverviewPeriod,
): boolean {
  return a.dateFrom === b.dateFrom && a.dateTo === b.dateTo;
}

function resolvePreset(period: ProductionOverviewPeriod): FactoryPeriodPreset {
  if (periodsEqual(period, overviewPeriodPreset(1))) return "1";
  if (periodsEqual(period, overviewPeriodPreset(7))) return "7";
  if (periodsEqual(period, overviewPeriodPreset(30))) return "30";
  return "custom";
}

function adherenceTone(
  pct: number | null,
): "default" | "success" | "warning" | "danger" | "neutral" {
  if (pct == null) return "neutral";
  if (pct >= 95) return "success";
  if (pct >= 80) return "warning";
  return "danger";
}

function yieldTone(
  lossUnits: number,
  yieldPercent: number | null,
): "default" | "success" | "warning" | "danger" | "neutral" {
  if (yieldPercent == null) return "neutral";
  if (lossUnits <= 0) return "success";
  if (yieldPercent >= 95) return "warning";
  return "danger";
}

/**
 * Produção · Indicadores — KPIs e gráficos do período selecionado.
 */
export function ProductionOverviewClient() {
  useCockpitPageTitle("Produção", "Desempenho e execução industrial");

  const [period, setPeriod] = useState<ProductionOverviewPeriod>(
    defaultOverviewPeriod,
  );
  const [draft, setDraft] = useState<ProductionOverviewPeriod>(
    defaultOverviewPeriod,
  );
  const [metrics, setMetrics] = useState<ProductionOverviewMetrics | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!opts?.silent) setLoading(true);
      setError(null);
      try {
        if (!isFirebaseConfigured()) {
          throw new Error("Firebase não configurado.");
        }
        const db = getFirestoreDb();
        const data = await getProductionOverviewMetrics(db, period);
        setMetrics(data);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Falha ao carregar indicadores",
        );
        if (!opts?.silent) setMetrics(null);
      } finally {
        setLoading(false);
      }
    },
    [period],
  );

  useEffect(() => {
    void load();
  }, [load]);

  useFactoryLiveReload(load);

  function applyPeriod(next: ProductionOverviewPeriod) {
    setDraft(next);
    setPeriod(next);
  }

  function applyDraft() {
    const next = {
      dateFrom: draft.dateFrom || period.dateFrom,
      dateTo: draft.dateTo || draft.dateFrom || period.dateTo,
    };
    if (next.dateFrom > next.dateTo) {
      setError("A data inicial não pode ser depois da final.");
      return;
    }
    setPeriod(next);
  }

  const periodLabel =
    period.dateFrom === period.dateTo
      ? formatDateBr(period.dateFrom)
      : `${formatDateBr(period.dateFrom)} – ${formatDateBr(period.dateTo)}`;

  const activePreset = useMemo(() => resolvePreset(draft), [draft]);

  const adherenceBadge =
    metrics?.adherencePercent != null
      ? {
          label: `${metrics.adherencePercent - 100 >= 0 ? "+" : ""}${(
            Math.round((metrics.adherencePercent - 100) * 10) / 10
          )
            .toLocaleString("pt-BR", { maximumFractionDigits: 1 })} pp`,
          tone: adherenceTone(metrics.adherencePercent) as
            | "success"
            | "warning"
            | "danger"
            | "neutral",
        }
      : undefined;

  return (
    <div className="factory-fade-in space-y-4 lg:space-y-[18px]">
      <FactoryPeriodFilter
        dateFrom={draft.dateFrom}
        dateTo={draft.dateTo}
        appliedLabel={periodLabel}
        activePreset={activePreset}
        loading={loading}
        onPreset={(id) => {
          const days = id === "1" ? 1 : id === "7" ? 7 : 30;
          applyPeriod(overviewPeriodPreset(days));
        }}
        onChangeFrom={(value) =>
          setDraft((prev) => ({ ...prev, dateFrom: value }))
        }
        onChangeTo={(value) =>
          setDraft((prev) => ({ ...prev, dateTo: value }))
        }
        onApply={applyDraft}
      />

      {error ? <Alert tone="critical">{error}</Alert> : null}

      {loading && !metrics ? (
        <div className="space-y-4" aria-busy="true">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-[148px] animate-pulse rounded-[14px] border border-[var(--factory-border)] bg-[var(--factory-surface)]"
              />
            ))}
          </div>
          <div className="h-24 animate-pulse rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)]" />
          <div className="h-56 animate-pulse rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)]" />
        </div>
      ) : !metrics ? (
        <EmptyState
          title="Sem dados para o período"
          detail="Ajuste as datas ou aguarde apontamentos no chão."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <FactoryMetricCard
              label="Produção"
              icon={Package}
              value={loading ? "…" : formatUnits(metrics.realizedUnits)}
              detail={
                loading
                  ? undefined
                  : `${metrics.completedLots} lote${metrics.completedLots === 1 ? "" : "s"} finalizado${metrics.completedLots === 1 ? "" : "s"}`
              }
            />
            <FactoryMetricCard
              label="Programado × realizado"
              icon={Target}
              value={
                loading
                  ? "…"
                  : metrics.adherencePercent == null
                    ? "Sem plano"
                    : formatPct(metrics.adherencePercent)
              }
              detail={
                loading
                  ? undefined
                  : metrics.plannedUnits > 0
                    ? `${formatUnits(metrics.realizedUnits)} de ${formatUnits(metrics.plannedUnits)} programadas`
                    : "Nenhuma OP programada no período"
              }
              tone={adherenceTone(metrics.adherencePercent)}
              badge={adherenceBadge}
              progress={
                metrics.adherencePercent != null
                  ? Math.min(100, metrics.adherencePercent)
                  : null
              }
            />
            <FactoryMetricCard
              label="Eficiência global"
              icon={Gauge}
              value={
                loading
                  ? "…"
                  : metrics.onTimePercent != null
                    ? formatPct(metrics.onTimePercent)
                    : "—"
              }
              detail={
                loading
                  ? undefined
                  : metrics.onTimePercent != null
                    ? `${metrics.timedSteps} etapa(s) com timing no período`
                    : "Sem timing suficiente no período"
              }
              tone={metrics.onTimePercent == null ? "neutral" : "default"}
              progress={
                metrics.onTimePercent != null
                  ? Math.min(100, metrics.onTimePercent)
                  : null
              }
            />
            <FactoryMetricCard
              label="Rendimento (saída – perda)"
              icon={ChartNoAxesCombined}
              value={loading ? "…" : formatPct(metrics.yieldPercent)}
              detail={
                loading
                  ? undefined
                  : `${formatUnits(metrics.lossUnits)} perdidas · ${formatBrl(metrics.lossBrl)}`
              }
              tone={yieldTone(metrics.lossUnits, metrics.yieldPercent)}
              progress={
                metrics.yieldPercent != null
                  ? Math.min(100, metrics.yieldPercent)
                  : null
              }
            />
          </div>

          <FactoryTimingSummary
            lot={{
              label: "Tempo médio do lote",
              value:
                loading
                  ? "…"
                  : metrics.avgLotMinutes != null
                    ? formatMinutes(metrics.avgLotMinutes)
                    : "—",
              detail:
                metrics.lotsWithDuration > 0
                  ? `Com base em ${metrics.lotsWithDuration} lote${metrics.lotsWithDuration === 1 ? "" : "s"} concluído${metrics.lotsWithDuration === 1 ? "" : "s"}`
                  : "Sem lotes concluídos com duração no período",
              variant: "lot",
            }}
            order={{
              label: "Tempo médio da OP",
              value:
                loading
                  ? "…"
                  : metrics.avgOrderMinutes != null
                    ? formatMinutes(metrics.avgOrderMinutes)
                    : "—",
              detail:
                metrics.ordersWithDuration > 0
                  ? `Com base em ${metrics.ordersWithDuration} OP${metrics.ordersWithDuration === 1 ? "" : "s"} com lote${metrics.ordersWithDuration === 1 ? "" : "s"} finalizado${metrics.ordersWithDuration === 1 ? "" : "s"}`
                  : "Sem OPs com duração no período",
              variant: "order",
            }}
          />

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-3 lg:gap-3">
            <div className="min-w-0 lg:col-span-1">
              <FactoryProductionTrend
                empty="Sem saídas ou perdas no período."
                production={metrics.productionByDay}
                losses={metrics.lossByDay}
              />
            </div>
            <div className="min-w-0 lg:col-span-1">
              <FactoryStageTimingChart
                empty="Sem etapas concluídas com duração neste período."
                bars={metrics.avgMinutesByStep}
              />
            </div>
            <div className="flex min-w-0 flex-col gap-3 lg:col-span-1">
              <FactoryShiftDistribution
                empty="Nenhuma saída de embalagem neste período."
                slices={metrics.productionByShift}
              />
              <FactoryProductRanking
                empty="Nenhuma saída de embalagem neste período."
                bars={metrics.productionByProduct}
              />
            </div>
          </div>

          <FactoryStageLosses
            bars={metrics.lossByStep}
            lossUnits={metrics.lossUnits}
          />
        </>
      )}
    </div>
  );
}
