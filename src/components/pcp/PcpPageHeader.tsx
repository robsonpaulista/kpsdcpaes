"use client";

import { RefreshCw } from "lucide-react";
import "./pcp.css";

/**
 * Cabeçalho interno do módulo PCP.
 * A última sincronização já aparece no cabeçalho global — não é duplicada aqui.
 */
export function PcpPageHeader({
  syncing,
  canSync,
  onSync,
}: {
  syncing: boolean;
  /** Perfil com permissão de sincronizar a integração. */
  canSync: boolean;
  onSync: () => void;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--factory-brand-dark)]">
          PCP
        </p>
        <h1 className="font-display text-[1.6rem] font-extrabold leading-tight tracking-tight text-[var(--factory-text-primary)] sm:text-[1.9rem]">
          Programação de produção
        </h1>
        <p className="mt-0.5 text-sm text-[var(--factory-text-secondary)]">
          Planejamento e controle de ordens
        </p>
      </div>

      <button
        type="button"
        onClick={onSync}
        disabled={syncing || !canSync}
        aria-busy={syncing}
        title={
          canSync
            ? "Importar OPs do sistema gestor"
            : "Seu perfil não tem permissão para sincronizar a integração"
        }
        className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-4 text-sm font-semibold text-[var(--factory-text-primary)] shadow-[0_1px_2px_rgb(0_0_0/0.05)] transition-[background-color,border-color,color] duration-150 hover:border-[var(--factory-brand)] hover:bg-[var(--factory-brand-surface)] hover:text-[var(--factory-brand-dark)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:border-[var(--factory-border)] disabled:hover:bg-[var(--factory-surface)] disabled:hover:text-[var(--factory-text-primary)]"
      >
        <RefreshCw
          className={`size-4 ${syncing ? "pcp-spin" : ""}`}
          strokeWidth={2}
          aria-hidden
        />
        {syncing ? "Sincronizando…" : "Sincronizar OPs"}
      </button>
    </header>
  );
}
