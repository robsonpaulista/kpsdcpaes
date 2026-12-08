"use client";

import {
  AlertTriangle,
  CalendarDays,
  ClipboardList,
  Wrench,
} from "lucide-react";
import { formatDateBr } from "@/lib/format/date";
import {
  isMaintenanceOverdue,
  localDayKey,
  maintenanceTypeLabel,
} from "@/lib/labels/maintenance";
import type { EquipmentMaintenance } from "@/types/equipment";

type AttentionSections = {
  overdue: EquipmentMaintenance[];
  inProgress: EquipmentMaintenance[];
  upcoming: EquipmentMaintenance[];
};

export function buildAttentionSections(
  maintenance: EquipmentMaintenance[],
): AttentionSections {
  const today = localDayKey();
  const week = new Date();
  week.setDate(week.getDate() + 7);
  const weekKey = localDayKey(week);

  return {
    overdue: maintenance
      .filter((m) => isMaintenanceOverdue(m, today))
      .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate)),
    inProgress: maintenance.filter((m) => m.status === "IN_PROGRESS"),
    upcoming: maintenance
      .filter(
        (m) =>
          m.status === "SCHEDULED" &&
          m.scheduledDate >= today &&
          m.scheduledDate <= weekKey,
      )
      .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate)),
  };
}

/**
 * Painel lateral de pendências — independente do mês do calendário.
 */
export function MaintenanceAttentionPanel({
  sections,
  selectedId,
  equipmentNames,
  onSelect,
}: {
  sections: AttentionSections;
  selectedId: string | null;
  equipmentNames?: Map<string, string>;
  onSelect: (maintenance: EquipmentMaintenance) => void;
}) {
  return (
    <aside className="flex min-w-0 flex-col gap-3">
      <AttentionSection
        title="Requer atenção"
        icon={AlertTriangle}
        tone="danger"
        empty="Nenhuma manutenção atrasada"
        items={sections.overdue}
        selectedId={selectedId}
        equipmentNames={equipmentNames}
        onSelect={onSelect}
        badge={(m) => `${maintenanceTypeLabel(m.type)} atrasada`}
      />
      <AttentionSection
        title="Em execução"
        icon={Wrench}
        tone="brand"
        empty="Nenhuma manutenção em andamento"
        items={sections.inProgress}
        selectedId={selectedId}
        equipmentNames={equipmentNames}
        onSelect={onSelect}
      />
      <AttentionSection
        title="Próximos 7 dias"
        icon={CalendarDays}
        tone="neutral"
        empty="Nenhuma manutenção programada"
        items={sections.upcoming}
        selectedId={selectedId}
        equipmentNames={equipmentNames}
        onSelect={onSelect}
      />
    </aside>
  );
}

function AttentionSection({
  title,
  icon: Icon,
  tone,
  empty,
  items,
  selectedId,
  equipmentNames,
  onSelect,
  badge,
}: {
  title: string;
  icon: typeof AlertTriangle;
  tone: "danger" | "brand" | "neutral";
  empty: string;
  items: EquipmentMaintenance[];
  selectedId: string | null;
  equipmentNames?: Map<string, string>;
  onSelect: (maintenance: EquipmentMaintenance) => void;
  badge?: (m: EquipmentMaintenance) => string;
}) {
  const headerClass =
    tone === "danger"
      ? "border-[color-mix(in_srgb,var(--factory-danger)_22%,var(--factory-border))] bg-[color-mix(in_srgb,var(--factory-danger)_8%,white)] text-[var(--factory-danger)]"
      : tone === "brand"
        ? "border-[var(--factory-border)] bg-[var(--factory-brand-surface)] text-[var(--factory-brand-dark)]"
        : "border-[var(--factory-border)] bg-[var(--factory-neutral-bg)] text-[var(--factory-text-secondary)]";

  return (
    <section className="overflow-hidden rounded-[14px] border border-[var(--factory-border)] bg-[var(--factory-surface)]">
      <header
        className={`flex items-center gap-2 border-b px-3.5 py-2.5 text-[13px] font-semibold ${headerClass}`}
      >
        <Icon className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden />
        {title}
        {items.length > 0 ? (
          <span className="ml-auto font-mono text-xs tabular-nums">
            {items.length}
          </span>
        ) : null}
      </header>

      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
          <ClipboardList
            className="size-8 text-[var(--factory-text-muted)] opacity-40"
            strokeWidth={1.5}
            aria-hidden
          />
          <p className="text-[13px] text-[var(--factory-text-muted)]">{empty}</p>
        </div>
      ) : (
        <ul className="divide-y divide-[var(--factory-border)]">
          {items.slice(0, 6).map((m) => {
            const active = selectedId === m.id;
            return (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => onSelect(m)}
                  className={`w-full px-3.5 py-3 text-left transition-colors duration-150 ${
                    active
                      ? "bg-[var(--factory-brand-surface)]"
                      : "hover:bg-[var(--factory-header)]"
                  }`}
                >
                  {badge ? (
                    <span className="mb-1.5 inline-flex rounded-[6px] bg-[color-mix(in_srgb,var(--factory-danger)_12%,white)] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--factory-danger)]">
                      {badge(m)}
                    </span>
                  ) : null}
                  <p className="truncate text-sm font-semibold text-[var(--factory-text-primary)]">
                    {equipmentNames?.get(m.equipmentId) ?? m.equipmentCode}
                  </p>
                  <p className="mt-0.5 truncate text-[12px] text-[var(--factory-text-secondary)]">
                    <span className="font-mono">{m.equipmentCode}</span>
                    {" · "}
                    {m.title}
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--factory-text-muted)]">
                    Prevista: {formatDateBr(m.scheduledDate)}
                    {m.scheduledTime ? ` · ${m.scheduledTime}` : ""}
                  </p>
                  <span className="mt-2 inline-flex text-[12px] font-semibold text-[var(--factory-brand-dark)]">
                    Consultar manutenção →
                  </span>
                </button>
              </li>
            );
          })}
          {items.length > 6 ? (
            <li className="px-3.5 py-2 text-[12px] text-[var(--factory-text-muted)]">
              +{items.length - 6} adicional(is)
            </li>
          ) : null}
        </ul>
      )}
    </section>
  );
}
