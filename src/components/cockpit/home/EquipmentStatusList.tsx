"use client";

import Link from "next/link";
import { AlertTriangle, Cog } from "lucide-react";
import { EquipmentTypeIcon } from "@/components/factory/EquipmentTypeIcon";
import { FactorySectionHeader } from "@/components/factory/FactorySectionHeader";
import { FactoryStatusBadge } from "@/components/factory/FactoryStatusBadge";
import type {
  DashboardEquipmentRow,
  DashboardEquipmentStatus,
} from "@/domain/cockpit/dashboard-types";
import { equipmentStatusLabel } from "@/lib/labels/equipment";

function isProblem(status: DashboardEquipmentStatus): boolean {
  return (
    status === "STOPPED" ||
    status === "MAINTENANCE" ||
    status === "UNAVAILABLE"
  );
}

function statusTone(
  status: DashboardEquipmentStatus,
): "success" | "warning" | "danger" | "info" | "neutral" {
  if (status === "AVAILABLE") return "success";
  if (status === "OPERATING") return "info";
  if (status === "WAITING" || status === "MAINTENANCE") return "warning";
  if (status === "STOPPED") return "danger";
  return "neutral";
}

function statusDotClass(status: DashboardEquipmentStatus): string {
  if (status === "AVAILABLE") return "bg-[var(--factory-success)]";
  if (status === "OPERATING") return "bg-[var(--factory-info)]";
  if (status === "WAITING" || status === "MAINTENANCE") {
    return "bg-[var(--factory-warning)]";
  }
  if (status === "STOPPED") return "bg-[var(--factory-danger)]";
  return "bg-[var(--factory-neutral)]";
}

function shortStatus(status: DashboardEquipmentStatus): string {
  if (status === "AVAILABLE") return "Disponível";
  if (status === "OPERATING") return "Operando";
  if (status === "WAITING") return "Aguardando";
  if (status === "STOPPED") return "Parado";
  if (status === "MAINTENANCE") return "Manutenção";
  return "Indisponível";
}

function EquipmentCard({ row }: { row: DashboardEquipmentRow }) {
  const problem = isProblem(row.status);
  const detail =
    row.status === "OPERATING" && row.lotCode
      ? row.lotCode
      : row.stoppedLabel && problem
        ? row.stoppedLabel
        : row.remainingLabel && row.status === "OPERATING"
          ? row.remainingLabel
          : null;

  return (
    <Link
      href={row.href}
      className="group relative flex min-h-[118px] flex-col rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-4 py-3.5 transition-[border-color,background-color] duration-150 hover:border-[var(--factory-brand-light)] hover:bg-[var(--factory-header)]"
      title={`${row.name} · ${equipmentStatusLabel(row.status)}`}
    >
      <span
        className={`absolute right-3 top-3 size-2 rounded-full ${statusDotClass(row.status)}`}
        aria-hidden
      />

      <div className="flex items-start gap-3">
        <span className="text-[var(--factory-text-secondary)] transition-colors group-hover:text-[var(--factory-brand-dark)]">
          <EquipmentTypeIcon type={row.type} className="size-8" />
        </span>
        <div className="min-w-0 flex-1 pr-3">
          <p className="font-mono text-[12px] font-semibold tabular-nums tracking-tight text-[var(--factory-text-primary)]">
            {row.code}
          </p>
          <p className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-[var(--factory-text-secondary)]">
            {row.name}
          </p>
        </div>
      </div>

      <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-3">
        <FactoryStatusBadge
          label={shortStatus(row.status)}
          tone={statusTone(row.status)}
        />
        {problem || row.timing === "LATE" ? (
          <AlertTriangle
            className="dc-alert-blink size-3.5 text-[var(--factory-danger)]"
            strokeWidth={2}
            aria-label="Problema"
          />
        ) : null}
      </div>

      {detail ? (
        <p className="mt-1.5 font-mono text-[11px] tabular-nums text-[var(--factory-text-secondary)]">
          {detail}
        </p>
      ) : null}
    </Link>
  );
}

export function EquipmentStatusList({
  items,
  operating,
  available,
  stopped,
}: {
  items: DashboardEquipmentRow[];
  operating: number;
  available: number;
  stopped: number;
}) {
  const description = `${operating} operando · ${available} disponíveis${
    stopped > 0 ? ` · ${stopped} parados` : ""
  }`;

  return (
    <section
      id="status-equipamentos"
      className="factory-fade-in scroll-mt-28"
      aria-label="Status dos equipamentos"
    >
      <FactorySectionHeader
        title="Status dos equipamentos"
        description={description}
        icon={Cog}
        live
        actions={
          <Link href="/app/equipment" className="dc-link text-xs font-semibold">
            Ver equipamentos →
          </Link>
        }
      />

      {items.length === 0 ? (
        <div className="rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-4 py-5 text-sm text-[var(--factory-text-secondary)]">
          Nenhum equipamento ativo cadastrado.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-7">
          {items.map((row) => (
            <EquipmentCard key={row.id} row={row} />
          ))}
        </div>
      )}
    </section>
  );
}
