"use client";

import { ChevronDown, ExternalLink, Wrench } from "lucide-react";
import Link from "next/link";
import { useFactoryRole } from "@/hooks/useFactoryRole";
import "@/components/pcp/pcp.css";

const linkClass =
  "inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-3 text-[13px] font-semibold text-[var(--factory-text-primary)] transition-colors hover:border-[var(--factory-brand)] hover:bg-[var(--factory-brand-surface)] hover:text-[var(--factory-brand-dark)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)]";

/**
 * Ferramentas de apoio — área secundária, recolhida por padrão. Cada atalho
 * só aparece para quem tem a permissão da rota de destino.
 */
export function QualityTools() {
  const { can } = useFactoryRole();
  const canSettings = can("viewSettings");
  const canFloor = can("executeFloor");

  if (!canSettings && !canFloor) return null;

  return (
    <details className="pcp-card group">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-3.5 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--factory-brand)] [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2.5 text-[14px] font-semibold text-[var(--factory-text-primary)]">
          <Wrench
            className="size-4 text-[var(--factory-text-muted)]"
            strokeWidth={1.75}
            aria-hidden
          />
          Ferramentas de apoio
        </span>
        <ChevronDown
          className="size-4 text-[var(--factory-text-muted)] transition-transform duration-150 group-open:rotate-180"
          strokeWidth={2}
          aria-hidden
        />
      </summary>
      <div className="space-y-4 border-t border-[var(--factory-border)] px-5 py-4">
        <div className="flex flex-wrap gap-2">
          {canSettings ? (
            <Link href="/app/settings/loss-reasons" className={linkClass}>
              Motivos de perda
            </Link>
          ) : null}
          {canSettings ? (
            <Link href="/app/settings/qa" className={linkClass}>
              QA
            </Link>
          ) : null}
          {canFloor ? (
            <Link href="/app/floor" className={linkClass}>
              Chão de fábrica
              <ExternalLink className="size-3.5" strokeWidth={1.75} aria-hidden />
            </Link>
          ) : null}
        </div>
        {canFloor ? (
          <p className="text-[13px] text-[var(--factory-text-secondary)]">
            <span className="font-semibold text-[var(--factory-text-primary)]">
              QA · caso de borda:
            </span>{" "}
            no chão de fábrica, finalize uma etapa com perda e motivo. O apontamento
            aparece na fila de análises; em seguida registre a ocorrência.
          </p>
        ) : null}
      </div>
    </details>
  );
}
