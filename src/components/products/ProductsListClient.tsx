"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Box, MoreVertical } from "lucide-react";
import { ProductCard } from "@/components/products/ProductCard";
import { ProductCatalogSummary } from "@/components/products/ProductCatalogSummary";
import {
  ProductCatalogToolbar,
  type ProductCatalogView,
  type ProductStatusFilter,
} from "@/components/products/ProductCatalogToolbar";
import { ProductTable } from "@/components/products/ProductTable";
import { Alert, EmptyState, Button } from "@/components/ui";
import { useCockpitPageTitle } from "@/hooks/useCockpitPageTitle";
import { useFactoryLiveReload } from "@/hooks/useFactoryLiveReload";
import { useFactoryRole } from "@/hooks/useFactoryRole";
import { getFirestoreDb, isFirebaseConfigured } from "@/lib/firebase/client";
import {
  listProducts,
  seedMockFactoryProducts,
} from "@/repositories/products.repository";
import type { Product } from "@/types/production";

const VIEW_KEY = "dc_products_catalog_view";

function readViewPreference(): ProductCatalogView {
  try {
    const raw = window.localStorage.getItem(VIEW_KEY);
    if (raw === "list" || raw === "grid") return raw;
  } catch {
    /* ignore */
  }
  return "grid";
}

function matchesQuery(product: Product, raw: string): boolean {
  const q = raw.trim().toLowerCase();
  if (!q) return true;
  return (
    product.name.toLowerCase().includes(q) ||
    product.code.toLowerCase().includes(q) ||
    (product.externalProductCode?.toLowerCase().includes(q) ?? false)
  );
}

export function ProductsListClient() {
  useCockpitPageTitle("Produtos");
  const { can } = useFactoryRole();
  const canSeed = can("manageCatalog");
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [status, setStatus] = useState<ProductStatusFilter>("all");
  const [view, setView] = useState<ProductCatalogView>("grid");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setView(readViewPreference());
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => setDebouncedQuery(query), 200);
    return () => window.clearTimeout(id);
  }, [query]);

  const load = useCallback(async (opts?: { silent?: boolean }) => {
    if (!opts?.silent) setLoading(true);
    setError(null);
    try {
      if (!isFirebaseConfigured()) throw new Error("Firebase não configurado.");
      const list = await listProducts(getFirestoreDb());
      list.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
      setItems(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao carregar");
      if (!opts?.silent) setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useFactoryLiveReload(load);

  const counts = useMemo(() => {
    const active = items.filter((p) => p.active).length;
    const inactive = items.length - active;
    const withErp = items.filter((p) => Boolean(p.externalProductCode)).length;
    return { total: items.length, active, inactive, withErp };
  }, [items]);

  const visible = useMemo(() => {
    return items.filter((product) => {
      if (status === "active" && !product.active) return false;
      if (status === "inactive" && product.active) return false;
      return matchesQuery(product, debouncedQuery);
    });
  }, [items, status, debouncedQuery]);

  function changeView(next: ProductCatalogView) {
    setView(next);
    try {
      window.localStorage.setItem(VIEW_KEY, next);
    } catch {
      /* ignore */
    }
  }

  async function handleSeed() {
    setBusy(true);
    setMessage(null);
    setError(null);
    setMenuOpen(false);
    try {
      const seeded = await seedMockFactoryProducts(getFirestoreDb());
      setMessage(
        `${seeded.length} produto(s) DC Pães garantidos no catálogo (com imagem).`,
      );
      await load({ silent: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao semear");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="factory-fade-in space-y-4 lg:space-y-[18px]">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Box
              className="size-4 text-[var(--factory-brand)]"
              strokeWidth={1.75}
              aria-hidden
            />
            <h2 className="font-display text-[15px] font-bold tracking-tight text-[var(--factory-text-primary)]">
              Catálogo industrial
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-[var(--factory-text-secondary)]">
            Produtos e especificações de fabricação
          </p>
        </div>

        {canSeed ? (
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="inline-flex size-9 items-center justify-center rounded-[10px] border border-[var(--factory-border)] bg-[var(--factory-surface)] text-[var(--factory-text-secondary)] transition-colors hover:bg-[var(--factory-neutral-bg)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)]"
              aria-label="Ações administrativas"
              aria-expanded={menuOpen}
            >
              <MoreVertical className="size-4" strokeWidth={1.75} />
            </button>
            {menuOpen ? (
              <>
                <button
                  type="button"
                  className="fixed inset-0 z-10 cursor-default"
                  aria-label="Fechar menu"
                  onClick={() => setMenuOpen(false)}
                />
                <div className="absolute right-0 z-20 mt-1.5 min-w-[220px] rounded-[10px] border border-[var(--factory-border)] bg-[var(--factory-surface)] p-1 shadow-sm">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleSeed()}
                    className="w-full rounded-[8px] px-3 py-2 text-left text-[13px] font-medium text-[var(--factory-text-primary)] transition-colors hover:bg-[var(--factory-neutral-bg)] disabled:opacity-50"
                  >
                    {busy ? "Semeando…" : "Semear catálogo DC Pães"}
                  </button>
                </div>
              </>
            ) : null}
          </div>
        ) : null}
      </div>

      {!loading ? <ProductCatalogSummary counts={counts} /> : null}

      <ProductCatalogToolbar
        query={query}
        status={status}
        view={view}
        resultCount={visible.length}
        onQueryChange={setQuery}
        onStatusChange={setStatus}
        onViewChange={changeView}
      />

      {message ? <Alert tone="good">{message}</Alert> : null}
      {error ? <Alert tone="critical">{error}</Alert> : null}

      {loading ? (
        <div className="factory-products-container" aria-busy="true">
          <div className="factory-product-grid">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-[120px] animate-pulse rounded-[12px] border border-[var(--factory-border)] bg-[var(--factory-surface)]"
              />
            ))}
          </div>
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          title="Nenhum produto"
          detail="Semeie o catálogo DC Pães ou mapeie produtos no PCP."
          action={
            canSeed ? (
              <Button disabled={busy} onClick={() => void handleSeed()}>
                Semear catálogo DC Pães
              </Button>
            ) : (
              <Button href="/app/pcp">Ir ao PCP →</Button>
            )
          }
        />
      ) : visible.length === 0 ? (
        <EmptyState
          title="Nenhum resultado"
          detail="Ajuste a pesquisa ou o filtro de status."
        />
      ) : view === "grid" ? (
        <div className="factory-products-container">
          <div className="factory-product-grid">
            {visible.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      ) : (
        <ProductTable products={visible} />
      )}
    </div>
  );
}
