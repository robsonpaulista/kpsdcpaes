"use client";

import { useState } from "react";
import Link from "next/link";
import { CircleCheck, ChevronDown, ChevronUp } from "lucide-react";
import { FactoryChartCard } from "@/components/factory/FactoryChartCard";
import type { ChartBar } from "@/services/production-overview.service";

type FactoryStageLossesProps = {
  title?: string;
  bars: ChartBar[];
  /** Total de unidades perdidas no período (fonte dos dados). */
  lossUnits: number;
};

/**
 * Perdas por etapa — faixa compacta quando zerado; gráfico completo quando há perdas.
 */
export function FactoryStageLosses({
  title = "Perdas por etapa",
  bars,
  lossUnits,
}: FactoryStageLossesProps) {
  const hasLosses = lossUnits > 0;
  const [expanded, setExpanded] = useState(false);

  if (!hasLosses) {
    return (
      <section className="rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-4 py-3.5 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <CircleCheck
              className="size-5 shrink-0 text-[var(--factory-success)]"
              strokeWidth={1.75}
              aria-hidden
            />
            <div className="min-w-0">
              <p className="font-display text-[15px] font-bold text-[var(--factory-text-primary)]">
                {title}
              </p>
              <p className="text-[12px] text-[var(--factory-text-secondary)]">
                Nenhuma perda registrada no período ·{" "}
                <span className="font-mono tabular-nums">0 un. perdidas</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/app/quality/losses"
              className="dc-link text-xs font-semibold"
            >
              Perdas →
            </Link>
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="inline-flex items-center gap-1 rounded-[8px] border border-[var(--factory-border)] px-2.5 py-1.5 text-[12px] font-medium text-[var(--factory-text-secondary)] transition-colors hover:bg-[var(--factory-neutral-bg)]"
            >
              {expanded ? "Ocultar etapas" : "Ver etapas"}
              {expanded ? (
                <ChevronUp className="size-3.5" strokeWidth={1.75} />
              ) : (
                <ChevronDown className="size-3.5" strokeWidth={1.75} />
              )}
            </button>
          </div>
        </div>
        {expanded ? (
          <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {bars.map((bar) => (
              <li
                key={bar.key}
                className="flex items-center justify-between gap-2 rounded-[8px] bg-[var(--factory-neutral-bg)] px-3 py-2 text-[12px]"
              >
                <span className="truncate text-[var(--factory-text-primary)]">
                  {bar.label}
                </span>
                <span className="font-mono tabular-nums text-[var(--factory-text-muted)]">
                  0 un.
                </span>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    );
  }

  return (
    <FactoryChartCard
      title={title}
      actions={
        <Link href="/app/quality/losses" className="dc-link text-xs font-semibold">
          Perdas →
        </Link>
      }
    >
      <ul className="space-y-3">
        {bars.map((bar) => (
          <li key={bar.key} className="min-w-0">
            <div className="flex items-center gap-3">
              <span className="w-[7.5rem] shrink-0 truncate text-[12px] font-medium text-[var(--factory-text-primary)] sm:w-32">
                {bar.label}
              </span>
              <div className="h-2.5 min-w-0 flex-1 rounded-full bg-[var(--factory-neutral-bg)]">
                <div
                  className="h-full rounded-full bg-[var(--factory-danger)] transition-[width] duration-300"
                  style={{
                    width: `${Math.max(0, Math.min(100, bar.sharePercent))}%`,
                  }}
                />
              </div>
              <span className="w-[7.5rem] shrink-0 text-right font-mono text-[11px] tabular-nums text-[var(--factory-text-secondary)]">
                {bar.valueLabel}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </FactoryChartCard>
  );
}
