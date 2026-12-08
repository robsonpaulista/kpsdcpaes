import { Box, Database, Layers } from "lucide-react";

export type ProductCatalogCounts = {
  total: number;
  active: number;
  inactive: number;
  withErp: number;
};

type Item = {
  key: keyof ProductCatalogCounts;
  label: string;
  icon: typeof Box;
  valueClass: string;
  iconClass: string;
};

const ITEMS: ReadonlyArray<Item> = [
  {
    key: "total",
    label: "Produtos",
    icon: Box,
    valueClass: "text-[var(--factory-text-primary)]",
    iconClass: "text-[var(--factory-text-muted)]",
  },
  {
    key: "active",
    label: "Ativos",
    icon: Layers,
    valueClass: "text-[var(--factory-success)]",
    iconClass: "text-[var(--factory-success)]",
  },
  {
    key: "inactive",
    label: "Inativos",
    icon: Layers,
    valueClass: "text-[var(--factory-text-primary)]",
    iconClass: "text-[var(--factory-text-muted)]",
  },
  {
    key: "withErp",
    label: "Com código ERP",
    icon: Database,
    valueClass: "text-[var(--factory-brand-dark)]",
    iconClass: "text-[var(--factory-brand)]",
  },
];

export function ProductCatalogSummary({
  counts,
}: {
  counts: ProductCatalogCounts;
}) {
  return (
    <section
      aria-label="Indicadores do catálogo"
      className="overflow-hidden rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)]"
    >
      <ul className="grid grid-cols-2 divide-x divide-y divide-[var(--factory-border)] sm:grid-cols-4 sm:divide-y-0">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <li
              key={item.key}
              className="flex min-h-[72px] items-center gap-3 px-4 py-3.5"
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
