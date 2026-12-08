"use client";

import Link from "next/link";
import { ChevronRight, Package } from "lucide-react";
import { stepTypeLabel } from "@/domain/production/process-route";
import { stepStatusLabel } from "@/lib/labels/production-status";
import type { ProductionLot } from "@/types/production";
import { LotStatusBadge, sentenceCase } from "./ProductionOrderStatus";
import "./pcp.css";

function currentStepText(lot: ProductionLot): string {
  if (lot.status === "COMPLETED") return "Fluxo concluído";
  if (!lot.currentStep) return "Etapa atual não informada";
  const step = stepTypeLabel(lot.currentStep);
  return lot.currentStepStatus
    ? `Etapa atual: ${step} · ${sentenceCase(stepStatusLabel(lot.currentStepStatus))}`
    : `Etapa atual: ${step}`;
}

export function ProductionLotsCard({
  lots,
  selectedLotId,
  onSelect,
}: {
  lots: ProductionLot[];
  selectedLotId: string | null;
  onSelect: (lotId: string) => void;
}) {
  return (
    <section
      aria-label="Lotes vinculados"
      className="pcp-card pcp-enter pcp-enter-1 flex h-full flex-col p-5"
    >
      <div className="flex items-center gap-2.5">
        <Package
          className="size-[18px] text-[var(--factory-brand)]"
          strokeWidth={1.75}
          aria-hidden
        />
        <h2 className="font-display text-[15px] font-bold tracking-tight text-[var(--factory-text-primary)]">
          Lotes vinculados
        </h2>
        {lots.length > 1 ? (
          <span className="rounded-full bg-[var(--factory-neutral-bg)] px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[var(--factory-text-secondary)]">
            {lots.length}
          </span>
        ) : null}
      </div>

      {lots.length === 0 ? (
        <p className="mt-4 rounded-[10px] border border-dashed border-[var(--factory-border)] px-4 py-6 text-center text-[13px] text-[var(--factory-text-secondary)]">
          Nenhum lote ainda. Liberar a OP cria a primeira execução.
        </p>
      ) : (
        <ul className="mt-4 space-y-2">
          {lots.map((lot) => {
            const selected = lot.id === selectedLotId;
            return (
              <li
                key={lot.id}
                className={`flex items-stretch rounded-[12px] border transition-[background-color,border-color] duration-150 ${
                  selected
                    ? "border-[color-mix(in_srgb,var(--factory-brand)_55%,var(--factory-border))] bg-[var(--factory-brand-surface)]/60"
                    : "border-[var(--factory-border)] bg-[var(--factory-surface)] hover:bg-[var(--factory-neutral-bg)]/50"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelect(lot.id)}
                  aria-pressed={selected}
                  className="flex min-w-0 flex-1 items-center gap-3 rounded-l-[12px] px-3.5 py-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--factory-brand)]"
                >
                  <span
                    className="pcp-icon-tile size-10"
                    data-tone={selected ? "brand" : "neutral"}
                    aria-hidden
                  >
                    <Package className="size-5" strokeWidth={1.75} />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-display text-[16px] font-extrabold leading-tight tracking-tight tabular-nums text-[var(--factory-text-primary)]">
                      {lot.lotCode}
                    </span>
                    <span className="block text-[12px] leading-snug text-[var(--factory-text-secondary)]">
                      {currentStepText(lot)}
                    </span>
                    <span className="mt-1.5 block">
                      <LotStatusBadge status={lot.status} />
                    </span>
                  </span>
                </button>
                <Link
                  href={`/app/cockpit/production/lots/${lot.id}`}
                  aria-label={`Abrir detalhes do lote ${lot.lotCode}`}
                  title="Detalhes do lote"
                  className="flex w-10 shrink-0 items-center justify-center rounded-r-[12px] text-[var(--factory-text-muted)] transition-colors hover:text-[var(--factory-brand-dark)] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--factory-brand)]"
                >
                  <ChevronRight className="size-5" strokeWidth={1.75} aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
