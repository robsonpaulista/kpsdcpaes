import { FactoryChartCard } from "@/components/factory/FactoryChartCard";
import type { ChartBar } from "@/services/production-overview.service";

type FactoryStageTimingChartProps = {
  title?: string;
  empty: string;
  bars: ChartBar[];
};

/**
 * Tempo médio por etapa — barras horizontais proporcionais.
 * Sem largura mínima artificial que distorça a comparação.
 */
export function FactoryStageTimingChart({
  title = "Tempo médio por etapa",
  empty,
  bars,
}: FactoryStageTimingChartProps) {
  const hasData = bars.some((b) => b.value > 0);
  const max = Math.max(1, ...bars.map((b) => b.value));

  return (
    <FactoryChartCard title={title} className="h-full">
      {!hasData ? (
        <p className="text-sm text-[var(--factory-text-secondary)]">{empty}</p>
      ) : (
        <ul className="space-y-3">
          {bars.map((bar) => {
            const widthPct = bar.value > 0 ? (bar.value / max) * 100 : 0;
            return (
              <li key={bar.key} className="min-w-0">
                <div className="flex items-center gap-3">
                  <span className="w-[7.5rem] shrink-0 truncate text-[12px] font-medium text-[var(--factory-text-primary)] sm:w-32">
                    {bar.label}
                  </span>
                  <div className="h-2.5 min-w-0 flex-1 rounded-full bg-[var(--factory-neutral-bg)]">
                    <div
                      className="h-full rounded-full bg-[var(--factory-brand)] transition-[width] duration-300 ease-out"
                      style={{ width: `${widthPct}%` }}
                      title={`${bar.label}: ${bar.valueLabel}`}
                    />
                  </div>
                  <span className="w-14 shrink-0 text-right font-mono text-[11px] tabular-nums text-[var(--factory-text-secondary)]">
                    {bar.valueLabel}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </FactoryChartCard>
  );
}
