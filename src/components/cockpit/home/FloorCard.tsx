"use client";

import Link from "next/link";
import { AlertTriangle, Layers } from "lucide-react";
import { FactorySectionHeader } from "@/components/factory/FactorySectionHeader";
import { FactoryStatusBadge } from "@/components/factory/FactoryStatusBadge";
import { LotProcessProgress } from "@/components/factory/LotProcessProgress";
import { LiveTimer } from "@/components/cockpit/home/LiveTimer";
import { ProductThumbnail } from "@/components/shared/ProductThumbnail";
import type { DashboardFloorRow } from "@/domain/cockpit/dashboard-types";

function statusLabel(row: DashboardFloorRow): string {
  if (row.status === "stopped") return "Parado";
  if (row.status === "running") return "Em andamento";
  return "Aguardando";
}

function isProblem(row: DashboardFloorRow): boolean {
  if (row.isBottleneck) return true;
  if (row.timing === "LATE" || row.timing === "ATTENTION") return true;
  if (
    row.status === "stopped" &&
    row.waitingMinutes != null &&
    row.waitingMinutes >= 3
  ) {
    return true;
  }
  return false;
}

function issueLabel(row: DashboardFloorRow): string | null {
  if (row.isBottleneck) return "Gargalo";
  if (row.timing === "LATE") return "Atraso";
  if (row.timing === "ATTENTION") return "Atenção";
  if (
    row.status === "stopped" &&
    row.waitingMinutes != null &&
    row.waitingMinutes >= 3
  ) {
    return "Fila parada";
  }
  return null;
}

function issueTone(
  row: DashboardFloorRow,
): "danger" | "warning" | "success" | "neutral" {
  if (row.isBottleneck || row.timing === "LATE") return "danger";
  if (
    row.timing === "ATTENTION" ||
    (row.status === "stopped" && (row.waitingMinutes ?? 0) >= 3)
  ) {
    return "warning";
  }
  return "neutral";
}

function LotCard({ row }: { row: DashboardFloorRow }) {
  const current = row.routeSteps.find((s) => s.state === "current");
  const stepLabel = current?.stepLabel ?? row.stepLabel;
  const issue = issueLabel(row);
  const problem = isProblem(row);
  const showWaitTimer =
    row.waitingMinutes != null && row.status !== "running";

  return (
    <Link
      href={row.href}
      className="group flex gap-3.5 rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-3.5 py-3.5 transition-[border-color,background-color] duration-150 hover:border-[var(--factory-brand-light)] hover:bg-[var(--factory-header)]"
    >
      <ProductThumbnail
        imageUrl={row.imageUrl}
        alt={row.productName}
        size="md"
        className="!size-[68px] rounded-[8px]"
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-display text-[14px] font-bold tracking-tight text-[var(--factory-text-primary)]">
              {row.productName}
            </p>
            <p className="mt-0.5 font-mono text-[11px] tabular-nums text-[var(--factory-text-secondary)]">
              {row.lotCode}
              {row.plannedQuantity != null
                ? ` · ${row.plannedQuantity.toLocaleString("pt-BR")} un.`
                : null}
            </p>
          </div>
          {issue ? (
            <FactoryStatusBadge
              label={issue}
              tone={issueTone(row)}
              icon={
                problem ? (
                  <AlertTriangle className="size-3" strokeWidth={2} aria-hidden />
                ) : undefined
              }
            />
          ) : null}
        </div>

        <p className="mt-2 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] leading-snug text-[var(--factory-text-secondary)]">
          <span className="font-medium text-[var(--factory-text-primary)]">
            {statusLabel(row)}
          </span>
          <span aria-hidden>·</span>
          <span className="uppercase tracking-[0.06em]">{stepLabel}</span>
          {showWaitTimer ? (
            <>
              <span aria-hidden>·</span>
              <LiveTimer
                baseMinutes={row.waitingMinutes}
                className="font-mono text-[12px] tabular-nums text-[var(--factory-text-primary)]"
              />
            </>
          ) : row.status === "running" ? (
            <>
              <span aria-hidden>·</span>
              <span>{row.statusLabel}</span>
            </>
          ) : null}
        </p>

        <div className="mt-2.5">
          <LotProcessProgress steps={row.routeSteps} status={row.status} />
        </div>
      </div>
    </Link>
  );
}

export function FloorCard({
  items,
  activeLots,
  equipmentAvailable,
}: {
  items: DashboardFloorRow[];
  activeLots: number;
  equipmentAvailable: number;
}) {
  const description = `${activeLots} ${activeLots === 1 ? "lote" : "lotes"} em andamento${
    equipmentAvailable > 0
      ? ` · ${equipmentAvailable} equipamentos disponíveis`
      : ""
  }`;

  return (
    <section aria-label="Produção agora" className="factory-fade-in">
      <FactorySectionHeader
        title="Produção agora"
        description={description}
        icon={Layers}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/app/floor" className="dc-link text-xs font-semibold">
              Ver chão completo →
            </Link>
            {activeLots > items.length ? (
              <Link
                href="/app/cockpit/production"
                className="dc-link text-xs font-semibold"
              >
                Ver todos os lotes →
              </Link>
            ) : null}
          </div>
        }
      />

      {items.length === 0 ? (
        <div className="rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-4 py-5 text-sm text-[var(--factory-text-secondary)]">
          Nenhum lote ativo no momento.
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
          {items.map((row) => (
            <li key={row.id}>
              <LotCard row={row} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
