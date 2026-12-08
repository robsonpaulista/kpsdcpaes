"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { MOCK_SOURCE_SYSTEM } from "@/integrations/production-orders/fixtures/mock-orders";
import { getProductionOrderSourceKind } from "@/integrations/production-orders/production-order-source";
import { useFactoryLiveReload } from "@/hooks/useFactoryLiveReload";
import { getFirestoreDb, isFirebaseConfigured } from "@/lib/firebase/client";
import { formatDateTimeBr } from "@/lib/format/date";
import { getIntegrationState } from "@/repositories/integration.repository";

function resolveSourceSystem(): string {
  return getProductionOrderSourceKind() === "mock"
    ? MOCK_SOURCE_SYSTEM
    : "ERP_DC_PAES";
}

/**
 * Última sincronização do sistema gestor — compacto na topbar.
 */
export function FactorySyncStamp() {
  const [lastSyncAt, setLastSyncAt] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    try {
      if (!isFirebaseConfigured()) {
        setLastSyncAt(null);
        return;
      }
      const state = await getIntegrationState(
        getFirestoreDb(),
        resolveSourceSystem(),
      );
      setLastSyncAt(
        state?.lastSuccessfulSyncAt ?? state?.lastAttemptAt ?? null,
      );
    } catch {
      setLastSyncAt(null);
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useFactoryLiveReload(load);

  if (!loaded) return null;

  return (
    <Link
      href="/app/settings/integrations/dev"
      className="hidden max-w-[14rem] items-center gap-1.5 rounded-[10px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-2.5 py-1 text-[11px] text-[var(--factory-text-secondary)] transition-colors duration-150 hover:bg-[var(--factory-neutral-bg)] hover:text-[var(--factory-text-primary)] sm:inline-flex"
      title="Ver integração · sistema gestor"
    >
      <RefreshCw className="size-3 shrink-0" strokeWidth={1.75} aria-hidden />
      <span className="min-w-0 truncate">
        <span className="text-[var(--factory-text-muted)]">Sync </span>
        <span className="font-medium tabular-nums text-[var(--factory-text-primary)]">
          {lastSyncAt ? formatDateTimeBr(lastSyncAt) : "—"}
        </span>
      </span>
    </Link>
  );
}
