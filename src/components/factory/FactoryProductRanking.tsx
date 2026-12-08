import { FactoryChartCard } from "@/components/factory/FactoryChartCard";
import { ProductThumbnail } from "@/components/shared/ProductThumbnail";
import type { ChartBar } from "@/services/production-overview.service";

type FactoryProductRankingProps = {
  title?: string;
  empty: string;
  bars: ChartBar[];
};

/**
 * Ranking horizontal de produção por produto (com foto quando houver).
 */
export function FactoryProductRanking({
  title = "Produção por produto",
  empty,
  bars,
}: FactoryProductRankingProps) {
  const visible = bars.filter((b) => b.value > 0);

  return (
    <FactoryChartCard title={title} className="h-full">
      {visible.length === 0 ? (
        <p className="text-sm text-[var(--factory-text-secondary)]">{empty}</p>
      ) : (
        <ul
          className={`space-y-3 ${visible.length > 5 ? "max-h-56 overflow-y-auto pr-1" : ""}`}
        >
          {visible.map((bar) => (
            <li key={bar.key} className="min-w-0">
              <div className="flex items-center gap-2.5">
                <ProductThumbnail
                  imageUrl={bar.imageUrl}
                  alt={bar.label}
                  size="sm"
                  className="!size-9 rounded-[6px]"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate text-[12px] font-semibold text-[var(--factory-text-primary)]">
                      {bar.label}
                    </p>
                    <p className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--factory-text-secondary)]">
                      {bar.valueLabel}
                    </p>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[var(--factory-neutral-bg)]">
                    <div
                      className="h-full rounded-full bg-[var(--factory-brand)] transition-[width] duration-300"
                      style={{
                        width: `${Math.max(0, Math.min(100, bar.sharePercent))}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </FactoryChartCard>
  );
}
