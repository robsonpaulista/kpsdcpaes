"use client";

import { ArrowUpRight, Route } from "lucide-react";
import Link from "next/link";
import {
  LotStatusBadge,
  sentenceCase,
} from "@/components/pcp/ProductionOrderStatus";
import { ProductThumbnail } from "@/components/shared/ProductThumbnail";
import { stepTypeLabel } from "@/domain/production/process-route";
import { formatDateBr } from "@/lib/format/date";
import { executionStatusLabel } from "@/lib/labels/production-status";
import { lotProductionHref } from "@/lib/links/lots";
import type {
  Product,
  ProductionLot,
  ProductionOrder,
} from "@/types/production";
import "@/components/pcp/pcp.css";

/** Identificação do lote: produto, lote, OP, data e situação — uma única vez. */
export function LotPassportHeader({
  lot,
  product,
  order,
  canViewPcp,
}: {
  lot: ProductionLot;
  product: Product | null;
  order: ProductionOrder | null;
  canViewPcp: boolean;
}) {
  const productName = product?.name ?? lot.productId;
  const productionDate = order?.productionDate ? formatDateBr(order.productionDate) : null;

  return (
    <section
      aria-label="Identificação do lote"
      className="pcp-card pcp-enter flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5"
    >
      <ProductThumbnail
        imageUrl={product?.imageUrl}
        alt={productName}
        size="lg"
        className="!size-24 !rounded-[14px] sm:!size-28"
      />
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--factory-brand-dark)]">
          Passaporte digital do lote
        </p>
        <h1 className="mt-0.5 font-mono text-[1.75rem] font-extrabold leading-tight tracking-tight text-[var(--factory-text-primary)] tabular-nums sm:text-[2rem]">
          {lot.lotCode}
        </h1>
        <p className="text-[15px] font-semibold text-[var(--factory-text-primary)]">
          {productName}
        </p>
        <p className="mt-0.5 text-[13px] tabular-nums text-[var(--factory-text-secondary)]">
          {order ? (
            canViewPcp ? (
              <Link
                href={`/app/pcp/orders/${encodeURIComponent(order.id)}`}
                className="font-semibold text-[var(--factory-brand-dark)] underline-offset-2 hover:underline"
              >
                OP {order.externalOrderNumber}
              </Link>
            ) : (
              <>OP {order.externalOrderNumber}</>
            )
          ) : (
            "OP não encontrada"
          )}
          {productionDate ? ` · ${productionDate}` : null}
        </p>
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <LotStatusBadge status={lot.status} />
          {lot.currentStep && lot.status !== "COMPLETED" ? (
            <span className="text-[12px] text-[var(--factory-text-secondary)]">
              {stepTypeLabel(lot.currentStep)} ·{" "}
              {sentenceCase(executionStatusLabel(lot.currentStepStatus, lot.status))}
            </span>
          ) : null}
          {lot.processRoute?.length ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--factory-neutral-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--factory-text-secondary)]">
              <Route className="size-3" strokeWidth={2} aria-hidden />
              Rota registrada na liberação
            </span>
          ) : null}
        </div>
      </div>
      <Link
        href={lotProductionHref(lot.id)}
        className="inline-flex h-9 shrink-0 items-center gap-1.5 self-start rounded-[10px] border border-[var(--factory-border)] px-3 text-[13px] font-semibold text-[var(--factory-text-secondary)] transition-colors hover:border-[var(--factory-brand)] hover:text-[var(--factory-brand-dark)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)] sm:self-center"
      >
        Ver na produção
        <ArrowUpRight className="size-3.5" strokeWidth={2} aria-hidden />
      </Link>
    </section>
  );
}
