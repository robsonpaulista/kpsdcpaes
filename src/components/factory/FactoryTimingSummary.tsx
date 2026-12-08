import { Clock, Timer } from "lucide-react";

type TimingItem = {
  label: string;
  value: string;
  detail: string;
  variant: "lot" | "order";
};

type FactoryTimingSummaryProps = {
  lot: TimingItem;
  order: TimingItem;
};

function TimingBlock({ item }: { item: TimingItem }) {
  const Icon = item.variant === "lot" ? Timer : Clock;
  return (
    <div className="flex min-w-0 flex-1 items-center gap-4 px-5 py-4">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-[var(--factory-brand-surface)] text-[var(--factory-brand-dark)]">
        <Icon className="size-5" strokeWidth={1.75} aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="text-[13px] font-medium text-[var(--factory-text-secondary)]">
          {item.label}
        </p>
        <p className="mt-1 font-display text-[1.65rem] font-extrabold leading-none tracking-tight tabular-nums text-[var(--factory-text-primary)]">
          {item.value}
        </p>
        <p className="mt-1.5 text-[12px] text-[var(--factory-text-muted)]">
          {item.detail}
        </p>
      </div>
    </div>
  );
}

/**
 * Faixa horizontal com tempos médios de lote e OP.
 */
export function FactoryTimingSummary({ lot, order }: FactoryTimingSummaryProps) {
  return (
    <section
      className="overflow-hidden rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)]"
      aria-label="Tempos operacionais"
    >
      <div className="flex flex-col sm:flex-row">
        <TimingBlock item={{ ...lot, variant: "lot" }} />
        <div
          className="hidden w-px self-stretch bg-[var(--factory-border)] sm:block"
          aria-hidden
        />
        <div
          className="h-px w-full bg-[var(--factory-border)] sm:hidden"
          aria-hidden
        />
        <TimingBlock item={{ ...order, variant: "order" }} />
      </div>
    </section>
  );
}
