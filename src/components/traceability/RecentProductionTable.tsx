"use client";

import { ChevronRight, RefreshCw } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  LotStatusBadge,
  sentenceCase,
} from "@/components/pcp/ProductionOrderStatus";
import { ProductThumbnail } from "@/components/shared/ProductThumbnail";
import { stepTypeLabel } from "@/domain/production/process-route";
import { stepStatusLabel } from "@/lib/labels/production-status";
import { lotTraceabilityHref } from "@/lib/links/lots";
import type { Product, ProductionLot } from "@/types/production";
import "@/components/pcp/pcp.css";

const GRID =
  "md:grid md:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)_minmax(0,0.9fr)_1.25rem] md:items-center md:gap-4";

/**
 * Tabela de lotes no padrão do PCP. Status do lote (coluna Status) e
 * situação da etapa atual (abaixo do nome da etapa) são informações distintas.
 */
export function RecentProductionTable({
  title,
  lots,
  productsById,
  orderNumbers,
  loading,
  refreshing,
  onRefresh,
  empty,
}: {
  title: string;
  lots: ProductionLot[];
  productsById: Record<string, Product>;
  orderNumbers: Record<string, string>;
  loading: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  empty?: ReactNode;
}) {
  return (
    <section aria-label={title} className="pcp-enter pcp-enter-2">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="font-display text-[1.15rem] font-bold tracking-tight text-[var(--factory-text-primary)]">
          {title}
        </h2>
        {onRefresh ? (
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            aria-busy={refreshing}
            className="inline-flex h-9 items-center gap-1.5 rounded-[10px] px-2.5 text-sm font-semibold text-[var(--factory-brand-dark)] transition-colors hover:bg-[var(--factory-brand-surface)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)] disabled:opacity-60"
          >
            <RefreshCw
              className={`size-4 ${refreshing ? "pcp-spin" : ""}`}
              strokeWidth={2}
              aria-hidden
            />
            Atualizar
          </button>
        ) : null}
      </div>

      <div className="pcp-card overflow-hidden">
        <div
          aria-hidden
          className={`hidden border-b border-[var(--factory-border)] px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--factory-text-muted)] ${GRID}`}
        >
          <span>Produto / Lote</span>
          <span>Etapa atual</span>
          <span>Status</span>
          <span />
        </div>

        {loading ? (
          <div className="space-y-2 p-4" aria-busy="true" aria-label="Carregando lotes">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-[60px] animate-pulse rounded-[12px] bg-[var(--factory-neutral-bg)]"
              />
            ))}
          </div>
        ) : lots.length === 0 ? (
          empty
        ) : (
          <ul>
            {lots.map((lot) => {
              const product = productsById[lot.productId];
              const op = orderNumbers[lot.productionOrderId];
              return (
                <li
                  key={lot.id}
                  className="border-t border-[var(--factory-border)] first:border-t-0"
                >
                  <Link
                    href={lotTraceabilityHref(lot.id)}
                    className={`pcp-row flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--factory-brand)] sm:px-5 ${GRID}`}
                  >
                    <span className="flex min-w-0 flex-1 basis-full items-center gap-3 md:basis-auto">
                      <ProductThumbnail
                        imageUrl={product?.imageUrl}
                        alt=""
                        size="sm"
                        className="!size-12"
                      />
                      <span className="min-w-0">
                        <span className="block truncate text-[14px] font-semibold text-[var(--factory-text-primary)]">
                          {product?.name ?? lot.productId}
                        </span>
                        <span className="block font-mono text-[12px] tabular-nums text-[var(--factory-text-secondary)]">
                          {lot.lotCode}
                          {op ? ` · OP ${op}` : ""}
                        </span>
                      </span>
                    </span>
                    <span className="min-w-0 text-[13px] text-[var(--factory-text-primary)]">
                      {lot.currentStep ? stepTypeLabel(lot.currentStep) : "—"}
                      {lot.currentStepStatus ? (
                        <span className="block text-[12px] text-[var(--factory-text-muted)]">
                          Etapa: {sentenceCase(stepStatusLabel(lot.currentStepStatus)).toLocaleLowerCase("pt-BR")}
                        </span>
                      ) : null}
                    </span>
                    <span className="ml-auto md:ml-0">
                      <LotStatusBadge status={lot.status} />
                    </span>
                    <ChevronRight
                      className="hidden size-4 text-[var(--factory-text-muted)] md:block"
                      strokeWidth={2}
                      aria-hidden
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
