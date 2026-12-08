"use client";

import { useEffect } from "react";
import Link from "next/link";
import { PackageCheck, X } from "lucide-react";
import { Button } from "@/components/ui";
import type { FactoryOutputSummary } from "./factory.types";

export function FactoryOutputDrawer({
  open,
  summary,
  onClose,
}: {
  open: boolean;
  summary: FactoryOutputSummary;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal>
      <button
        type="button"
        className="absolute inset-0 bg-[var(--factory-text-primary)]/25"
        aria-label="Fechar"
        onClick={onClose}
      />
      <aside className="relative flex h-full w-full max-w-md flex-col border-l border-[var(--factory-border)] bg-[var(--factory-surface)] shadow-[-12px_0_40px_rgba(41,37,31,0.12)]">
        <header className="flex items-start justify-between gap-3 border-b border-[var(--factory-border)] px-5 py-4">
          <div className="flex items-start gap-3">
            <span className="inline-flex size-10 items-center justify-center rounded-[12px] bg-[var(--factory-success-bg)] text-[var(--factory-success)]">
              <PackageCheck className="size-5" strokeWidth={1.75} />
            </span>
            <div>
              <h2 className="font-display text-xl font-bold text-[var(--factory-text-primary)]">
                Produção finalizada
              </h2>
              <p className="mt-0.5 text-[12px] text-[var(--factory-text-secondary)]">
                Resultado do dia · não representa estoque físico
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex size-9 items-center justify-center rounded-[10px] text-[var(--factory-text-secondary)] hover:bg-[var(--factory-neutral-bg)]"
            aria-label="Fechar painel"
          >
            <X className="size-4" strokeWidth={1.75} />
          </button>
        </header>

        <div className="space-y-3 px-5 py-4">
          <Metric
            label="Produzido hoje"
            value={`${summary.producedToday.toLocaleString("pt-BR")} un.`}
            tone="success"
          />
          <Metric
            label="Lotes concluídos hoje"
            value={String(summary.completedLotsToday)}
          />
          <Metric
            label="Produções concluídas hoje"
            value={String(summary.completedOrdersToday)}
          />
        </div>

        <footer className="mt-auto space-y-2 border-t border-[var(--factory-border)] px-5 py-4">
          <Button href="/app/cockpit/production/lots" size="sm" className="w-full">
            Ver lotes
          </Button>
          <Button
            href="/app/cockpit/production"
            variant="secondary"
            size="sm"
            className="w-full"
          >
            Ver produções
          </Button>
          <Button
            href="/app/products"
            variant="secondary"
            size="sm"
            className="w-full"
          >
            Produtos e fichas técnicas
          </Button>
          <Button
            href="/app/cockpit/production/overview"
            variant="secondary"
            size="sm"
            className="w-full"
          >
            Rendimento e perdas
          </Button>
          <Link
            href="/app/quality/losses"
            className="block text-center text-[12px] font-medium text-[var(--factory-brand-dark)] hover:underline"
          >
            Ir para perdas de qualidade →
          </Link>
        </footer>
      </aside>
    </div>
  );
}

function Metric({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "success";
}) {
  return (
    <div className="rounded-[12px] border border-[var(--factory-border)] px-3.5 py-3">
      <p className="text-[11px] text-[var(--factory-text-muted)]">{label}</p>
      <p
        className={`mt-1 font-display text-2xl font-extrabold tabular-nums ${
          tone === "success"
            ? "text-[var(--factory-success)]"
            : "text-[var(--factory-text-primary)]"
        }`}
      >
        {value}
      </p>
    </div>
  );
}
