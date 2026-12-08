"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CalendarCheck2,
  ChartNoAxesCombined,
  CircleStop,
  Clock3,
  Wrench,
} from "lucide-react";
import { OverviewBarChart } from "@/components/cockpit/OverviewBarChart";
import { OverviewDonutChart } from "@/components/cockpit/OverviewDonutChart";
import { OverviewLineChart } from "@/components/cockpit/OverviewLineChart";
import { EquipmentPeriodPicker } from "@/components/equipment/EquipmentPeriodPicker";
import { EquipmentSubnav } from "@/components/equipment/EquipmentSubnav";
import { FactoryMetricCard } from "@/components/factory/FactoryMetricCard";
import { Alert, EmptyState } from "@/components/ui";
import { formatBrl } from "@/domain/cockpit/format-dashboard";
import { useCockpitPageTitle } from "@/hooks/useCockpitPageTitle";
import { useEquipmentManagementData } from "@/hooks/useEquipmentManagementData";
import { formatDateTimeBr } from "@/lib/format/date";
import {
  downtimeCategoryLabel,
  formatDurationMinutes,
} from "@/lib/labels/maintenance";
import {
  computeEquipmentMetrics,
  equipmentPeriodPreset,
  type EquipmentPeriod,
} from "@/services/equipment-management.service";

function formatPct(n: number | null): string {
  if (n == null) return "—";
  return `${n.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
}

/**
 * Indicadores de desempenho e confiabilidade do parque industrial.
 */
export function EquipmentOverviewClient() {
  useCockpitPageTitle(
    "Equipamentos",
    "Gestão e disponibilidade dos ativos industriais",
  );
  const { data, loading, error } = useEquipmentManagementData();
  const [period, setPeriod] = useState<EquipmentPeriod>(() =>
    equipmentPeriodPreset(30),
  );
  const [periodError, setPeriodError] = useState<string | null>(null);

  const metrics = useMemo(
    () => computeEquipmentMetrics(data, period),
    [data, period],
  );
  const longest = useMemo(
    () =>
      [...metrics.periodDowntimes]
        .sort((a, b) => {
          const da = a.endedAt
            ? (a.durationMinutes ?? 0)
            : Number.POSITIVE_INFINITY;
          const db = b.endedAt
            ? (b.durationMinutes ?? 0)
            : Number.POSITIVE_INFINITY;
          return db - da;
        })
        .slice(0, 5),
    [metrics.periodDowntimes],
  );

  return (
    <div className="factory-fade-in space-y-4 lg:space-y-[18px]">
      <EquipmentSubnav />

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold tracking-tight text-[var(--factory-text-primary)]">
            Desempenho dos equipamentos
          </h2>
          <p className="mt-0.5 text-[13px] text-[var(--factory-text-secondary)]">
            Disponibilidade, paradas e cumprimento das preventivas no período.
          </p>
        </div>
      </div>

      <EquipmentPeriodPicker
        period={period}
        onChange={(next) => {
          setPeriodError(null);
          setPeriod(next);
        }}
        onInvalid={setPeriodError}
        loading={loading}
      />

      {error || periodError ? (
        <Alert tone="critical">{periodError ?? error}</Alert>
      ) : null}

      {loading ? (
        <div className="space-y-4" aria-busy="true">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-[148px] animate-pulse rounded-[14px] border border-[var(--factory-border)] bg-[var(--factory-surface)]"
              />
            ))}
          </div>
          <div className="h-56 animate-pulse rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)]" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <FactoryMetricCard
              label="Disponibilidade"
              icon={Activity}
              value={formatPct(metrics.availabilityPercent)}
              detail={
                metrics.availabilityPercent != null
                  ? `Base de 24h/dia · ${metrics.equipmentCount} ativo(s)`
                  : "Sem base de equipamentos ativos"
              }
              tone={
                metrics.availabilityPercent == null
                  ? "neutral"
                  : metrics.availabilityPercent < 90
                    ? "warning"
                    : "success"
              }
              progress={metrics.availabilityPercent}
            />
            <FactoryMetricCard
              label="Tempo parado"
              icon={CircleStop}
              value={formatDurationMinutes(metrics.downtimeMinutes)}
              detail={
                metrics.downtimeCount > 0
                  ? `${metrics.downtimeCount} parada(s) no período`
                  : "Nenhuma parada registrada"
              }
              tone={metrics.downtimeMinutes > 0 ? "warning" : "default"}
            />
            <FactoryMetricCard
              label="Tempo médio de reparo (MTTR)"
              icon={Wrench}
              value={formatDurationMinutes(metrics.mttrMinutes)}
              detail={
                metrics.mttrMinutes != null
                  ? "Média das paradas encerradas no período"
                  : "MTTR · Sem registros"
              }
              tone={metrics.mttrMinutes == null ? "neutral" : "default"}
            />
            <FactoryMetricCard
              label="Preventivas no prazo"
              icon={CalendarCheck2}
              value={formatPct(metrics.preventiveCompliancePercent)}
              detail={
                metrics.preventiveDue > 0
                  ? `${metrics.preventiveOnTime} de ${metrics.preventiveDue} previstas até hoje`
                  : "Nenhuma prevista no período"
              }
              tone={
                metrics.preventiveCompliancePercent == null
                  ? "neutral"
                  : metrics.preventiveCompliancePercent < 80
                    ? "warning"
                    : "success"
              }
              progress={metrics.preventiveCompliancePercent}
            />
            <FactoryMetricCard
              label="Manutenções concluídas"
              icon={ChartNoAxesCombined}
              value={String(metrics.maintenanceCompleted)}
              detail={`Custo registrado: ${formatBrl(metrics.maintenanceCost)}`}
            />
            <FactoryMetricCard
              label="Manutenções atrasadas"
              icon={AlertTriangle}
              value={String(metrics.overdueCount)}
              detail="Situação atual"
              tone={metrics.overdueCount > 0 ? "danger" : "default"}
              badge={
                metrics.overdueCount > 0
                  ? { label: "Atenção", tone: "danger" }
                  : undefined
              }
            />
          </div>

          <OverviewLineChart
            title="Evolução do tempo parado"
            empty="Nenhuma parada registrada no período."
            series={[
              {
                id: "downtime",
                label: "Tempo parado (min)",
                color: "var(--factory-danger)",
                points: metrics.downtimeByDay,
              },
            ]}
          />

          <div className="grid gap-4 lg:grid-cols-2">
            <OverviewBarChart
              title="Tempo parado por categoria"
              empty="Sem ocorrências no período."
              bars={metrics.downtimeByCategory}
            />
            <OverviewBarChart
              title="Tempo parado por equipamento"
              empty="Sem ocorrências no período."
              bars={metrics.downtimeByEquipment}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <OverviewDonutChart
              title="Manutenções concluídas por tipo"
              empty="Nenhuma manutenção concluída no período."
              slices={metrics.maintenanceByType}
            />
            <section className="rounded-[14px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-5 py-5">
              <div className="flex items-center gap-2">
                <Clock3
                  className="size-4 text-[var(--factory-brand)]"
                  strokeWidth={1.75}
                  aria-hidden
                />
                <h2 className="text-sm font-semibold tracking-tight text-[var(--factory-text-primary)]">
                  Maiores paradas do período
                </h2>
              </div>
              {longest.length === 0 ? (
                <div className="mt-6">
                  <EmptyState
                    title="Nenhuma parada no período"
                    detail="As maiores ocorrências de indisponibilidade aparecerão aqui."
                  />
                </div>
              ) : (
                <ul className="mt-3 divide-y divide-[var(--factory-border)]">
                  {longest.map((d) => (
                    <li
                      key={d.id}
                      className="flex items-center justify-between gap-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[var(--factory-text-primary)]">
                          <Link
                            href={`/app/equipment/${encodeURIComponent(d.equipmentId)}`}
                            className="font-mono hover:text-[var(--factory-brand-dark)]"
                          >
                            {d.equipmentCode}
                          </Link>{" "}
                          · {downtimeCategoryLabel(d.category)}
                        </p>
                        <p className="truncate text-xs text-[var(--factory-text-muted)]">
                          {formatDateTimeBr(d.startedAt)}
                          {d.reason ? ` · ${d.reason}` : ""}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-[var(--factory-text-primary)]">
                        {d.endedAt
                          ? formatDurationMinutes(d.durationMinutes)
                          : "em aberto"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
