"use client";

import { ClipboardCheck, ExternalLink, MonitorPlay, PackageSearch, Tablet } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useFactoryRole } from "@/hooks/useFactoryRole";
import { getFirestoreDb, isFirebaseConfigured } from "@/lib/firebase/client";
import { lotTraceabilityHref } from "@/lib/links/lots";
import {
  loadRecentTraceability,
  searchTraceability,
  type RecentTraceability,
} from "@/services/traceability.service";
import type { ProductionLot } from "@/types/production";
import { QualityEmptyState } from "@/components/quality/QualityEmptyState";
import { RecentProductionTable } from "./RecentProductionTable";
import { TraceabilitySearch, type SearchFeedback } from "./TraceabilitySearch";
import "@/components/pcp/pcp.css";

const actionClass =
  "inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-3 text-[13px] font-semibold text-[var(--factory-text-secondary)] transition-colors hover:border-[var(--factory-brand)] hover:text-[var(--factory-brand-dark)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)]";

const EMPTY_RECENT: RecentTraceability = {
  lots: [],
  productsById: {},
  orderNumbers: {},
};

/**
 * Central de Rastreabilidade (Doc 02 §34–35): localizar um lote e acessar
 * o Passaporte Digital (/app/traceability/:lotId).
 */
export function TraceabilityClient() {
  const router = useRouter();
  const { can } = useFactoryRole();
  const [query, setQuery] = useState("");
  const [feedback, setFeedback] = useState<SearchFeedback>({ kind: "idle" });
  const [orderHits, setOrderHits] = useState<{
    orderNumber: string;
    lots: ProductionLot[];
  } | null>(null);
  const [recent, setRecent] = useState<RecentTraceability>(EMPTY_RECENT);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadRecent = useCallback(async (opts?: { silent?: boolean }) => {
    if (opts?.silent) setRefreshing(true);
    else setLoading(true);
    try {
      if (!isFirebaseConfigured()) throw new Error("Firebase não configurado.");
      setRecent(await loadRecentTraceability(getFirestoreDb(), 15));
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Falha ao carregar");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadRecent();
  }, [loadRecent]);

  async function handleSearch() {
    const term = query.trim();
    setOrderHits(null);
    if (!term) {
      setFeedback({ kind: "empty" });
      return;
    }
    setFeedback({ kind: "searching" });
    try {
      if (!isFirebaseConfigured()) throw new Error("Firebase não configurado.");
      const result = await searchTraceability(getFirestoreDb(), term);
      switch (result.kind) {
        case "lot":
          setFeedback({
            kind: "found",
            message: `Lote ${result.lot.lotCode} encontrado. Abrindo passaporte…`,
          });
          router.push(lotTraceabilityHref(result.lot.id));
          return;
        case "orderLots":
          setOrderHits({
            orderNumber: result.order.externalOrderNumber,
            lots: result.lots,
          });
          setFeedback({
            kind: "found",
            message: `OP ${result.order.externalOrderNumber}: ${result.lots.length} lotes encontrados.`,
          });
          return;
        case "orderWithoutLots":
          setFeedback({
            kind: "info",
            message: `OP ${result.order.externalOrderNumber} encontrada, mas ainda sem lotes.`,
          });
          return;
        case "none":
          setFeedback({
            kind: "notFound",
            message: "Nenhum lote ou OP encontrado para essa busca.",
          });
          return;
      }
    } catch (err) {
      setFeedback({
        kind: "error",
        message: err instanceof Error ? err.message : "Falha na busca",
      });
    }
  }

  return (
    <div className="space-y-6">
      <header className="pcp-enter flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/traceability/scan-mark.webp"
            alt=""
            aria-hidden
            width={60}
            height={57}
            className="hidden size-[60px] shrink-0 object-contain sm:block"
          />
          <div className="min-w-0">
            <h1 className="font-display text-[1.6rem] font-extrabold leading-tight tracking-tight text-[var(--factory-text-primary)] sm:text-[1.9rem]">
              Central de Rastreabilidade
            </h1>
            <p className="mt-0.5 text-sm text-[var(--factory-text-secondary)]">
              Da ordem de produção ao produto final.
            </p>
          </div>
        </div>
        <nav aria-label="Acessos relacionados" className="flex flex-wrap gap-2">
          {can("executeFloor") ? (
            <Link href="/app/floor" className={actionClass}>
              <Tablet className="size-4" strokeWidth={1.75} aria-hidden />
              Chão de fábrica
            </Link>
          ) : null}
          <Link
            href="/display/production"
            target="_blank"
            rel="noreferrer"
            className={actionClass}
          >
            <MonitorPlay className="size-4" strokeWidth={1.75} aria-hidden />
            Display
            <ExternalLink className="size-3.5" strokeWidth={1.75} aria-hidden />
          </Link>
          {can("viewSettings") ? (
            <Link
              href="/app/settings/qa"
              className={actionClass}
              title="Cenários de QA: após embalar no chão de fábrica, busque o lote aqui e confira a auditoria."
            >
              <ClipboardCheck className="size-4" strokeWidth={1.75} aria-hidden />
              QA
            </Link>
          ) : null}
        </nav>
      </header>

      <TraceabilitySearch
        value={query}
        onChange={(value) => {
          setQuery(value);
          if (feedback.kind !== "searching") setFeedback({ kind: "idle" });
        }}
        onSubmit={() => void handleSearch()}
        feedback={feedback}
      />

      {orderHits ? (
        <RecentProductionTable
          title={`Lotes da OP ${orderHits.orderNumber}`}
          lots={orderHits.lots}
          productsById={recent.productsById}
          orderNumbers={recent.orderNumbers}
          loading={false}
        />
      ) : null}

      <RecentProductionTable
        title="Produções recentes"
        lots={recent.lots}
        productsById={recent.productsById}
        orderNumbers={recent.orderNumbers}
        loading={loading}
        refreshing={refreshing}
        onRefresh={() => void loadRecent({ silent: true })}
        empty={
          loadError ? (
            <QualityEmptyState
              compact
              icon={PackageSearch}
              title="Não foi possível carregar as produções"
              detail={loadError}
              actions={
                <button
                  type="button"
                  onClick={() => void loadRecent()}
                  className="h-10 rounded-[10px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-4 text-sm font-semibold text-[var(--factory-text-primary)] hover:border-[var(--factory-brand)]"
                >
                  Tentar novamente
                </button>
              }
            />
          ) : (
            <QualityEmptyState
              compact
              icon={PackageSearch}
              title="Nenhum lote ainda"
              detail="Liberar e executar OPs gera o histórico de rastreabilidade."
              actions={
                can("viewPcp") ? (
                  <Link
                    href="/app/pcp"
                    className="inline-flex h-10 items-center rounded-[10px] bg-[var(--factory-text-primary)] px-4 text-sm font-semibold text-[var(--factory-surface)] hover:opacity-90"
                  >
                    Ir ao PCP
                  </Link>
                ) : undefined
              }
            />
          )
        }
      />
      {loadError && recent.lots.length > 0 ? (
        <p className="text-[13px] text-[var(--factory-warning)]" role="status">
          Não foi possível atualizar agora. Exibindo os últimos dados carregados.
        </p>
      ) : null}
    </div>
  );
}
