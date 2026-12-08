"use client";

import { CheckCircle2, CircleStop } from "lucide-react";
import { EquipmentStatusPill } from "@/components/equipment/EquipmentStatusPill";
import { EquipmentVisual } from "@/components/equipment/EquipmentVisual";
import { ProductThumbnail } from "@/components/shared/ProductThumbnail";
import { Button, EmptyState } from "@/components/ui";
import { downtimeCategoryLabel, isMaintenanceOverdue } from "@/lib/labels/maintenance";
import type { FactoryMonitorEquipment } from "./factory.types";
import { FactoryRunTimingBlock } from "./FactoryRunTiming";

function formatUnits(value: number | null | undefined): string {
  if (value == null) return "—";
  return `${value.toLocaleString("pt-BR")} un.`;
}

export function FactoryListView({
  rows,
  canManage,
  busyId,
  onOpen,
  onStop,
  onRelease,
}: {
  rows: FactoryMonitorEquipment[];
  canManage: boolean;
  busyId: string | null;
  onOpen: (code: string) => void;
  onStop: (id: string) => void;
  onRelease: (id: string) => void;
}) {
  if (rows.length === 0) {
    return (
      <EmptyState
        title="Nenhum equipamento neste filtro"
        detail="Cadastre equipamentos ou mude o filtro."
        action={
          <Button href="/app/settings/equipment">Semear catálogo →</Button>
        }
      />
    );
  }

  return (
    <ul className="factory-equipment-grid">
      {rows.map((row) => {
        const eq = row.equipment;
        const run = row.run;
        const upcoming = row.nextMaintenance;
        const operating = row.operating;
        const canStop =
          canManage &&
          eq.status !== "STOPPED" &&
          !operating &&
          eq.status !== "MAINTENANCE" &&
          eq.status !== "UNAVAILABLE";
        const inMaintenance = Boolean(eq.currentMaintenanceId);
        const canRelease =
          canManage &&
          !inMaintenance &&
          (eq.status === "STOPPED" ||
            eq.status === "MAINTENANCE" ||
            eq.status === "UNAVAILABLE");

        return (
          <li key={eq.id}>
            <article className="flex h-full min-w-0 flex-col rounded-[14px] border border-[var(--factory-border)] bg-[var(--factory-surface)] p-3.5">
              <div className="flex gap-3">
                <EquipmentVisual type={eq.type} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-[12px] font-semibold tabular-nums text-[var(--factory-text-primary)]">
                        {eq.code}
                      </p>
                      <p className="mt-0.5 truncate text-[13px] font-semibold text-[var(--factory-text-primary)]">
                        {eq.name}
                      </p>
                    </div>
                    <EquipmentStatusPill status={eq.status} operating={operating} />
                  </div>

                  {run ? (
                    <div className="mt-2.5 space-y-1.5">
                      <div className="flex items-center gap-2">
                        <ProductThumbnail
                          imageUrl={run.imageUrl}
                          alt={run.productName}
                          size="sm"
                          className="!size-8 rounded-[6px]"
                        />
                        <p className="min-w-0 truncate text-[12px] font-medium text-[var(--factory-text-primary)]">
                          {run.productName}
                        </p>
                      </div>
                      <p className="font-mono text-[11px] tabular-nums text-[var(--factory-text-secondary)]">
                        {run.lotCode}
                        {run.orderNumber ? ` · OP ${run.orderNumber}` : ""}
                        {` · ${run.stepLabel}`}
                        {run.plannedQuantity != null
                          ? ` · ${formatUnits(run.plannedQuantity)}`
                          : ""}
                      </p>
                      <div className="pt-0.5">
                        <FactoryRunTimingBlock run={run} compact />
                      </div>
                    </div>
                  ) : eq.status === "AVAILABLE" ? (
                    <p className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--factory-success)]">
                      <CheckCircle2 className="size-3.5" strokeWidth={1.75} />
                      Pronto para produção
                    </p>
                  ) : eq.status === "STOPPED" ||
                    eq.status === "MAINTENANCE" ||
                    eq.status === "UNAVAILABLE" ? (
                    <div className="mt-3 space-y-1">
                      <p className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--factory-danger)]">
                        <CircleStop className="size-3.5" strokeWidth={1.75} />
                        Equipamento parado
                      </p>
                      {eq.stopCategory || eq.stopReason ? (
                        <p className="text-[11px] text-[var(--factory-text-secondary)]">
                          {eq.stopCategory
                            ? downtimeCategoryLabel(eq.stopCategory)
                            : "Motivo"}
                          {eq.stopReason ? `: ${eq.stopReason}` : ""}
                        </p>
                      ) : null}
                      {row.stoppedMinutes != null && eq.status === "STOPPED" ? (
                        <p className="font-mono text-[11px] tabular-nums text-[var(--factory-text-muted)]">
                          {row.stoppedMinutes} min parado
                        </p>
                      ) : null}
                    </div>
                  ) : null}

                  {upcoming && isMaintenanceOverdue(upcoming) ? (
                    <p className="mt-2 rounded-[8px] bg-[var(--factory-danger-bg)] px-2 py-1 text-[11px] font-semibold text-[var(--factory-danger)]">
                      Manutenção atrasada · {upcoming.title}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="mt-auto flex flex-wrap gap-2 border-t border-[var(--factory-border)] pt-3">
                <Button
                  variant="secondary"
                  size="sm"
                  className="flex-1"
                  onClick={() => onOpen(eq.code)}
                >
                  Ver detalhes
                </Button>
                {canStop ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onStop(eq.id)}
                  >
                    Registrar parada
                  </Button>
                ) : null}
                {inMaintenance ? (
                  <Button
                    href="/app/equipment/maintenance"
                    variant="secondary"
                    size="sm"
                  >
                    Consultar manutenção
                  </Button>
                ) : null}
                {canRelease ? (
                  <Button
                    size="sm"
                    disabled={busyId === eq.id}
                    onClick={() => onRelease(eq.id)}
                  >
                    Encerrar parada
                  </Button>
                ) : null}
              </div>
            </article>
          </li>
        );
      })}
    </ul>
  );
}
