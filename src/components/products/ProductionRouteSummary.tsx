import { Clock, ListOrdered, Settings2 } from "lucide-react";

type ProductionRouteSummaryProps = {
  totalLabel: string;
  stepCount: number;
  originLabel: string;
  originCustom: boolean;
};

export function ProductionRouteSummary({
  totalLabel,
  stepCount,
  originLabel,
  originCustom,
}: ProductionRouteSummaryProps) {
  return (
    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-3">
      <li className="flex items-center gap-3 rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-4 py-3.5">
        <Clock
          className="size-4 shrink-0 text-[var(--factory-brand)]"
          strokeWidth={1.75}
          aria-hidden
        />
        <div className="min-w-0">
          <p className="font-display text-lg font-extrabold tabular-nums tracking-tight text-[var(--factory-text-primary)]">
            {totalLabel}
          </p>
          <p className="text-[11px] text-[var(--factory-text-secondary)]">
            Tempo padrão total
          </p>
        </div>
      </li>
      <li className="flex items-center gap-3 rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-4 py-3.5">
        <ListOrdered
          className="size-4 shrink-0 text-[var(--factory-brand)]"
          strokeWidth={1.75}
          aria-hidden
        />
        <div className="min-w-0">
          <p className="font-display text-lg font-extrabold tabular-nums tracking-tight text-[var(--factory-text-primary)]">
            {String(stepCount).padStart(2, "0")}
          </p>
          <p className="text-[11px] text-[var(--factory-text-secondary)]">
            Etapas produtivas
          </p>
        </div>
      </li>
      <li className="flex items-center gap-3 rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-4 py-3.5">
        <Settings2
          className="size-4 shrink-0 text-[var(--factory-brand)]"
          strokeWidth={1.75}
          aria-hidden
        />
        <div className="min-w-0">
          <p
            className={`truncate text-[14px] font-bold tracking-tight ${
              originCustom
                ? "text-[var(--factory-info)]"
                : "text-[var(--factory-success)]"
            }`}
          >
            {originLabel}
          </p>
          <p className="text-[11px] text-[var(--factory-text-secondary)]">
            Origem da rota
          </p>
        </div>
      </li>
    </ul>
  );
}
