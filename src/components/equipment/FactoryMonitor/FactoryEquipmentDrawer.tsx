"use client";

import { useEffect } from "react";
import Link from "next/link";
import { X, Wrench } from "lucide-react";
import { EquipmentStatusPill } from "@/components/equipment/EquipmentStatusPill";
import { ProductThumbnail } from "@/components/shared/ProductThumbnail";
import { Button } from "@/components/ui";
import {
  downtimeCategoryLabel,
  isMaintenanceOverdue,
} from "@/lib/labels/maintenance";
import type { FactoryMonitorEquipment } from "./factory.types";
import { FactoryRunTimingBlock } from "./FactoryRunTiming";

function formatUnits(value: number | null | undefined): string {
  if (value == null) return "—";
  return `${value.toLocaleString("pt-BR")} un.`;
}

export function FactoryEquipmentDrawer({
  data,
  canManage,
  busy,
  onClose,
  onStop,
  onRelease,
}: {
  data: FactoryMonitorEquipment | null;
  canManage: boolean;
  busy: boolean;
  onClose: () => void;
  onStop: () => void;
  onRelease: () => void;
}) {
  useEffect(() => {
    if (!data) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [data, onClose]);

  if (!data) return null;

  const { equipment: eq, run, nextMaintenance, operating, stoppedMinutes } =
    data;
  const inMaintenance = Boolean(eq.currentMaintenanceId);
  const canStop =
    canManage &&
    eq.status !== "STOPPED" &&
    !operating &&
    eq.status !== "MAINTENANCE" &&
    eq.status !== "UNAVAILABLE";
  const canRelease =
    canManage &&
    !inMaintenance &&
    (eq.status === "STOPPED" ||
      eq.status === "MAINTENANCE" ||
      eq.status === "UNAVAILABLE");

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end p-3 sm:p-5"
      role="dialog"
      aria-modal
    >
      <button
        type="button"
        className="absolute inset-0 bg-[var(--factory-text-primary)]/20"
        aria-label="Fechar"
        onClick={onClose}
      />
      <aside className="relative flex max-h-[min(82dvh,560px)] w-full max-w-[360px] flex-col overflow-hidden rounded-[16px] border border-[var(--factory-border)] bg-[var(--factory-surface)] shadow-[-8px_0_32px_rgba(41,37,31,0.14)]">
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-[var(--factory-border)] px-4 py-3">
          <div className="min-w-0">
            <p className="font-mono text-[11px] font-semibold tabular-nums text-[var(--factory-text-secondary)]">
              {eq.code}
            </p>
            <h2 className="mt-0.5 truncate font-display text-lg font-bold text-[var(--factory-text-primary)]">
              {eq.name}
            </h2>
            <div className="mt-1.5">
              <EquipmentStatusPill status={eq.status} operating={operating} />
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-[10px] text-[var(--factory-text-secondary)] hover:bg-[var(--factory-neutral-bg)]"
            aria-label="Fechar painel"
          >
            <X className="size-4" strokeWidth={1.75} />
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3">
          {run ? (
            <section className="rounded-[12px] border border-[var(--factory-border)] p-3">
              <div className="flex items-center gap-2.5">
                <ProductThumbnail
                  imageUrl={run.imageUrl}
                  alt={run.productName}
                  size="sm"
                />
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-[var(--factory-text-primary)]">
                    {run.productName}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-[var(--factory-text-secondary)]">
                    {run.lotCode}
                    {run.orderNumber ? ` · OP ${run.orderNumber}` : ""}
                  </p>
                </div>
              </div>
              <dl className="mt-2.5 grid grid-cols-2 gap-2 text-[12px]">
                <div>
                  <dt className="text-[var(--factory-text-muted)]">Etapa</dt>
                  <dd className="font-semibold text-[var(--factory-text-primary)]">
                    {run.stepLabel}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--factory-text-muted)]">Quantidade</dt>
                  <dd className="font-semibold tabular-nums text-[var(--factory-text-primary)]">
                    {formatUnits(run.plannedQuantity)}
                  </dd>
                </div>
              </dl>
              <div className="mt-3">
                <FactoryRunTimingBlock run={run} />
              </div>
            </section>
          ) : eq.status === "AVAILABLE" ? (
            <p className="rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-success-bg)] px-3 py-2.5 text-[13px] font-medium text-[var(--factory-success)]">
              Pronto para produção · sem lote em execução
            </p>
          ) : (
            <section className="rounded-[12px] border border-[var(--factory-border)] p-3">
              <p className="text-[13px] font-semibold text-[var(--factory-danger)]">
                Equipamento parado
              </p>
              {eq.stopCategory || eq.stopReason ? (
                <p className="mt-1 text-[12px] text-[var(--factory-text-secondary)]">
                  {eq.stopCategory
                    ? downtimeCategoryLabel(eq.stopCategory)
                    : "Motivo"}
                  {eq.stopReason ? `: ${eq.stopReason}` : ""}
                </p>
              ) : null}
              {stoppedMinutes != null && eq.status === "STOPPED" ? (
                <p className="mt-1 font-mono text-[12px] tabular-nums text-[var(--factory-text-muted)]">
                  {stoppedMinutes} min parado
                </p>
              ) : null}
            </section>
          )}

          {nextMaintenance ? (
            <section className="rounded-[12px] border border-[var(--factory-border)] p-3">
              <p className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--factory-text-primary)]">
                <Wrench className="size-3.5" strokeWidth={1.75} />
                Manutenção
              </p>
              <p className="mt-1 text-[13px] text-[var(--factory-text-secondary)]">
                {nextMaintenance.title}
              </p>
              {isMaintenanceOverdue(nextMaintenance) ? (
                <p className="mt-1.5 text-[12px] font-semibold text-[var(--factory-danger)]">
                  Preventiva atrasada
                </p>
              ) : null}
            </section>
          ) : null}

          {operating ? (
            <p className="text-[12px] text-[var(--factory-text-muted)]">
              Em uso no chão de fábrica — finalize a etapa no Floor para liberar.
            </p>
          ) : null}
        </div>

        <footer className="flex shrink-0 flex-col gap-2 border-t border-[var(--factory-border)] px-4 py-3">
          <div className="flex flex-wrap gap-2">
            <Button
              href={`/app/equipment/${encodeURIComponent(eq.id)}`}
              variant="secondary"
              size="sm"
              className="flex-1"
            >
              Ver detalhes
            </Button>
            {canStop ? (
              <Button
                size="sm"
                variant="secondary"
                onClick={onStop}
                disabled={busy}
              >
                Registrar parada
              </Button>
            ) : null}
            {inMaintenance ? (
              <Button
                href="/app/equipment/maintenance"
                size="sm"
                variant="secondary"
              >
                Consultar manutenção
              </Button>
            ) : null}
            {canRelease ? (
              <Button size="sm" onClick={onRelease} disabled={busy}>
                Encerrar parada
              </Button>
            ) : null}
          </div>
          <Link
            href={`/app/equipment/${encodeURIComponent(eq.id)}`}
            className="text-center text-[12px] font-medium text-[var(--factory-brand-dark)] hover:underline"
          >
            Abrir ficha completa →
          </Link>
        </footer>
      </aside>
    </div>
  );
}
