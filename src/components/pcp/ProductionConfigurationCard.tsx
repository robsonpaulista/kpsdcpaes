"use client";

import { CircleCheck, Info, Layers, Scale, Settings2, TriangleAlert } from "lucide-react";
import { ReleaseOrderButton } from "@/components/pcp/ReleaseOrderButton";
import type { ProductionLot, ProductionOrder } from "@/types/production";
import "./pcp.css";

function Metric({
  icon,
  label,
  value,
  unit,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  unit?: string;
}) {
  return (
    <div className="min-w-0">
      <p className="flex items-center gap-1.5 text-[12px] font-semibold text-[var(--factory-text-secondary)]">
        <span className="text-[var(--factory-text-muted)]" aria-hidden>
          {icon}
        </span>
        {label}
      </p>
      <p className="mt-1 font-display text-[1.7rem] font-extrabold leading-none tracking-tight tabular-nums text-[var(--factory-text-primary)]">
        {value}
        {unit ? (
          <span className="ml-1 text-[0.95rem] font-bold text-[var(--factory-text-secondary)]">
            {unit}
          </span>
        ) : null}
      </p>
    </div>
  );
}

export function ProductionConfigurationCard({
  order,
  lots,
  needsMapping,
  alreadyReleased,
  onReleased,
}: {
  order: ProductionOrder;
  lots: ProductionLot[];
  needsMapping: boolean;
  alreadyReleased: boolean;
  onReleased: () => void;
}) {
  const completed = order.productionStatus === "COMPLETED";
  const lotRef =
    lots.length === 1 ? (
      <>
        {" · lote "}
        <strong className="tabular-nums">{lots[0]!.lotCode}</strong>
      </>
    ) : lots.length > 1 ? (
      ` · ${lots.length} lotes`
    ) : null;

  return (
    <section
      aria-label="Configuração de produção"
      className="pcp-card pcp-enter flex h-full flex-col p-5"
    >
      <div className="flex items-center gap-2.5">
        <Settings2
          className="size-[18px] text-[var(--factory-brand)]"
          strokeWidth={1.75}
          aria-hidden
        />
        <h2 className="font-display text-[15px] font-bold tracking-tight text-[var(--factory-text-primary)]">
          Configuração de produção
        </h2>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4 border-y border-[var(--factory-border)] py-4">
        <Metric
          icon={<Layers className="size-4" strokeWidth={1.75} />}
          label="Batidas informadas"
          value={order.numberOfBatches != null ? String(order.numberOfBatches).padStart(2, "0") : "—"}
        />
        <Metric
          icon={<Scale className="size-4" strokeWidth={1.75} />}
          label="Peso / massa"
          value={
            order.massWeightKg != null
              ? order.massWeightKg.toLocaleString("pt-BR")
              : "—"
          }
          unit={order.massWeightKg != null ? "kg" : undefined}
        />
      </div>

      <p className="mt-3 flex items-start gap-1.5 text-[12px] leading-snug text-[var(--factory-text-secondary)]">
        <Info
          className="mt-px size-3.5 shrink-0 text-[var(--factory-text-muted)]"
          strokeWidth={1.75}
          aria-hidden
        />
        Espelho/config — relação batida–lote ainda aberta.
      </p>

      <div className="mt-auto pt-4">
        {needsMapping ? (
          <p className="flex items-start gap-2 rounded-[10px] bg-[var(--factory-warning-bg)] px-3 py-2.5 text-[13px] font-medium leading-snug text-[var(--factory-text-primary)]">
            <TriangleAlert
              className="mt-px size-4 shrink-0 text-[var(--factory-warning)]"
              strokeWidth={2}
              aria-hidden
            />
            Esta OP não pode ser liberada até que o produto seja configurado no
            Factory OS.
          </p>
        ) : alreadyReleased ? (
          <p className="flex items-center gap-2 rounded-[10px] bg-[var(--factory-success-bg)] px-3 py-2.5 text-[13px] font-semibold text-[var(--factory-success)]">
            <CircleCheck className="size-4 shrink-0" strokeWidth={2} aria-hidden />
            <span>
              {completed ? "OP concluída" : "OP liberada"}
              {lotRef}
            </span>
          </p>
        ) : (
          <ReleaseOrderButton
            orderId={order.id}
            disabled={order.productionStatus === "CANCELLED"}
            disabledReason={
              order.productionStatus === "CANCELLED"
                ? "OP cancelada não pode ser liberada."
                : undefined
            }
            onReleased={onReleased}
          />
        )}
      </div>
    </section>
  );
}
