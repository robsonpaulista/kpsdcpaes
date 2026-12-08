"use client";

import Link from "next/link";
import {
  Box,
  CheckCircle2,
  CircleStop,
  Layers,
  Package,
  ClipboardList,
  Boxes,
} from "lucide-react";
import type { FactoryOpsFilter } from "./factory.types";

type Counts = {
  total: number;
  operating: number;
  available: number;
  stopped: number;
  producedToday: number;
};

export function FactoryKpiBar({
  counts,
  filter,
  onFilter,
}: {
  counts: Counts;
  filter: FactoryOpsFilter;
  onFilter: (next: FactoryOpsFilter) => void;
}) {
  const items = [
    {
      key: "total" as const,
      label: "Equipamentos",
      value: String(counts.total),
      icon: Box,
      filter: "all" as FactoryOpsFilter,
      valueClass: "text-[var(--factory-text-primary)]",
      iconClass: "text-[var(--factory-brand)]",
    },
    {
      key: "operating" as const,
      label: "Operando",
      value: String(counts.operating),
      icon: Layers,
      filter: "operating" as FactoryOpsFilter,
      valueClass: "text-[var(--factory-brand-dark)]",
      iconClass: "text-[var(--factory-brand)]",
    },
    {
      key: "available" as const,
      label: "Disponíveis",
      value: String(counts.available),
      icon: CheckCircle2,
      filter: "available" as FactoryOpsFilter,
      valueClass: "text-[var(--factory-success)]",
      iconClass: "text-[var(--factory-success)]",
    },
    {
      key: "stopped" as const,
      label: "Parados",
      value: String(counts.stopped),
      icon: CircleStop,
      filter: "stopped" as FactoryOpsFilter,
      valueClass:
        counts.stopped > 0
          ? "text-[var(--factory-danger)]"
          : "text-[var(--factory-text-primary)]",
      iconClass: "text-[var(--factory-danger)]",
    },
    {
      key: "produced" as const,
      label: "Produzido hoje",
      value: counts.producedToday.toLocaleString("pt-BR"),
      icon: Package,
      filter: null,
      valueClass: "text-[var(--factory-success)]",
      iconClass: "text-[var(--factory-success)]",
      suffix: "un.",
    },
  ];

  return (
    <section
      aria-label="Indicadores operacionais"
      className="overflow-hidden rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)]"
    >
      <div className="flex flex-col gap-0 xl:flex-row xl:items-stretch">
        <ul className="grid min-w-0 flex-1 grid-cols-2 divide-x divide-y divide-[var(--factory-border)] sm:grid-cols-3 lg:grid-cols-5 lg:divide-y-0">
          {items.map((item) => {
            const Icon = item.icon;
            const active = item.filter != null && filter === item.filter;
            const content = (
              <>
                <Icon
                  className={`size-4 shrink-0 ${item.iconClass}`}
                  strokeWidth={1.75}
                  aria-hidden
                />
                <div className="min-w-0">
                  <p
                    className={`font-display text-xl font-extrabold leading-none tabular-nums ${item.valueClass}`}
                  >
                    {item.value}
                    {item.suffix ? (
                      <span className="ml-1 text-[11px] font-semibold opacity-70">
                        {item.suffix}
                      </span>
                    ) : null}
                  </p>
                  <p className="mt-1 truncate text-[11px] text-[var(--factory-text-secondary)]">
                    {item.label}
                  </p>
                </div>
              </>
            );

            return (
              <li key={item.key}>
                {item.filter != null ? (
                  <button
                    type="button"
                    onClick={() => onFilter(item.filter!)}
                    data-active={active ? "true" : "false"}
                    className={`flex min-h-[68px] w-full items-center gap-2.5 px-3.5 py-3 text-left transition-colors duration-150 hover:bg-[var(--factory-header)] ${
                      active ? "bg-[var(--factory-brand-surface)]" : ""
                    }`}
                  >
                    {content}
                  </button>
                ) : (
                  <div className="flex min-h-[68px] w-full items-center gap-2.5 px-3.5 py-3">
                    {content}
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-[var(--factory-border)] px-3 py-2.5 xl:border-l xl:border-t-0 xl:px-4">
          <Shortcut href="/app/products" icon={Package} label="Produtos" />
          <Shortcut
            href="/app/cockpit/production"
            icon={ClipboardList}
            label="Produções"
          />
          <Shortcut
            href="/app/cockpit/production/lots"
            icon={Boxes}
            label="Lotes"
          />
        </div>
      </div>
    </section>
  );
}

function Shortcut({
  href,
  icon: Icon,
  label,
}: {
  href: string;
  icon: typeof Package;
  label: string;
}) {
  return (
    <Link
      href={href}
      className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-3 text-[12px] font-semibold text-[var(--factory-text-secondary)] transition-colors duration-150 hover:bg-[var(--factory-neutral-bg)] hover:text-[var(--factory-text-primary)]"
    >
      <Icon className="size-3.5" strokeWidth={1.75} aria-hidden />
      {label}
    </Link>
  );
}
