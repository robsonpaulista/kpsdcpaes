"use client";

import { LayoutGrid, List, Search } from "lucide-react";

export type ProductCatalogView = "grid" | "list";
export type ProductStatusFilter = "all" | "active" | "inactive";

type ProductCatalogToolbarProps = {
  query: string;
  status: ProductStatusFilter;
  view: ProductCatalogView;
  resultCount: number;
  onQueryChange: (value: string) => void;
  onStatusChange: (value: ProductStatusFilter) => void;
  onViewChange: (value: ProductCatalogView) => void;
};

export function ProductCatalogToolbar({
  query,
  status,
  view,
  resultCount,
  onQueryChange,
  onStatusChange,
  onViewChange,
}: ProductCatalogToolbarProps) {
  return (
    <section
      className="flex flex-col gap-3 rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4"
      aria-label="Pesquisa e filtros"
    >
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
        <label className="relative min-w-0 flex-1 sm:max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--factory-text-muted)]"
            strokeWidth={1.75}
            aria-hidden
          />
          <input
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Buscar produto, código ou ERP…"
            className="h-10 w-full rounded-[10px] border border-[var(--factory-border)] bg-[var(--factory-background)] pl-9 pr-3 text-[13px] text-[var(--factory-text-primary)] outline-none transition-colors placeholder:text-[var(--factory-text-muted)] focus:border-[var(--factory-brand)]"
          />
        </label>

        <select
          value={status}
          onChange={(e) => onStatusChange(e.target.value as ProductStatusFilter)}
          className="h-10 rounded-[10px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-3 text-[13px] font-medium text-[var(--factory-text-primary)] outline-none focus:border-[var(--factory-brand)]"
          aria-label="Filtro de status"
        >
          <option value="all">Todos</option>
          <option value="active">Ativos</option>
          <option value="inactive">Inativos</option>
        </select>

        <span className="text-[12px] text-[var(--factory-text-muted)]">
          {resultCount} resultado{resultCount === 1 ? "" : "s"}
        </span>
      </div>

      <div
        className="inline-flex rounded-[10px] border border-[var(--factory-border)] p-1"
        role="group"
        aria-label="Visualização"
      >
        <button
          type="button"
          onClick={() => onViewChange("grid")}
          aria-pressed={view === "grid"}
          title="Grade"
          className={`inline-flex size-8 items-center justify-center rounded-[8px] transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)] ${
            view === "grid"
              ? "bg-[var(--factory-brand-surface)] text-[var(--factory-brand-dark)]"
              : "text-[var(--factory-text-secondary)] hover:bg-[var(--factory-neutral-bg)]"
          }`}
        >
          <LayoutGrid className="size-4" strokeWidth={1.75} aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => onViewChange("list")}
          aria-pressed={view === "list"}
          title="Lista"
          className={`inline-flex size-8 items-center justify-center rounded-[8px] transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)] ${
            view === "list"
              ? "bg-[var(--factory-brand-surface)] text-[var(--factory-brand-dark)]"
              : "text-[var(--factory-text-secondary)] hover:bg-[var(--factory-neutral-bg)]"
          }`}
        >
          <List className="size-4" strokeWidth={1.75} aria-hidden />
        </button>
      </div>
    </section>
  );
}
