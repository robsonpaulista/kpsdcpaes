"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, EmptyState } from "@/components/ui";
import { useFactoryLiveReload } from "@/hooks/useFactoryLiveReload";
import { useFactoryRole } from "@/hooks/useFactoryRole";
import { getFirestoreDb, isFirebaseConfigured } from "@/lib/firebase/client";
import { listProductionOrders } from "@/repositories/orders.repository";
import { listProducts } from "@/repositories/products.repository";
import {
  syncProductionOrders,
  type SyncOrdersResult,
} from "@/services/production-order-sync.service";
import type {
  Product,
  ProductionOrder,
  ProductionStatus,
} from "@/types/production";
import { PcpAttentionBanner } from "./PcpAttentionBanner";
import { PcpPageHeader } from "./PcpPageHeader";
import {
  EMPTY_FILTERS,
  PcpOrdersToolbar,
  countActiveFilters,
  type OrdersFilters,
  type OrdersTab,
} from "./PcpOrdersToolbar";
import { PcpSummaryCards } from "./PcpSummaryCards";
import { ProductionOrdersTable, type OrderRow } from "./ProductionOrdersTable";
import "./pcp.css";

type FilterTab = "open" | "completed" | "all";

type Feedback = { tone: "good" | "critical"; text: string };

function isOpenStatus(status: ProductionStatus): boolean {
  return (
    status === "WAITING" || status === "RELEASED" || status === "IN_PROGRESS"
  );
}

function isCompletedTab(status: ProductionStatus): boolean {
  return status === "COMPLETED" || status === "CANCELLED";
}

function parseTab(raw: string | null): FilterTab {
  if (raw === "completed" || raw === "all" || raw === "open") return raw;
  return "open";
}

function normalize(text: string): string {
  return text
    .toLocaleLowerCase("pt-BR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function externalProductName(order: ProductionOrder): string | undefined {
  return (
    order.externalSnapshot as { externalProductName?: string } | undefined
  )?.externalProductName;
}

function describeSyncResult(result: SyncOrdersResult): string {
  const parts = [
    `${result.receivedCount} recebida(s)`,
    `${result.createdCount} nova(s)`,
    `${result.updatedCount} atualizada(s)`,
  ];
  if (result.pendingValidationCount > 0) {
    parts.push(`${result.pendingValidationCount} pendente(s) de validação`);
  }
  return `Sincronização concluída: ${parts.join(" · ")}.`;
}

function describeError(err: unknown, fallback: string): string {
  const message = err instanceof Error ? err.message : fallback;
  return /permission/i.test(message)
    ? `${message} — Verifique as Security Rules do Firestore (writes em factory_*).`
    : message;
}

function ListSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Carregando ordens">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-[92px] animate-pulse rounded-[14px] border border-[var(--factory-border)] bg-[var(--factory-surface)]"
          />
        ))}
      </div>
      <div className="h-10 animate-pulse rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)]" />
      <div className="overflow-hidden rounded-[14px] border border-[var(--factory-border)] bg-[var(--factory-surface)]">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-[78px] animate-pulse border-t border-[var(--factory-border)] bg-[var(--factory-neutral-bg)]/40 first:border-t-0"
          />
        ))}
      </div>
    </div>
  );
}

export function ProductionOrdersList() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { can } = useFactoryRole();
  const canSync = can("syncIntegration");

  const [orders, setOrders] = useState<ProductionOrder[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [filter, setFilter] = useState<FilterTab>(() =>
    parseTab(searchParams.get("tab")),
  );
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<OrdersFilters>(EMPTY_FILTERS);
  const hasDataRef = useRef(false);

  useEffect(() => {
    setFilter(parseTab(searchParams.get("tab")));
  }, [searchParams]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 8000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const load = useCallback(async (opts?: { silent?: boolean }) => {
    if (!opts?.silent) setLoading(true);
    try {
      if (!isFirebaseConfigured()) {
        throw new Error("Firebase não configurado.");
      }
      const db = getFirestoreDb();
      const [data, productList] = await Promise.all([
        listProductionOrders(db),
        // Imagens são opcionais: falha no cadastro não derruba a listagem.
        listProducts(db).catch(() => [] as Product[]),
      ]);
      setOrders(data);
      setProducts(productList);
      hasDataRef.current = true;
      setError(null);
    } catch (err) {
      // Atualização em segundo plano não substitui dados já carregados por erro.
      if (opts?.silent && hasDataRef.current) return;
      setError(err instanceof Error ? err.message : "Falha ao carregar OPs");
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useFactoryLiveReload(load);

  async function handleRefresh() {
    setRefreshing(true);
    await load({ silent: true });
    setRefreshing(false);
  }

  async function handleSync() {
    if (!canSync || syncing) return;
    setSyncing(true);
    setFeedback(null);
    try {
      if (!isFirebaseConfigured()) {
        throw new Error("Firebase não configurado. Verifique o .env.local.");
      }
      const result = await syncProductionOrders(getFirestoreDb());
      await load({ silent: true });
      setFeedback(
        result.errorCount > 0
          ? {
              tone: "critical",
              text: `${describeSyncResult(result)} ${result.errorCount} erro(s): ${result.errors
                .map((e) => `${e.externalId}: ${e.message}`)
                .join("; ")}`,
            }
          : { tone: "good", text: describeSyncResult(result) },
      );
    } catch (err) {
      setFeedback({
        tone: "critical",
        text: describeError(err, "Falha ao sincronizar OPs"),
      });
    } finally {
      setSyncing(false);
    }
  }

  const productById = useMemo(() => {
    const map = new Map<string, Product>();
    for (const p of products) map.set(p.id, p);
    return map;
  }, [products]);

  const rows = useMemo<OrderRow[]>(
    () =>
      orders.map((order) => {
        const product = order.productId
          ? productById.get(order.productId)
          : undefined;
        return {
          order,
          productName:
            externalProductName(order) ??
            product?.name ??
            order.productId ??
            "Produto",
          imageUrl: product?.imageUrl,
        };
      }),
    [orders, productById],
  );

  const summary = useMemo(
    () => ({
      received: orders.length,
      inProduction: orders.filter((o) => o.productionStatus === "IN_PROGRESS")
        .length,
      completed: orders.filter((o) => o.productionStatus === "COMPLETED")
        .length,
      pendingValidation: orders.filter(
        (o) => o.integrationStatus === "PENDING_VALIDATION",
      ).length,
    }),
    [orders],
  );

  const counts = useMemo(
    () => ({
      open: orders.filter((o) => isOpenStatus(o.productionStatus)).length,
      closed: orders.filter((o) => isCompletedTab(o.productionStatus)).length,
    }),
    [orders],
  );

  const unmapped = useMemo(
    () => orders.filter((o) => o.integrationStatus === "PENDING_VALIDATION"),
    [orders],
  );

  const readyToRelease = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.productionStatus === "WAITING" &&
          o.integrationStatus !== "PENDING_VALIDATION",
      ).length,
    [orders],
  );

  const productOptions = useMemo(
    () =>
      Array.from(new Set(rows.map((r) => r.productName))).sort((a, b) =>
        a.localeCompare(b, "pt-BR"),
      ),
    [rows],
  );

  const visible = useMemo(() => {
    const term = normalize(search.trim());
    return rows.filter(({ order, productName }) => {
      if (filter === "open" && !isOpenStatus(order.productionStatus)) {
        return false;
      }
      if (filter === "completed" && !isCompletedTab(order.productionStatus)) {
        return false;
      }
      if (
        filters.production !== "ALL" &&
        order.productionStatus !== filters.production
      ) {
        return false;
      }
      if (
        filters.integration !== "ALL" &&
        order.integrationStatus !== filters.integration
      ) {
        return false;
      }
      if (filters.product && productName !== filters.product) return false;
      if (
        filters.date &&
        !(order.productionDate ?? "").startsWith(filters.date)
      ) {
        return false;
      }
      if (term) {
        const haystack = normalize(
          `${order.externalOrderNumber} ${productName}`,
        );
        if (!haystack.includes(term)) return false;
      }
      return true;
    });
  }, [rows, filter, filters, search]);

  const tabs: OrdersTab[] = [
    { id: "open", label: "Em aberto", count: counts.open, href: "/app/pcp" },
    {
      id: "completed",
      label: "Concluídas",
      count: counts.closed,
      href: "/app/pcp?tab=completed",
    },
    {
      id: "all",
      label: "Todas",
      count: orders.length,
      href: "/app/pcp?tab=all",
    },
  ];

  function resolveMany() {
    setFilters({ ...EMPTY_FILTERS, integration: "PENDING_VALIDATION" });
    setSearch("");
    router.push("/app/pcp?tab=all");
  }

  const hasActiveRefinement =
    search.trim() !== "" || countActiveFilters(filters) > 0;

  return (
    <div className="space-y-4">
      <PcpPageHeader syncing={syncing} canSync={canSync} onSync={() => void handleSync()} />

      {feedback ? (
        <Alert tone={feedback.tone}>{feedback.text}</Alert>
      ) : null}

      {loading ? (
        <ListSkeleton />
      ) : error ? (
        <div
          role="alert"
          className="rounded-[14px] border border-[color-mix(in_srgb,var(--factory-danger)_30%,var(--factory-border))] bg-[var(--factory-danger-bg)] p-5 text-sm text-[var(--factory-danger)]"
        >
          {error}
          <button
            type="button"
            onClick={() => void load()}
            className="mt-3 block text-sm font-semibold underline"
          >
            Tentar novamente
          </button>
        </div>
      ) : orders.length === 0 ? (
        <EmptyState
          title="Nenhuma OP importada"
          detail="Sincronize as ordens do sistema gestor para começar a programar."
          action={
            <Link
              href="/app/settings/integrations/dev"
              className="dc-btn-primary h-11 px-5 text-sm"
            >
              Ir para Integração
            </Link>
          }
        />
      ) : (
        <>
          <PcpSummaryCards summary={summary} />

          <PcpAttentionBanner
            count={unmapped.length}
            singleOrderHref={
              unmapped.length === 1
                ? `/app/pcp/orders/${encodeURIComponent(unmapped[0]!.id)}`
                : undefined
            }
            onResolveMany={resolveMany}
          />

          {readyToRelease > 0 ? (
            <p className="rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-brand-surface)]/50 px-4 py-2.5 text-[13px] text-[var(--factory-text-secondary)]">
              <strong className="font-semibold text-[var(--factory-text-primary)]">
                {readyToRelease} OP(s) pronta(s) para liberar.
              </strong>{" "}
              Abra a OP → Liberar para produção → Floor (Pesagem) com o
              QR/código do lote.
            </p>
          ) : null}

          <PcpOrdersToolbar
            tabs={tabs}
            activeTab={filter}
            search={search}
            onSearch={setSearch}
            filters={filters}
            onFilters={setFilters}
            productOptions={productOptions}
            onRefresh={() => void handleRefresh()}
            refreshing={refreshing}
          />

          {visible.length === 0 ? (
            <EmptyState
              title={
                hasActiveRefinement
                  ? "Nenhuma OP encontrada"
                  : filter === "completed"
                    ? "Nenhuma OP concluída"
                    : filter === "open"
                      ? "Nenhuma OP em aberto"
                      : "Nenhuma OP neste filtro"
              }
              detail={
                hasActiveRefinement
                  ? "Ajuste a busca ou os filtros para ver mais ordens."
                  : filter === "completed"
                    ? "Finalize um lote no chão até a embalagem."
                    : undefined
              }
              action={
                hasActiveRefinement ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setFilters(EMPTY_FILTERS);
                    }}
                    className="text-sm font-semibold text-[var(--factory-brand-dark)] hover:underline"
                  >
                    Limpar busca e filtros
                  </button>
                ) : undefined
              }
            />
          ) : (
            <ProductionOrdersTable rows={visible} />
          )}
        </>
      )}
    </div>
  );
}
