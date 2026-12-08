"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { RefreshCw, Search, SlidersHorizontal, X } from "lucide-react";
import { Select } from "@/components/ui";
import {
  integrationStatusLabel,
  productionStatusLabel,
} from "@/lib/labels/production-status";
import type { IntegrationStatus, ProductionStatus } from "@/types/production";
import { sentenceCase } from "./ProductionOrderStatus";
import "./pcp.css";

export type OrdersFilters = {
  production: ProductionStatus | "ALL";
  integration: IntegrationStatus | "ALL";
  product: string;
  date: string;
};

export const EMPTY_FILTERS: OrdersFilters = {
  production: "ALL",
  integration: "ALL",
  product: "",
  date: "",
};

export function countActiveFilters(f: OrdersFilters): number {
  return [
    f.production !== "ALL",
    f.integration !== "ALL",
    f.product !== "",
    f.date !== "",
  ].filter(Boolean).length;
}

export type OrdersTab = {
  id: string;
  label: string;
  count: number;
  href: string;
};

const PRODUCTION_OPTIONS: ProductionStatus[] = [
  "WAITING",
  "RELEASED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
];

const INTEGRATION_OPTIONS: IntegrationStatus[] = [
  "SYNCED",
  "PENDING_VALIDATION",
  "OUTDATED",
  "ERROR",
  "IGNORED",
];

const controlClass =
  "inline-flex h-10 items-center justify-center gap-2 rounded-[10px] border border-[var(--factory-border)] bg-[var(--factory-surface)] text-sm font-semibold text-[var(--factory-text-secondary)] transition-[background-color,border-color,color] duration-150 hover:border-[var(--factory-brand)] hover:text-[var(--factory-brand-dark)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)]";

export function PcpOrdersToolbar({
  tabs,
  activeTab,
  search,
  onSearch,
  filters,
  onFilters,
  productOptions,
  onRefresh,
  refreshing,
}: {
  tabs: OrdersTab[];
  activeTab: string;
  search: string;
  onSearch: (value: string) => void;
  filters: OrdersFilters;
  onFilters: (next: OrdersFilters) => void;
  productOptions: string[];
  onRefresh: () => void;
  refreshing: boolean;
}) {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const active = countActiveFilters(filters);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (!panelRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div
        role="tablist"
        aria-label="Filtro de ordens"
        className="inline-flex flex-wrap gap-1 rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)] p-1"
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <Link
              key={tab.id}
              href={tab.href}
              role="tab"
              aria-selected={isActive}
              className={`inline-flex h-8 items-center gap-1.5 rounded-[9px] px-3.5 text-[13px] font-semibold transition-[background-color,color] duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--factory-brand)] ${
                isActive
                  ? "bg-[var(--factory-text-primary)] text-white"
                  : "text-[var(--factory-text-secondary)] hover:bg-[var(--factory-neutral-bg)] hover:text-[var(--factory-text-primary)]"
              }`}
            >
              {tab.label}
              <span
                className={`font-mono text-[12px] tabular-nums ${
                  isActive ? "text-white/80" : "text-[var(--factory-text-muted)]"
                }`}
              >
                {tab.count}
              </span>
            </Link>
          );
        })}
      </div>

      <div className="flex min-w-0 flex-1 items-center justify-end gap-2 sm:flex-none">
        <label className="relative block min-w-0 flex-1 sm:w-[19rem] sm:flex-none">
          <span className="sr-only">Buscar ordem ou produto</span>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--factory-text-muted)]"
            strokeWidth={1.75}
            aria-hidden
          />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Buscar ordem ou produto..."
            className="h-10 w-full rounded-[10px] border border-[var(--factory-border)] bg-[var(--factory-surface)] pl-9 pr-3 text-sm text-[var(--factory-text-primary)] outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-[var(--factory-text-muted)] focus:border-[var(--factory-brand)] focus:shadow-[0_0_0_3px_var(--ring)]"
          />
        </label>

        <div ref={panelRef} className="relative">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls={panelId}
            className={`${controlClass} px-3.5`}
          >
            <SlidersHorizontal className="size-4" strokeWidth={1.75} aria-hidden />
            <span className="hidden sm:inline">Filtros</span>
            {active > 0 ? (
              <span className="inline-flex size-5 items-center justify-center rounded-full bg-[var(--factory-brand-dark)] text-[11px] font-bold text-white">
                {active}
              </span>
            ) : null}
          </button>

          {open ? (
            <div
              id={panelId}
              role="dialog"
              aria-label="Filtros de ordens"
              className="absolute right-0 z-20 mt-2 w-[min(20rem,calc(100vw-2rem))] space-y-3 rounded-[14px] border border-[var(--factory-border)] bg-[var(--factory-surface)] p-4 shadow-[0_12px_32px_-12px_rgb(0_0_0/0.25)]"
            >
              <label className="block text-xs font-semibold text-[var(--factory-text-secondary)]">
                Status operacional
                <Select
                  className="mt-1"
                  value={filters.production}
                  onChange={(e) =>
                    onFilters({
                      ...filters,
                      production: e.target.value as OrdersFilters["production"],
                    })
                  }
                >
                  <option value="ALL">Todos</option>
                  {PRODUCTION_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {sentenceCase(productionStatusLabel(s))}
                    </option>
                  ))}
                </Select>
              </label>

              <label className="block text-xs font-semibold text-[var(--factory-text-secondary)]">
                Status de integração
                <Select
                  className="mt-1"
                  value={filters.integration}
                  onChange={(e) =>
                    onFilters({
                      ...filters,
                      integration: e.target.value as OrdersFilters["integration"],
                    })
                  }
                >
                  <option value="ALL">Todos</option>
                  {INTEGRATION_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {sentenceCase(integrationStatusLabel(s))}
                    </option>
                  ))}
                </Select>
              </label>

              <label className="block text-xs font-semibold text-[var(--factory-text-secondary)]">
                Produto
                <Select
                  className="mt-1"
                  value={filters.product}
                  onChange={(e) =>
                    onFilters({ ...filters, product: e.target.value })
                  }
                >
                  <option value="">Todos</option>
                  {productOptions.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </Select>
              </label>

              <label className="block text-xs font-semibold text-[var(--factory-text-secondary)]">
                Data de produção
                <input
                  type="date"
                  value={filters.date}
                  onChange={(e) =>
                    onFilters({ ...filters, date: e.target.value })
                  }
                  className="mt-1 h-10 w-full rounded-[10px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-3 text-sm text-[var(--factory-text-primary)] outline-none focus:border-[var(--factory-brand)] focus:shadow-[0_0_0_3px_var(--ring)]"
                />
              </label>

              <button
                type="button"
                onClick={() => onFilters(EMPTY_FILTERS)}
                disabled={active === 0}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--factory-brand-dark)] hover:underline disabled:cursor-not-allowed disabled:opacity-40 disabled:no-underline"
              >
                <X className="size-3.5" strokeWidth={2} aria-hidden />
                Limpar filtros
              </button>
            </div>
          ) : null}
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          aria-label="Atualizar lista de ordens"
          title="Atualizar"
          className={`${controlClass} w-10 disabled:opacity-60`}
        >
          <RefreshCw
            className={`size-4 ${refreshing ? "pcp-spin" : ""}`}
            strokeWidth={1.75}
            aria-hidden
          />
        </button>
      </div>
    </div>
  );
}
