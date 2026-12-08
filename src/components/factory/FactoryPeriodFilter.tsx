"use client";

import { CalendarDays } from "lucide-react";

export type FactoryPeriodPreset = "1" | "7" | "30" | "custom";

type FactoryPeriodFilterProps = {
  dateFrom: string;
  dateTo: string;
  appliedLabel?: string;
  activePreset: FactoryPeriodPreset;
  loading?: boolean;
  onPreset: (preset: Exclude<FactoryPeriodPreset, "custom">) => void;
  onChangeFrom: (value: string) => void;
  onChangeTo: (value: string) => void;
  onApply: () => void;
};

const PRESETS: Array<{ id: Exclude<FactoryPeriodPreset, "custom">; label: string }> = [
  { id: "1", label: "Hoje" },
  { id: "7", label: "7 dias" },
  { id: "30", label: "30 dias" },
];

/**
 * Barra compacta de período de análise.
 */
export function FactoryPeriodFilter({
  dateFrom,
  dateTo,
  appliedLabel,
  activePreset,
  loading,
  onPreset,
  onChangeFrom,
  onChangeTo,
  onApply,
}: FactoryPeriodFilterProps) {
  return (
    <section
      className="rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-4 py-3.5 sm:px-5"
      aria-label="Período de análise"
    >
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--factory-text-primary)]">
            <CalendarDays
              className="size-4 text-[var(--factory-brand)]"
              strokeWidth={1.75}
              aria-hidden
            />
            Período de análise
          </span>
          {appliedLabel ? (
            <span className="text-xs text-[var(--factory-text-muted)]">
              Analisando {appliedLabel}
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((preset) => {
            const active = activePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onPreset(preset.id)}
                className={`h-9 rounded-[8px] px-3 text-[13px] font-semibold transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)] ${
                  active
                    ? "bg-[var(--factory-brand-surface)] text-[var(--factory-brand-dark)]"
                    : "border border-[var(--factory-border)] bg-[var(--factory-surface)] text-[var(--factory-text-secondary)] hover:bg-[var(--factory-neutral-bg)]"
                }`}
              >
                {preset.label}
              </button>
            );
          })}

          <span
            className={`inline-flex h-9 items-center rounded-[8px] px-3 text-[13px] font-semibold ${
              activePreset === "custom"
                ? "bg-[var(--factory-brand-surface)] text-[var(--factory-brand-dark)]"
                : "border border-[var(--factory-border)] bg-[var(--factory-surface)] text-[var(--factory-text-muted)]"
            }`}
            aria-current={activePreset === "custom" ? "true" : undefined}
          >
            Personalizado
          </span>

          <label className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-2.5 text-[12px] text-[var(--factory-text-secondary)]">
            <span className="font-medium">De</span>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => onChangeFrom(e.target.value)}
              className="h-full border-0 bg-transparent text-[13px] font-medium text-[var(--factory-text-primary)] outline-none"
            />
          </label>

          <label className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-2.5 text-[12px] text-[var(--factory-text-secondary)]">
            <span className="font-medium">Até</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => onChangeTo(e.target.value)}
              className="h-full border-0 bg-transparent text-[13px] font-medium text-[var(--factory-text-primary)] outline-none"
            />
          </label>

          <button
            type="button"
            onClick={onApply}
            disabled={loading}
            className="h-9 rounded-[8px] bg-[var(--factory-text-primary)] px-4 text-[13px] font-semibold text-white transition-opacity duration-150 hover:opacity-90 disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)]"
          >
            {loading ? "Aplicando…" : "Aplicar"}
          </button>
        </div>
      </div>
    </section>
  );
}
