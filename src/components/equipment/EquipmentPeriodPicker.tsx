"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarDays } from "lucide-react";
import { formatDateBr } from "@/lib/format/date";
import {
  equipmentPeriodPreset,
  type EquipmentPeriod,
} from "@/services/equipment-management.service";

type PresetId = "1" | "7" | "30" | "90" | "custom";

const PRESETS: Array<{ id: Exclude<PresetId, "custom">; label: string; days: number }> = [
  { id: "1", label: "Hoje", days: 1 },
  { id: "7", label: "7 dias", days: 7 },
  { id: "30", label: "30 dias", days: 30 },
  { id: "90", label: "90 dias", days: 90 },
];

function resolvePreset(period: EquipmentPeriod): PresetId {
  for (const preset of PRESETS) {
    const p = equipmentPeriodPreset(preset.days);
    if (p.dateFrom === period.dateFrom && p.dateTo === period.dateTo) {
      return preset.id;
    }
  }
  return "custom";
}

/**
 * Barra compacta de período para Equipamentos (inclui atalho 90 dias).
 */
export function EquipmentPeriodPicker({
  period,
  onChange,
  onInvalid,
  loading,
  label = "Período de análise",
}: {
  period: EquipmentPeriod;
  onChange: (next: EquipmentPeriod) => void;
  onInvalid: (message: string) => void;
  loading?: boolean;
  label?: string;
}) {
  const [draft, setDraft] = useState<EquipmentPeriod>(period);

  useEffect(() => {
    setDraft(period);
  }, [period]);

  const activePreset = useMemo(() => resolvePreset(draft), [draft]);
  const appliedLabel =
    period.dateFrom === period.dateTo
      ? formatDateBr(period.dateFrom)
      : `${formatDateBr(period.dateFrom)} – ${formatDateBr(period.dateTo)}`;

  function applyPreset(days: number) {
    const next = equipmentPeriodPreset(days);
    setDraft(next);
    onChange(next);
  }

  function applyDraft() {
    const next = {
      dateFrom: draft.dateFrom || period.dateFrom,
      dateTo: draft.dateTo || draft.dateFrom || period.dateTo,
    };
    if (next.dateFrom > next.dateTo) {
      onInvalid("A data inicial não pode ser depois da final.");
      return;
    }
    onChange(next);
  }

  return (
    <section
      className="rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-4 py-3.5 sm:px-5"
      aria-label={label}
    >
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--factory-text-primary)]">
            <CalendarDays
              className="size-4 text-[var(--factory-brand)]"
              strokeWidth={1.75}
              aria-hidden
            />
            {label}
          </span>
          <span className="text-xs text-[var(--factory-text-muted)]">
            {appliedLabel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((preset) => {
            const active = activePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.days)}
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

          <label className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-2.5 text-[12px] text-[var(--factory-text-secondary)]">
            <span className="font-medium">De</span>
            <input
              type="date"
              value={draft.dateFrom}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, dateFrom: e.target.value }))
              }
              className="h-full border-0 bg-transparent text-[13px] font-medium text-[var(--factory-text-primary)] outline-none"
            />
          </label>

          <label className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-2.5 text-[12px] text-[var(--factory-text-secondary)]">
            <span className="font-medium">Até</span>
            <input
              type="date"
              value={draft.dateTo}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, dateTo: e.target.value }))
              }
              className="h-full border-0 bg-transparent text-[13px] font-medium text-[var(--factory-text-primary)] outline-none"
            />
          </label>

          <button
            type="button"
            onClick={applyDraft}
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
