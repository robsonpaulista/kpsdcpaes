"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Input, Select } from "@/components/ui";
import {
  EMPTY_PRODUCTION_FILTERS,
  type ProductionListFilters,
} from "@/lib/production/list-filters";
import type { Product } from "@/types/production";
import type { QualityQueue } from "./quality-model";
import "@/components/pcp/pcp.css";

export const QUEUE_LABEL: Record<QualityQueue, string> = {
  analise: "Fila de análises",
  ocorrencias: "Ocorrências",
  bloqueados: "Bloqueados",
  historico: "Histórico",
};

export function countActiveFilters(f: ProductionListFilters): number {
  return [
    f.dateFrom,
    f.dateTo,
    f.productId,
    f.lotQuery.trim(),
    f.opQuery.trim(),
  ].filter(Boolean).length;
}

const fieldLabel =
  "block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--factory-text-muted)]";

export function QualityQueueToolbar({
  queue,
  onQueue,
  counts,
  search,
  onSearch,
  filters,
  onFilters,
  catalog,
}: {
  queue: QualityQueue;
  onQueue: (queue: QualityQueue) => void;
  counts: Record<QualityQueue, number>;
  search: string;
  onSearch: (value: string) => void;
  filters: ProductionListFilters;
  onFilters: (next: ProductionListFilters) => void;
  catalog: Product[];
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

  function patch<K extends keyof ProductionListFilters>(
    key: K,
    value: ProductionListFilters[K],
  ) {
    onFilters({ ...filters, [key]: value });
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div
        role="tablist"
        aria-label="Filas da Central de Qualidade"
        className="inline-flex max-w-full flex-wrap gap-1 rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)] p-1"
      >
        {(Object.keys(QUEUE_LABEL) as QualityQueue[]).map((id) => {
          const isActive = id === queue;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onQueue(id)}
              className={`inline-flex h-8 items-center gap-1.5 rounded-[9px] px-3.5 text-[13px] font-semibold transition-[background-color,color] duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--factory-brand)] ${
                isActive
                  ? "bg-[var(--factory-text-primary)] text-white"
                  : "text-[var(--factory-text-secondary)] hover:bg-[var(--factory-neutral-bg)] hover:text-[var(--factory-text-primary)]"
              }`}
            >
              {QUEUE_LABEL[id]}
              <span
                className={`font-mono text-[12px] tabular-nums ${
                  isActive ? "text-white/80" : "text-[var(--factory-text-muted)]"
                }`}
              >
                {counts[id]}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex min-w-0 flex-1 items-center justify-end gap-2 sm:flex-none">
        <label className="relative block min-w-0 flex-1 sm:w-[19rem] sm:flex-none">
          <span className="sr-only">Buscar lote, produto ou OP</span>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--factory-text-muted)]"
            strokeWidth={1.75}
            aria-hidden
          />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Buscar lote, produto ou OP..."
            className="h-10 w-full rounded-[10px] border border-[var(--factory-border)] bg-[var(--factory-surface)] pl-9 pr-3 text-sm text-[var(--factory-text-primary)] outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-[var(--factory-text-muted)] focus:border-[var(--factory-brand)] focus:shadow-[0_0_0_3px_var(--ring)]"
          />
        </label>

        <div ref={panelRef} className="relative">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls={panelId}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-[10px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-3.5 text-sm font-semibold text-[var(--factory-text-secondary)] transition-[background-color,border-color,color] duration-150 hover:border-[var(--factory-brand)] hover:text-[var(--factory-brand-dark)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)]"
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
              aria-label="Filtros"
              className="absolute right-0 z-20 mt-2 w-[min(22rem,calc(100vw-2rem))] space-y-3 rounded-[14px] border border-[var(--factory-border)] bg-[var(--factory-surface)] p-4 shadow-[0_12px_32px_-12px_rgb(0_0_0/0.25)]"
            >
              <div className="grid grid-cols-2 gap-3">
                <label className={fieldLabel}>
                  De
                  <Input
                    type="date"
                    className="mt-1.5"
                    value={filters.dateFrom}
                    onChange={(e) => patch("dateFrom", e.target.value)}
                  />
                </label>
                <label className={fieldLabel}>
                  Até
                  <Input
                    type="date"
                    className="mt-1.5"
                    value={filters.dateTo}
                    onChange={(e) => patch("dateTo", e.target.value)}
                  />
                </label>
              </div>
              <label className={fieldLabel}>
                Produto
                <Select
                  className="mt-1.5"
                  value={filters.productId}
                  onChange={(e) => patch("productId", e.target.value)}
                >
                  <option value="">Todos</option>
                  {catalog.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </Select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className={fieldLabel}>
                  Lote
                  <Input
                    className="mt-1.5"
                    placeholder="Ex.: HB26091701"
                    value={filters.lotQuery}
                    onChange={(e) => patch("lotQuery", e.target.value)}
                  />
                </label>
                <label className={fieldLabel}>
                  OP
                  <Input
                    className="mt-1.5"
                    placeholder="Ex.: 260917-001"
                    value={filters.opQuery}
                    onChange={(e) => patch("opQuery", e.target.value)}
                  />
                </label>
              </div>
              <button
                type="button"
                onClick={() => onFilters(EMPTY_PRODUCTION_FILTERS)}
                disabled={active === 0}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--factory-brand-dark)] hover:underline disabled:cursor-not-allowed disabled:opacity-40 disabled:no-underline"
              >
                <X className="size-3.5" strokeWidth={2} aria-hidden />
                Limpar filtros
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
