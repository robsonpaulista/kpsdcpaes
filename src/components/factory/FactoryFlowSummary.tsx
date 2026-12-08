import {
  AlertTriangle,
  CirclePause,
  Layers,
  Play,
  Timer,
} from "lucide-react";

export type FactoryFlowSummaryCounts = {
  active: number;
  running: number;
  waiting: number;
  late: number;
  blocked: number;
};

type Item = {
  key: keyof FactoryFlowSummaryCounts;
  label: string;
  icon: typeof Layers;
  valueClass: string;
  iconClass: string;
};

const ITEMS: ReadonlyArray<Item> = [
  {
    key: "active",
    label: "Lotes ativos",
    icon: Layers,
    valueClass: "text-[var(--factory-text-primary)]",
    iconClass: "text-[var(--factory-text-muted)]",
  },
  {
    key: "running",
    label: "Em andamento",
    icon: Play,
    valueClass: "text-[var(--factory-info)]",
    iconClass: "text-[var(--factory-info)]",
  },
  {
    key: "waiting",
    label: "Aguardando início",
    icon: Timer,
    valueClass: "text-[var(--factory-warning)]",
    iconClass: "text-[var(--factory-warning)]",
  },
  {
    key: "late",
    label: "Em atraso",
    icon: AlertTriangle,
    valueClass: "text-[var(--factory-danger)]",
    iconClass: "text-[var(--factory-danger)]",
  },
  {
    key: "blocked",
    label: "Bloqueados",
    icon: CirclePause,
    valueClass: "text-[var(--factory-danger)]",
    iconClass: "text-[var(--factory-danger)]",
  },
];

/**
 * Faixa compacta de contadores do fluxo ao vivo.
 * Contadores não são mutuamente exclusivos (atraso ⊆ andamento).
 */
export function FactoryFlowSummary({
  counts,
}: {
  counts: FactoryFlowSummaryCounts;
}) {
  return (
    <section
      aria-label="Resumo operacional"
      className="overflow-hidden rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)]"
    >
      <ul className="grid grid-cols-2 divide-x divide-y divide-[var(--factory-border)] sm:grid-cols-3 lg:grid-cols-5 lg:divide-y-0">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <li
              key={item.key}
              className="flex min-h-[68px] items-center gap-3 px-4 py-3.5"
            >
              <Icon
                className={`size-4 shrink-0 ${item.iconClass}`}
                strokeWidth={1.75}
                aria-hidden
              />
              <div className="min-w-0">
                <p
                  className={`font-display text-xl font-extrabold leading-none tabular-nums tracking-tight ${item.valueClass}`}
                >
                  {counts[item.key]}
                </p>
                <p className="mt-1 truncate text-[11px] text-[var(--factory-text-secondary)]">
                  {item.label}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
