"use client";

import { ChevronRight, Package } from "lucide-react";
import type { ReactNode } from "react";
import { STEP_ICON } from "@/components/factory/step-icons";
import { stepTypeLabel } from "@/domain/production/process-route";
import { getStation } from "@/domain/production/stations";
import type { StepType } from "@/types/production";
import "@/components/pcp/pcp.css";
import "./quality.css";

/** Contêiner da tabela operacional (mesmo padrão visual do PCP). */
export function QualityTableShell({
  label,
  gridClass,
  headers,
  children,
}: {
  label: string;
  gridClass: string;
  headers: ReadonlyArray<string>;
  children: ReactNode;
}) {
  return (
    <section aria-label={label} className="pcp-card overflow-hidden">
      <div
        aria-hidden
        className={`hidden border-b border-[var(--factory-border)] bg-[color-mix(in_srgb,var(--factory-neutral-bg)_70%,var(--factory-surface))] px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--factory-text-muted)] xl:grid xl:items-center xl:gap-4 ${gridClass}`}
      >
        {headers.map((h, i) => (
          <span key={`${h}-${i}`}>{h}</span>
        ))}
      </div>
      <ul>{children}</ul>
    </section>
  );
}

/** Linha clicável: botão único (teclado/leitor de tela) em grid no desktop e card no mobile. */
export function QualityRow({
  gridClass,
  selected,
  fresh,
  label,
  onClick,
  children,
}: {
  gridClass: string;
  selected: boolean;
  fresh: boolean;
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <li
      className={`border-t border-[var(--factory-border)] first:border-t-0 ${
        fresh ? "quality-fresh" : ""
      }`}
    >
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
        aria-current={selected ? "true" : undefined}
        className={`pcp-row block w-full px-4 py-3.5 text-left focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--factory-brand)] sm:px-5 xl:grid xl:items-center xl:gap-4 ${gridClass} ${
          selected
            ? "bg-[color-mix(in_srgb,var(--factory-brand-surface)_55%,var(--factory-surface))]"
            : ""
        }`}
      >
        {children}
        <ChevronRight
          className="hidden size-4 text-[var(--factory-text-muted)] xl:block"
          strokeWidth={2}
          aria-hidden
        />
      </button>
    </li>
  );
}

/** Agrupa metadados: grid 2 colunas no card; `contents` no desktop (colunas do grid). */
export function MetaGroup({ children }: { children: ReactNode }) {
  return (
    <span className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-2 xl:contents">
      {children}
    </span>
  );
}

export function Cell({
  label,
  className = "",
  children,
}: {
  /** Rótulo visível apenas no layout de card (<xl). */
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span className={`block min-w-0 ${className}`}>
      <span className="block text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--factory-text-muted)] xl:hidden">
        {label}
      </span>
      {children}
    </span>
  );
}

export function ProductCell({
  imageUrl,
  name,
  lotCode,
}: {
  imageUrl?: string;
  name: string;
  lotCode: string;
}) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      {imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl}
          alt=""
          loading="lazy"
          className="size-11 shrink-0 rounded-[10px] border border-[var(--factory-border)] object-cover"
        />
      ) : (
        <span
          className="flex size-11 shrink-0 items-center justify-center rounded-[10px] border border-[var(--factory-border)] bg-[var(--factory-neutral-bg)] text-[var(--factory-text-muted)]"
          aria-hidden
        >
          <Package className="size-5" strokeWidth={1.5} />
        </span>
      )}
      <span className="min-w-0">
        <span className="block text-[14px] font-semibold leading-snug text-[var(--factory-text-primary)]">
          {name}
        </span>
        <span className="block font-mono text-[12px] tabular-nums text-[var(--factory-text-secondary)]">
          Lote: {lotCode}
        </span>
      </span>
    </span>
  );
}

/** Estação de origem — ícone da etapa quando há correspondência confiável. */
export function StationChip({
  stationId,
  stepType,
}: {
  stationId?: string;
  stepType?: string;
}) {
  const station = stationId ? getStation(stationId) : undefined;
  const type = (station?.stepType ?? stepType) as StepType | undefined;
  const Icon = type ? STEP_ICON[type] : undefined;
  const text = station?.label ?? (type ? stepTypeLabel(type) : stationId ?? "—");

  return (
    <span className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-[var(--factory-neutral-bg)] px-2.5 py-1 text-[12px] font-semibold text-[var(--factory-text-primary)]">
      {Icon ? (
        <Icon
          className="size-3.5 shrink-0 text-[var(--factory-brand-dark)]"
          strokeWidth={1.75}
          aria-hidden
        />
      ) : null}
      <span className="truncate">{text}</span>
    </span>
  );
}

export function PendingDot() {
  return (
    <span
      className="inline-flex size-2 shrink-0 rounded-full bg-[var(--factory-warning)]"
      aria-hidden
    />
  );
}
