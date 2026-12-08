"use client";

import { CircleCheck } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { MapProductPanel } from "@/components/pcp/MapProductPanel";
import { ProductionConfigurationCard } from "@/components/pcp/ProductionConfigurationCard";
import { ProductionFlowStepper } from "@/components/pcp/ProductionFlowStepper";
import { ProductionLotsCard } from "@/components/pcp/ProductionLotsCard";
import {
  ProductionOrderHeader,
  ProductionOrderSummary,
} from "@/components/pcp/ProductionOrderHeader";
import { LotQrLabel } from "@/components/shared/LotQrLabel";
import { useCockpitPageTitle } from "@/hooks/useCockpitPageTitle";
import { useFactoryLiveReload } from "@/hooks/useFactoryLiveReload";
import { getFirestoreDb, isFirebaseConfigured } from "@/lib/firebase/client";
import { listLotsByOrder } from "@/repositories/lots.repository";
import { getProductionOrder } from "@/repositories/orders.repository";
import { getProductById } from "@/repositories/products.repository";
import type { ProductionLot, ProductionOrder, Product } from "@/types/production";
import "./pcp.css";

function DetailSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Carregando OP">
      <div className="h-24 animate-pulse rounded-[14px] bg-[var(--factory-neutral-bg)]/60" />
      <div className="grid gap-3 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="h-[88px] animate-pulse rounded-[14px] border border-[var(--factory-border)] bg-[var(--factory-surface)]"
          />
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-12">
        <div className="h-[260px] animate-pulse rounded-[14px] border border-[var(--factory-border)] bg-[var(--factory-surface)] xl:col-span-4" />
        <div className="h-[260px] animate-pulse rounded-[14px] border border-[var(--factory-border)] bg-[var(--factory-surface)] xl:col-span-4" />
        <div className="h-[260px] animate-pulse rounded-[14px] border border-[var(--factory-border)] bg-[var(--factory-surface)] md:col-span-2 xl:col-span-4" />
      </div>
    </div>
  );
}

export function OrderDetailClient({
  orderId,
  backHref = "/app/pcp",
  backLabel = "Programação",
}: {
  orderId: string;
  backHref?: string;
  backLabel?: string;
}) {
  const [order, setOrder] = useState<ProductionOrder | null>(null);
  const [product, setProduct] = useState<Product | null>(null);
  const [lots, setLots] = useState<ProductionLot[]>([]);
  const [selectedLotId, setSelectedLotId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useCockpitPageTitle(
    order ? `OP ${order.externalOrderNumber}` : "PCP / Programação",
  );

  const load = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!opts?.silent) setLoading(true);
      try {
        if (!isFirebaseConfigured()) throw new Error("Firebase não configurado.");
        const db = getFirestoreDb();
        const o = await getProductionOrder(db, orderId);
        if (!o) throw new Error("OP não encontrada.");
        setOrder(o);
        if (o.productId) {
          setProduct(await getProductById(db, o.productId));
        } else {
          setProduct(null);
        }
        // Ordem estável (criação) — a API não garante ordenação.
        const list = await listLotsByOrder(db, o.id);
        setLots(
          [...list].sort(
            (a, b) =>
              a.createdAt.localeCompare(b.createdAt) ||
              a.lotCode.localeCompare(b.lotCode),
          ),
        );
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erro ao carregar OP");
      } finally {
        setLoading(false);
      }
    },
    [orderId],
  );

  useEffect(() => {
    void load();
  }, [load]);

  useFactoryLiveReload(load);

  // Mantém o lote selecionado; se sumir (ou ainda não houver), usa o primeiro.
  const selectedLot = useMemo(
    () =>
      lots.find((l) => l.id === selectedLotId) ?? lots[0] ?? null,
    [lots, selectedLotId],
  );

  if (loading) return <DetailSkeleton />;

  if (error || !order) {
    return (
      <p role="alert" className="text-sm text-[var(--factory-danger)]">
        {error ?? "OP não encontrada"}
      </p>
    );
  }

  const snapshot = order.externalSnapshot as
    | { externalProductName?: string; externalProductCode?: string }
    | undefined;
  const needsMapping = order.integrationStatus === "PENDING_VALIDATION";
  const productName =
    product?.name ?? snapshot?.externalProductName ?? "Produto";
  const alreadyReleased =
    lots.length > 0 ||
    order.productionStatus === "RELEASED" ||
    order.productionStatus === "IN_PROGRESS" ||
    order.productionStatus === "COMPLETED";

  return (
    <div className="space-y-4">
      <ProductionOrderHeader
        order={order}
        productName={productName}
        imageUrl={product?.imageUrl}
        backHref={backHref}
        backLabel={backLabel}
      />

      <ProductionOrderSummary order={order} />

      {order.productionStatus === "COMPLETED" ? (
        <p className="flex items-center gap-2 rounded-[14px] border border-[color-mix(in_srgb,var(--factory-success)_30%,var(--factory-border))] bg-[var(--factory-success-bg)] px-4 py-3 text-sm font-medium text-[var(--factory-text-primary)]">
          <CircleCheck
            className="size-4 shrink-0 text-[var(--factory-success)]"
            strokeWidth={2}
            aria-hidden
          />
          Ordem concluída — todos os lotes desta OP finalizaram o fluxo.
        </p>
      ) : null}

      {needsMapping ? (
        <MapProductPanel
          sourceSystem={order.sourceSystem}
          externalProductCode={snapshot?.externalProductCode ?? ""}
          externalProductName={snapshot?.externalProductName}
          onMapped={() => void load()}
        />
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-12">
        <div className="xl:col-span-4">
          <ProductionConfigurationCard
            order={order}
            lots={lots}
            needsMapping={needsMapping}
            alreadyReleased={alreadyReleased}
            onReleased={() => void load()}
          />
        </div>

        <div className="xl:col-span-4">
          <ProductionLotsCard
            lots={lots}
            selectedLotId={selectedLot?.id ?? null}
            onSelect={setSelectedLotId}
          />
        </div>

        {/* Etiqueta: lateral direita, ocupa a altura das duas linhas (xl). */}
        <div className="md:col-span-2 xl:col-span-4 xl:row-span-2">
          {selectedLot ? (
            <div className="mx-auto h-full max-w-md xl:max-w-none">
              <LotQrLabel
                variant="card"
                lotCode={selectedLot.lotCode}
                productName={product?.name}
                orderNumber={order.externalOrderNumber}
              />
            </div>
          ) : (
            <section
              aria-label="Etiqueta do lote"
              className="pcp-card flex h-full min-h-[200px] flex-col items-center justify-center px-5 py-8 text-center"
            >
              <h2 className="font-display text-[15px] font-bold tracking-tight text-[var(--factory-text-primary)]">
                Etiqueta do lote
              </h2>
              <p className="mt-1 max-w-[16rem] text-[13px] text-[var(--factory-text-secondary)]">
                A etiqueta com QR Code fica disponível após a criação do lote.
              </p>
            </section>
          )}
        </div>

        <div className="md:col-span-2 xl:col-span-8">
          <ProductionFlowStepper lot={selectedLot} />
        </div>
      </div>
    </div>
  );
}
