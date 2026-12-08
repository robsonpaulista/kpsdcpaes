import { FactoryChartCard } from "@/components/factory/FactoryChartCard";
import type { ChartBar } from "@/services/production-overview.service";

const SLICE_COLORS = [
  "var(--factory-brand)",
  "var(--factory-brand-dark)",
  "var(--factory-info)",
  "var(--factory-neutral)",
];

type FactoryShiftDistributionProps = {
  title?: string;
  empty: string;
  slices: ChartBar[];
};

/**
 * Produção por turno — rosca com total no centro.
 */
export function FactoryShiftDistribution({
  title = "Produção por turno",
  empty,
  slices,
}: FactoryShiftDistributionProps) {
  const total = slices.reduce((s, x) => s + x.value, 0);
  const hasData = total > 0;
  const r = 42;
  const c = 2 * Math.PI * r;
  let offset = 0;

  const arcs = slices.map((slice, i) => {
    const len = total > 0 ? (slice.value / total) * c : 0;
    const dashoffset = -offset;
    offset += len;
    return {
      ...slice,
      color: SLICE_COLORS[i % SLICE_COLORS.length]!,
      dasharray: `${len} ${c - len}`,
      dashoffset,
    };
  });

  return (
    <FactoryChartCard title={title} className="h-full">
      {!hasData ? (
        <p className="text-sm text-[var(--factory-text-secondary)]">{empty}</p>
      ) : (
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:gap-5">
          <div className="relative size-32 shrink-0">
            <svg viewBox="0 0 100 100" className="size-full -rotate-90">
              <circle
                cx="50"
                cy="50"
                r={r}
                fill="none"
                stroke="var(--factory-neutral-bg)"
                strokeWidth="14"
              />
              {arcs.map((arc) =>
                arc.value > 0 ? (
                  <circle
                    key={arc.key}
                    cx="50"
                    cy="50"
                    r={r}
                    fill="none"
                    stroke={arc.color}
                    strokeWidth="14"
                    strokeDasharray={arc.dasharray}
                    strokeDashoffset={arc.dashoffset}
                    strokeLinecap="butt"
                  />
                ) : null,
              )}
            </svg>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <p className="font-display text-lg font-extrabold tabular-nums text-[var(--factory-text-primary)]">
                {total.toLocaleString("pt-BR")}
              </p>
              <p className="text-[10px] uppercase tracking-wide text-[var(--factory-text-muted)]">
                un.
              </p>
            </div>
          </div>
          <ul className="w-full min-w-0 space-y-2.5">
            {arcs.map((arc) => {
              const pct =
                total > 0 ? Math.round((arc.value / total) * 1000) / 10 : 0;
              return (
                <li key={arc.key} className="min-w-0">
                  <div className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="inline-flex min-w-0 items-center gap-2 truncate font-medium text-[var(--factory-text-primary)]">
                      <span
                        className="size-2.5 shrink-0 rounded-full"
                        style={{ background: arc.color }}
                      />
                      {arc.label}
                    </span>
                    <span className="shrink-0 font-mono tabular-nums text-[var(--factory-text-secondary)]">
                      {arc.value.toLocaleString("pt-BR")} un. · {pct}%
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </FactoryChartCard>
  );
}
