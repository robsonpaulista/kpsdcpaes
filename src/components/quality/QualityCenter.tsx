"use client";

import {
  CheckCircle2,
  ClipboardCheck,
  History,
  Plus,
  RefreshCw,
  SearchX,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AccessDeniedNote } from "@/components/access/AccessDeniedNote";
import { Alert } from "@/components/ui";
import { useFactoryRole } from "@/hooks/useFactoryRole";
import { useQualityBoard } from "@/hooks/useQualityBoard";
import {
  EMPTY_PRODUCTION_FILTERS,
  hasActiveProductionFilters,
  inPeriod,
  type ProductionListFilters,
} from "@/lib/production/list-filters";
import { QualityAnalysisDrawer } from "./QualityAnalysisDrawer";
import { QualityEmptyState } from "./QualityEmptyState";
import { QualityPendingFeatures } from "./QualityPendingFeatures";
import { QualityQueueToolbar } from "./QualityQueueToolbar";
import { QualitySummaryCards } from "./QualitySummaryCards";
import {
  QualityBlockedLotsTable,
  QualityLossesTable,
  QualityOccurrencesTable,
} from "./QualityTables";
import { QualityTools } from "./QualityTools";
import {
  buildBlockedRows,
  parseQueue,
  type DrawerTarget,
  type QualityQueue,
} from "./quality-model";
import "@/components/pcp/pcp.css";
import "./quality.css";

const BASE_PATH = "/app/quality";

/** Alvo inicial vindo de links antigos/atalhos (`stepRun`, `lot`, `novo`). */
function drawerFromParams(params: URLSearchParams): DrawerTarget | null {
  const stepRunId = params.get("stepRun") ?? params.get("analise");
  if (stepRunId) return { kind: "signal", stepRunId };
  const lot = params.get("lote") ?? params.get("lot");
  if (lot || params.get("novo") === "1") {
    return { kind: "manual", prefillLot: lot ? lot.toUpperCase() : undefined };
  }
  return null;
}

const TRANSIENT_PARAMS = ["stepRun", "analise", "lote", "lot", "novo", "qty", "reason", "step"];

const EMPTY_VIEW: Record<
  QualityQueue,
  { icon: LucideIcon; title: string; detail: string }
> = {
  analise: {
    icon: CheckCircle2,
    title: "Nenhuma avaria aguardando análise",
    detail: "Quando a produção apontar uma perda, ela aparecerá aqui para análise.",
  },
  ocorrencias: {
    icon: ClipboardCheck,
    title: "Nenhuma ocorrência aberta",
    detail: "As ocorrências registradas e ainda não resolvidas aparecem nesta fila.",
  },
  bloqueados: {
    icon: ShieldCheck,
    title: "Nenhum lote bloqueado",
    detail: "Todos os lotes estão liberados para a produção.",
  },
  historico: {
    icon: History,
    title: "Nenhuma ocorrência resolvida",
    detail: "As ocorrências resolvidas ficam registradas aqui para consulta.",
  },
};

/** Realça itens recém-chegados sem reiniciar a animação dos demais. */
function useFreshIds(ids: string[], ready: boolean): ReadonlySet<string> {
  const seenRef = useRef<Set<string> | null>(null);
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set());
  const signature = ids.join("|");

  useEffect(() => {
    if (!ready) return;
    const current = signature ? signature.split("|") : [];
    if (seenRef.current === null) {
      seenRef.current = new Set(current);
      return;
    }
    const added = current.filter((id) => !seenRef.current!.has(id));
    for (const id of current) seenRef.current.add(id);
    if (added.length === 0) return;
    setFresh((prev) => new Set([...prev, ...added]));
    const timer = window.setTimeout(() => {
      setFresh((prev) => {
        const next = new Set(prev);
        for (const id of added) next.delete(id);
        return next;
      });
    }, 3400);
    return () => window.clearTimeout(timer);
  }, [signature, ready]);

  return fresh;
}

export function QualityCenter() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { can } = useFactoryRole();
  const canManage = can("manageQuality");
  const canViewPcp = can("viewPcp");
  const board = useQualityBoard();

  const queue = parseQueue(searchParams.get("fila"));
  const [drawer, setDrawer] = useState<DrawerTarget | null>(() =>
    drawerFromParams(searchParams),
  );
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<ProductionListFilters>(EMPTY_PRODUCTION_FILTERS);
  const [notice, setNotice] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Limpa parâmetros de atalho da URL depois de consumidos.
  useEffect(() => {
    if (!TRANSIENT_PARAMS.some((p) => searchParams.has(p))) return;
    const next = new URLSearchParams(searchParams.toString());
    for (const p of TRANSIENT_PARAMS) next.delete(p);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [searchParams, pathname, router]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 6000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const selectQueue = useCallback(
    (next: QualityQueue) => {
      router.replace(`${BASE_PATH}?fila=${next}`, { scroll: false });
    },
    [router],
  );

  const resolved = useMemo(
    () => board.incidents.filter((i) => i.status === "RESOLVED"),
    [board.incidents],
  );
  const blockedRows = useMemo(
    () => buildBlockedRows(board.blockedLots, board.incidents),
    [board.blockedLots, board.incidents],
  );

  const counts: Record<QualityQueue, number> = {
    analise: board.pendingSignals.length,
    ocorrencias: board.openIncidents.length,
    bloqueados: board.blockedLots.length,
    historico: resolved.length,
  };

  const lookups = useMemo(
    () => ({ productsById: board.productsById, orderNumbers: board.orderNumbers }),
    [board.productsById, board.orderNumbers],
  );
  const blockedLotIds = useMemo(
    () => new Set(board.blockedLots.map((l) => l.id)),
    [board.blockedLots],
  );

  /** Filtros e busca valem para todas as filas (mesma semântica dos filtros antigos). */
  const matches = useCallback(
    (item: {
      lotCode: string;
      productId: string;
      productionOrderId: string;
      date: string;
    }): boolean => {
      if (!inPeriod(item.date, filters.dateFrom, filters.dateTo)) return false;
      if (filters.productId && item.productId !== filters.productId) return false;
      const lotQ = filters.lotQuery.trim().toUpperCase();
      if (lotQ && !item.lotCode.toUpperCase().includes(lotQ)) return false;
      const op = (board.orderNumbers[item.productionOrderId] ?? item.productionOrderId).toUpperCase();
      const opQ = filters.opQuery.trim().toUpperCase();
      if (opQ && !op.includes(opQ)) return false;
      const q = search.trim().toUpperCase();
      if (q) {
        const name = (board.productsById[item.productId]?.name ?? "").toUpperCase();
        if (!item.lotCode.toUpperCase().includes(q) && !name.includes(q) && !op.includes(q)) {
          return false;
        }
      }
      return true;
    },
    [filters, search, board.orderNumbers, board.productsById],
  );

  const visibleSignals = useMemo(
    () =>
      board.pendingSignals.filter((s) =>
        matches({ ...s, date: s.finishedAt }),
      ),
    [board.pendingSignals, matches],
  );
  const visibleOpen = useMemo(
    () => board.openIncidents.filter((i) => matches({ ...i, date: i.createdAt })),
    [board.openIncidents, matches],
  );
  const visibleResolved = useMemo(
    () => resolved.filter((i) => matches({ ...i, date: i.createdAt })),
    [resolved, matches],
  );
  const visibleBlocked = useMemo(
    () =>
      blockedRows.filter((r) =>
        matches({
          lotCode: r.lot.lotCode,
          productId: r.lot.productId,
          productionOrderId: r.lot.productionOrderId,
          date: r.blockingIncident?.createdAt ?? r.lot.updatedAt,
        }),
      ),
    [blockedRows, matches],
  );

  const visibleCount = {
    analise: visibleSignals.length,
    ocorrencias: visibleOpen.length,
    bloqueados: visibleBlocked.length,
    historico: visibleResolved.length,
  }[queue];

  const freshIds = useFreshIds(
    [
      ...board.pendingSignals.map((s) => s.stepRunId),
      ...board.incidents.map((i) => i.id),
      ...board.blockedLots.map((l) => l.id),
    ],
    !board.loading && !board.error,
  );

  const filtersActive = hasActiveProductionFilters(filters) || search.trim() !== "";
  const hasData =
    board.pendingSignals.length > 0 ||
    board.incidents.length > 0 ||
    board.blockedLots.length > 0;
  const firstLoad = board.loading && !hasData;

  function clearFilters() {
    setFilters(EMPTY_PRODUCTION_FILTERS);
    setSearch("");
  }

  async function refresh() {
    setRefreshing(true);
    try {
      await board.load({ silent: true });
    } finally {
      setRefreshing(false);
    }
  }

  const selectedId =
    drawer?.kind === "signal"
      ? drawer.stepRunId
      : drawer?.kind === "incident"
        ? drawer.incidentId
        : drawer?.kind === "lot"
          ? drawer.lotId
          : null;

  function renderList() {
    if (firstLoad) {
      return (
        <div className="space-y-3 px-5 py-5" aria-busy="true" aria-label="Carregando">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-[68px] animate-pulse rounded-[12px] bg-[var(--factory-neutral-bg)]"
            />
          ))}
        </div>
      );
    }
    if (board.error && !hasData) {
      return (
        <QualityEmptyState
          icon={TriangleAlert}
          title="Não foi possível carregar os dados"
          detail={board.error}
          actions={
            <button
              type="button"
              onClick={() => void board.load()}
              className="h-10 rounded-[10px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-4 text-sm font-semibold text-[var(--factory-text-primary)] hover:border-[var(--factory-brand)]"
            >
              Tentar novamente
            </button>
          }
        />
      );
    }
    if (visibleCount === 0) {
      if (filtersActive && counts[queue] > 0) {
        return (
          <QualityEmptyState
            compact
            icon={SearchX}
            title="Nenhum resultado encontrado"
            detail="Ajuste a busca ou os filtros para ver outros registros."
            actions={
              <button
                type="button"
                onClick={clearFilters}
                className="h-10 rounded-[10px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-4 text-sm font-semibold text-[var(--factory-text-primary)] hover:border-[var(--factory-brand)]"
              >
                Limpar filtros
              </button>
            }
          />
        );
      }
      const view = EMPTY_VIEW[queue];
      return (
        <QualityEmptyState
          icon={view.icon}
          title={view.title}
          detail={view.detail}
          actions={
            canManage && queue !== "bloqueados" ? (
              <button
                type="button"
                onClick={() => setDrawer({ kind: "manual" })}
                className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-4 text-sm font-semibold text-[var(--factory-text-primary)] hover:border-[var(--factory-brand)]"
              >
                <Plus className="size-4" strokeWidth={2} aria-hidden />
                Nova ocorrência
              </button>
            ) : undefined
          }
        />
      );
    }

    switch (queue) {
      case "analise":
        return (
          <QualityLossesTable
            signals={visibleSignals}
            lookups={lookups}
            selectedId={selectedId}
            freshIds={freshIds}
            onSelect={(stepRunId) => setDrawer({ kind: "signal", stepRunId })}
          />
        );
      case "ocorrencias":
      case "historico":
        return (
          <QualityOccurrencesTable
            incidents={queue === "ocorrencias" ? visibleOpen : visibleResolved}
            lookups={lookups}
            blockedLotIds={blockedLotIds}
            selectedId={selectedId}
            freshIds={freshIds}
            label={queue === "ocorrencias" ? "Ocorrências abertas" : "Histórico de ocorrências"}
            onSelect={(incidentId) => setDrawer({ kind: "incident", incidentId })}
          />
        );
      case "bloqueados":
        return (
          <QualityBlockedLotsTable
            rows={visibleBlocked}
            lookups={lookups}
            selectedId={selectedId}
            freshIds={freshIds}
            onSelect={(lotId) => setDrawer({ kind: "lot", lotId })}
          />
        );
    }
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3.5">
          <span className="pcp-icon-tile size-12 shrink-0" data-tone="brand" aria-hidden>
            <ShieldCheck className="size-6" strokeWidth={1.6} />
          </span>
          <div className="min-w-0">
            <h1 className="font-display text-[1.6rem] font-extrabold leading-tight tracking-tight text-[var(--factory-text-primary)] sm:text-[1.9rem]">
              Central de Qualidade
            </h1>
            <p className="mt-0.5 text-sm text-[var(--factory-text-secondary)]">
              Análise, tratamento e liberação de lotes
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={refreshing}
            aria-busy={refreshing}
            className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-4 text-sm font-semibold text-[var(--factory-text-primary)] shadow-[0_1px_2px_rgb(0_0_0/0.05)] transition-colors hover:border-[var(--factory-brand)] hover:bg-[var(--factory-brand-surface)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              className={`size-4 ${refreshing ? "pcp-spin" : ""}`}
              strokeWidth={2}
              aria-hidden
            />
            Atualizar
          </button>
          <button
            type="button"
            onClick={() => setDrawer({ kind: "manual" })}
            disabled={!canManage}
            title={
              canManage
                ? "Registrar uma ocorrência manualmente"
                : "Seu perfil não permite registrar ocorrências"
            }
            className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-[var(--factory-text-primary)] px-4 text-sm font-semibold text-[var(--factory-surface)] transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Plus className="size-4" strokeWidth={2.25} aria-hidden />
            Nova ocorrência
          </button>
        </div>
      </header>

      {!canManage ? (
        <AccessDeniedNote action="registrar, resolver ou liberar ocorrências" />
      ) : null}

      {notice ? (
        <Alert tone="good">
          <span className="flex items-center justify-between gap-3">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-xs font-semibold underline underline-offset-2"
            >
              Dispensar
            </button>
          </span>
        </Alert>
      ) : null}

      {board.error && hasData ? (
        <Alert tone="warning">
          Não foi possível atualizar agora. Exibindo os últimos dados carregados.
        </Alert>
      ) : null}

      <QualitySummaryCards
        counts={{
          analise: counts.analise,
          ocorrencias: counts.ocorrencias,
          bloqueados: counts.bloqueados,
        }}
        loading={firstLoad}
        selected={queue}
        onSelect={selectQueue}
      />

      <QualityQueueToolbar
        queue={queue}
        onQueue={selectQueue}
        counts={counts}
        search={search}
        onSearch={setSearch}
        filters={filters}
        onFilters={setFilters}
        catalog={board.catalog}
      />

      {filtersActive && !firstLoad ? (
        <p className="flex flex-wrap items-center gap-3 text-[13px] text-[var(--factory-text-secondary)]" aria-live="polite">
          <span>
            {visibleCount.toLocaleString("pt-BR")} resultado{visibleCount === 1 ? "" : "s"}
          </span>
          <button
            type="button"
            onClick={clearFilters}
            className="font-semibold text-[var(--factory-brand-dark)] underline underline-offset-2"
          >
            Limpar filtros
          </button>
        </p>
      ) : null}

      <div id="quality-queue" role="tabpanel" aria-label={`Fila: ${queue}`}>
        {firstLoad || visibleCount === 0 || (board.error && !hasData) ? (
          <div className="pcp-card overflow-hidden">{renderList()}</div>
        ) : (
          renderList()
        )}
      </div>

      <div className="space-y-3 pt-2">
        <QualityTools />
        <QualityPendingFeatures />
      </div>

      {drawer && !board.loading ? (
        <QualityAnalysisDrawer
          target={drawer}
          board={board}
          canManage={canManage}
          canViewPcp={canViewPcp}
          onClose={() => setDrawer(null)}
          onOpen={setDrawer}
          onDone={(message) => {
            setDrawer(null);
            setNotice(message);
          }}
        />
      ) : null}
    </div>
  );
}
