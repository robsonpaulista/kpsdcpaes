"use client";

import Link from "next/link";
import {
  Activity,
  ChartNoAxesCombined,
  Gauge,
  Package,
  Target,
} from "lucide-react";
import { FactorySectionHeader } from "@/components/factory/FactorySectionHeader";
import { FactoryStatusBadge } from "@/components/factory/FactoryStatusBadge";
import { MetricTrack } from "@/components/cockpit/home/MetricTrack";
import type { DashboardKpi } from "@/domain/cockpit/dashboard-types";
import { formatBrl, formatPercent } from "@/domain/cockpit/format-dashboard";
import { useCountUp } from "@/hooks/useCountUp";
import {
  severitySoftBgClass,
  severityTextClass,
} from "@/lib/severity/getSeverity";
import type { LucideIcon } from "lucide-react";

function formatPulseValue(kpi: DashboardKpi, animated: number | null): string {
  if (kpi.value == null) return "";
  if (animated == null || kpi.valueRaw == null) return kpi.value;
  if (kpi.id === "losses") return formatBrl(Math.round(animated));
  if (kpi.id === "efficiency" || kpi.id === "adherence") {
    return formatPercent(Math.round(animated), 0);
  }
  if (kpi.id === "production-today") {
    return `${Math.round(animated).toLocaleString("pt-BR")} un.`;
  }
  return Math.round(animated).toLocaleString("pt-BR");
}

function kpiIcon(id: string): LucideIcon {
  if (id === "production-today") return Package;
  if (id === "adherence") return Target;
  if (id === "efficiency") return Gauge;
  if (id === "losses") return ChartNoAxesCombined;
  return Activity;
}

function PulseCell({ kpi }: { kpi: DashboardKpi }) {
  const empty = kpi.value == null;
  const animated = useCountUp(empty ? null : kpi.valueRaw, {
    enabled: !empty,
  });
  const Icon = kpiIcon(kpi.id);

  const direction =
    kpi.id === "losses"
      ? ("lowerIsBetter" as const)
      : ("higherIsBetter" as const);

  return (
    <article className="flex min-h-[148px] flex-col rounded-[14px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-[18px] py-[18px]">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Icon
            className="size-4 shrink-0 text-[var(--factory-brand)]"
            strokeWidth={1.75}
            aria-hidden
          />
          <p className="truncate text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--factory-text-muted)]">
            {kpi.pulseLabel ?? kpi.label}
          </p>
        </div>
        <span
          className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${severitySoftBgClass(kpi.deltaTone)}`}
        >
          {kpi.deltaLabel}
        </span>
      </div>

      {empty ? (
        <div className="mt-3 flex flex-1 flex-col">
          <p className="font-display text-[1.35rem] font-bold tracking-tight text-[var(--factory-text-primary)]">
            {kpi.id === "efficiency"
              ? "Aguardando"
              : kpi.id === "adherence"
                ? "Não calculado"
                : "Sem dado"}
          </p>
          <p className="mt-1.5 text-[12px] leading-snug text-[var(--factory-text-secondary)]">
            {kpi.emptyHint ?? kpi.metaLabel}
          </p>
          {kpi.id === "adherence" ? (
            <div className="mt-2">
              <FactoryStatusBadge label="Sem plano" tone="warning" />
            </div>
          ) : null}
          {kpi.emptyCtaLabel ? (
            <Link
              href={kpi.href}
              className="dc-link mt-auto pt-3 inline-block text-[12px] font-semibold"
            >
              {kpi.emptyCtaLabel}
            </Link>
          ) : null}
        </div>
      ) : (
        <div className="mt-3 flex flex-1 flex-col">
          <p
            className={`font-display text-[clamp(1.75rem,2.2vw,2.1rem)] font-extrabold leading-none tracking-tight tabular-nums ${severityTextClass(
              kpi.severity === "neutral" ? "neutral" : kpi.severity,
            )}`}
          >
            {formatPulseValue(kpi, animated)}
          </p>
          <p className="mt-2 text-[12px] leading-snug text-[var(--factory-text-secondary)]">
            {kpi.metaLabel}
          </p>
          <div className="mt-auto pt-4">
            <MetricTrack
              value={kpi.valueRaw}
              meta={kpi.metaRaw}
              direction={direction}
              severity={kpi.severity}
            />
          </div>
        </div>
      )}
    </article>
  );
}

export function OperationalPulse({
  kpis,
  shiftLabel,
}: {
  kpis: DashboardKpi[];
  shiftLabel: string;
}) {
  return (
    <section aria-label="Pulso operacional" className="factory-fade-in">
      <FactorySectionHeader
        title="Pulso operacional"
        description={`${shiftLabel} · Atualização em tempo real`}
        icon={Activity}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <PulseCell key={kpi.id} kpi={kpi} />
        ))}
      </div>
    </section>
  );
}
