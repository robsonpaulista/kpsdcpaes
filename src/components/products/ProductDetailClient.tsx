"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FileText,
  History,
  Info,
  Save,
  Workflow,
} from "lucide-react";
import { ProductDetailHeader } from "@/components/products/ProductDetailHeader";
import { ProductionRouteSummary } from "@/components/products/ProductionRouteSummary";
import { ProductionRouteTimeline } from "@/components/products/ProductionRouteTimeline";
import {
  resolveProcessRoute,
  stepTypeLabel,
} from "@/domain/production/process-route";
import { Alert, Button } from "@/components/ui";
import { useCockpitPageTitle } from "@/hooks/useCockpitPageTitle";
import { useFactoryLiveReload } from "@/hooks/useFactoryLiveReload";
import { useFactoryRole } from "@/hooks/useFactoryRole";
import { getFirestoreDb, isFirebaseConfigured } from "@/lib/firebase/client";
import { formatMinutes } from "@/services/production-overview.service";
import { listProductMappings } from "@/repositories/product-mappings.repository";
import {
  getProductById,
  upsertProduct,
} from "@/repositories/products.repository";
import { listActiveLots } from "@/repositories/lots.repository";
import { resolveRouteForProduct } from "@/services/process-settings.service";
import type {
  ProcessRouteStep,
  Product,
  ProductMapping,
  ProductionLot,
} from "@/types/production";
import type { LucideIcon } from "lucide-react";

type TabId = "ficha" | "processo" | "historico";

const TABS: Array<{ id: TabId; label: string; icon: LucideIcon }> = [
  { id: "ficha", label: "Ficha Técnica", icon: FileText },
  { id: "processo", label: "Processo produtivo", icon: Workflow },
  { id: "historico", label: "Histórico", icon: History },
];

function normalizeTab(raw: string | null): TabId {
  if (raw === "ficha" || raw === "historico") return raw;
  if (raw === "processo" || raw === "tempos" || raw === "geral" || raw === "rota") {
    return "processo";
  }
  return "ficha";
}

function routesEqual(
  a: ProcessRouteStep[],
  b: ProcessRouteStep[],
): boolean {
  if (a.length !== b.length) return false;
  return a.every((step, i) => {
    const other = b[i];
    if (!other) return false;
    return (
      step.stepType === other.stepType &&
      step.standardDurationMinutes === other.standardDurationMinutes &&
      step.lateToleranceMinutes === other.lateToleranceMinutes
    );
  });
}

export function ProductDetailClient({ productId }: { productId: string }) {
  useCockpitPageTitle("Produtos");
  const { can } = useFactoryRole();
  const canEditRoute = can("manageCatalog");
  const [product, setProduct] = useState<Product | null>(null);
  const [mappings, setMappings] = useState<ProductMapping[]>([]);
  const [lots, setLots] = useState<ProductionLot[]>([]);
  const [routeDraft, setRouteDraft] = useState<ProcessRouteStep[]>([]);
  const [savedRoute, setSavedRoute] = useState<ProcessRouteStep[]>([]);
  const [tab, setTab] = useState<TabId>("ficha");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    setTab(normalizeTab(params.get("tab")));
  }, []);

  const load = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!opts?.silent) setLoading(true);
      setError(null);
      try {
        if (!isFirebaseConfigured()) {
          throw new Error("Firebase não configurado.");
        }
        const db = getFirestoreDb();
        const [found, allMappings, activeLots] = await Promise.all([
          getProductById(db, productId),
          listProductMappings(db),
          listActiveLots(db),
        ]);
        if (!found) {
          setProduct(null);
          setMappings([]);
          setLots([]);
          setError("Produto não encontrado.");
          return;
        }
        const route = await resolveRouteForProduct(db, found);
        setProduct(found);
        setRouteDraft(route);
        setSavedRoute(route);
        setMappings(
          allMappings.filter((m) => m.productId === found.id && m.active),
        );
        setLots(
          activeLots
            .filter((l) => l.productId === found.id)
            .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : "Falha ao carregar");
      } finally {
        setLoading(false);
      }
    },
    [productId],
  );

  useEffect(() => {
    void load();
  }, [load]);

  useFactoryLiveReload(load);

  const dirty = useMemo(
    () => !routesEqual(routeDraft, savedRoute),
    [routeDraft, savedRoute],
  );

  const totalMinutes = useMemo(
    () =>
      routeDraft.reduce(
        (sum, step) => sum + (Number(step.standardDurationMinutes) || 0),
        0,
      ),
    [routeDraft],
  );

  const hasCustomRoute = Boolean(product?.processRoute?.length);

  async function handleSaveRoute() {
    if (!product || !canEditRoute || saving) return;
    setSaving(true);
    setSaveMessage(null);
    setError(null);
    try {
      const cleaned = routeDraft.map((step, index) => ({
        ...step,
        sequence: index + 1,
        standardDurationMinutes: Math.max(
          1,
          Math.round(step.standardDurationMinutes),
        ),
        lateToleranceMinutes: Math.max(
          0,
          Math.round(step.lateToleranceMinutes),
        ),
      }));
      const updated = await upsertProduct(getFirestoreDb(), {
        ...product,
        processRoute: cleaned,
      });
      const next = resolveProcessRoute(updated.processRoute);
      setProduct(updated);
      setRouteDraft(next);
      setSavedRoute(next);
      setSaveMessage(
        "Rota salva. Novos lotes liberados usam estes tempos (snapshot).",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao salvar rota");
    } finally {
      setSaving(false);
    }
  }

  function updateStep(
    stepType: ProcessRouteStep["stepType"],
    patch: Partial<
      Pick<ProcessRouteStep, "standardDurationMinutes" | "lateToleranceMinutes">
    >,
  ) {
    setRouteDraft((prev) =>
      prev.map((s) => (s.stepType === stepType ? { ...s, ...patch } : s)),
    );
    setSaveMessage(null);
  }

  function selectTab(next: TabId) {
    setTab(next);
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    url.searchParams.set("tab", next);
    window.history.replaceState({}, "", url.toString());
  }

  if (loading) {
    return (
      <div className="space-y-4" aria-busy="true">
        <div className="h-8 w-48 animate-pulse rounded bg-[var(--factory-border)]" />
        <div className="h-44 animate-pulse rounded-[14px] border border-[var(--factory-border)] bg-[var(--factory-surface)]" />
        <div className="h-10 w-80 animate-pulse rounded-[12px] bg-[var(--factory-border)]" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="space-y-4">
        <Alert tone="critical">{error ?? "Produto não encontrado"}</Alert>
        <Button href="/app/products" variant="secondary" size="sm">
          ← Voltar aos produtos
        </Button>
      </div>
    );
  }

  return (
    <div className="factory-fade-in space-y-4 lg:space-y-[18px]">
      <ProductDetailHeader product={product} mappings={mappings} />

      <nav
        aria-label="Navegação do produto"
        className="inline-flex max-w-full flex-wrap gap-1 rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)] p-1"
        role="tablist"
      >
        {TABS.map((item) => {
          const Icon = item.icon;
          const active = item.id === tab;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              data-active={active ? "true" : "false"}
              onClick={() => selectTab(item.id)}
              className="factory-module-tab focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)]"
            >
              <Icon
                className="factory-module-tab__icon"
                strokeWidth={1.75}
                aria-hidden
              />
              {item.label}
            </button>
          );
        })}
      </nav>

      {error ? <Alert tone="critical">{error}</Alert> : null}

      {tab === "ficha" ? (
        <section className="rounded-[14px] border border-dashed border-[var(--factory-border)] bg-[var(--factory-surface)] px-5 py-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--factory-text-muted)]">
            Receita
          </p>
          <h3 className="mt-1 font-display text-[15px] font-bold text-[var(--factory-text-primary)]">
            Ficha técnica
          </h3>
          <p className="mt-2 max-w-2xl text-sm text-[var(--factory-text-secondary)]">
            Aguardando ficha oficial validada pela operação. O Factory OS{" "}
            <strong className="font-semibold text-[var(--factory-text-primary)]">
              não inventa
            </strong>{" "}
            ingredientes nem quantidades industriais.
          </p>
          <p className="mt-3 text-xs text-[var(--factory-text-muted)]">
            Quando existir, a ficha será snapshot por lote — alteração futura da
            receita não muda produção já registrada.
          </p>
        </section>
      ) : null}

      {tab === "processo" ? (
        <section className="space-y-4">
          <div>
            <div className="flex items-center gap-2">
              <Workflow
                className="size-4 text-[var(--factory-brand)]"
                strokeWidth={1.75}
                aria-hidden
              />
              <h3 className="font-display text-[15px] font-bold text-[var(--factory-text-primary)]">
                Processo produtivo
              </h3>
            </div>
            <p className="mt-0.5 text-xs text-[var(--factory-text-secondary)]">
              Sequência de fabricação, tempos padrão e tolerâncias
            </p>
          </div>

          <ProductionRouteSummary
            totalLabel={formatMinutes(totalMinutes)}
            stepCount={routeDraft.length}
            originLabel={
              hasCustomRoute
                ? "Rota personalizada"
                : "Padrão da fábrica"
            }
            originCustom={hasCustomRoute}
          />

          <div className="rounded-[14px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-4 py-5 sm:px-5">
            <ProductionRouteTimeline steps={routeDraft} />
          </div>

          <div className="rounded-[14px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-4 py-5 sm:px-5">
            <h4 className="text-[13px] font-semibold text-[var(--factory-text-primary)]">
              Configuração das etapas
            </h4>
            {saveMessage ? (
              <p className="mt-3 rounded-[10px] border border-[var(--factory-success)]/25 bg-[var(--factory-success-bg)] px-3 py-2 text-sm text-[var(--factory-success)]">
                {saveMessage}
              </p>
            ) : null}

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[28rem] text-left text-sm">
                <thead>
                  <tr className="text-[11px] uppercase tracking-[0.06em] text-[var(--factory-text-muted)]">
                    <th className="pb-2 font-semibold">#</th>
                    <th className="pb-2 font-semibold">Etapa</th>
                    <th className="pb-2 font-semibold">Tempo (min)</th>
                    <th className="pb-2 font-semibold">Tolerância (min)</th>
                  </tr>
                </thead>
                <tbody>
                  {routeDraft.map((step) => (
                    <tr
                      key={step.stepType}
                      className="border-t border-[var(--factory-border)]"
                    >
                      <td className="py-2.5 font-mono text-[12px] tabular-nums text-[var(--factory-text-muted)]">
                        {String(step.sequence).padStart(2, "0")}
                      </td>
                      <td className="py-2.5 font-medium text-[var(--factory-text-primary)]">
                        {stepTypeLabel(step.stepType)}
                      </td>
                      <td className="py-2.5">
                        {canEditRoute ? (
                          <input
                            type="number"
                            min={1}
                            value={step.standardDurationMinutes}
                            onChange={(e) =>
                              updateStep(step.stepType, {
                                standardDurationMinutes:
                                  Number(e.target.value) || 1,
                              })
                            }
                            className="h-9 w-[4.5rem] rounded-[8px] border border-[var(--factory-border)] bg-[var(--factory-background)] px-2 font-mono text-[13px] tabular-nums text-[var(--factory-text-primary)] outline-none focus:border-[var(--factory-brand)]"
                          />
                        ) : (
                          <span className="font-mono tabular-nums text-[var(--factory-text-secondary)]">
                            {step.standardDurationMinutes}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5">
                        {canEditRoute ? (
                          <input
                            type="number"
                            min={0}
                            value={step.lateToleranceMinutes}
                            onChange={(e) =>
                              updateStep(step.stepType, {
                                lateToleranceMinutes:
                                  Number(e.target.value) || 0,
                              })
                            }
                            className="h-9 w-[4.5rem] rounded-[8px] border border-[var(--factory-border)] bg-[var(--factory-background)] px-2 font-mono text-[13px] tabular-nums text-[var(--factory-text-primary)] outline-none focus:border-[var(--factory-brand)]"
                          />
                        ) : (
                          <span className="font-mono tabular-nums text-[var(--factory-text-secondary)]">
                            {step.lateToleranceMinutes}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-5 flex flex-col gap-3 border-t border-[var(--factory-border)] pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="inline-flex max-w-xl items-start gap-2 rounded-[10px] bg-[var(--factory-success-bg)] px-3 py-2.5 text-[12px] leading-snug text-[var(--factory-success)]">
                <Info className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.75} />
                As alterações na rota serão aplicadas aos novos lotes. Lotes já
                liberados preservam seus parâmetros originais.
              </p>
              {canEditRoute ? (
                <button
                  type="button"
                  disabled={saving || !dirty}
                  onClick={() => void handleSaveRoute()}
                  className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-[8px] bg-[var(--factory-brand-dark)] px-4 text-[13px] font-semibold text-white transition-opacity disabled:opacity-45"
                >
                  <Save className="size-3.5" strokeWidth={1.75} aria-hidden />
                  {saving ? "Salvando…" : "Salvar rota"}
                </button>
              ) : (
                <p className="text-xs text-[var(--factory-text-muted)]">
                  Edição: Admin / Gestor
                </p>
              )}
            </div>
          </div>
        </section>
      ) : null}

      {tab === "historico" ? (
        <section className="rounded-[14px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-5 py-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--factory-text-muted)]">
            Em curso
          </p>
          <h3 className="mt-1 font-display text-[15px] font-bold text-[var(--factory-text-primary)]">
            Lotes ativos deste produto
          </h3>
          {lots.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--factory-text-secondary)]">
              Nenhum lote ativo no momento.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-[var(--factory-border)]">
              {lots.map((lot) => (
                <li key={lot.id}>
                  <Link
                    href={`/app/cockpit/production/lots/${lot.id}`}
                    className="flex items-center justify-between px-1 py-2.5 text-sm transition-colors hover:bg-[var(--factory-header)]"
                  >
                    <span className="font-mono font-semibold tabular-nums text-[var(--factory-brand-dark)]">
                      {lot.lotCode}
                    </span>
                    <span className="text-xs text-[var(--factory-text-secondary)]">
                      {lot.currentStep
                        ? stepTypeLabel(lot.currentStep)
                        : lot.status}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 text-xs text-[var(--factory-text-muted)]">
            Histórico completo de lotes concluídos: use{" "}
            <Link
              href="/app/traceability"
              className="font-medium text-[var(--factory-brand-dark)]"
            >
              Rastreabilidade →
            </Link>
          </p>
        </section>
      ) : null}
    </div>
  );
}
