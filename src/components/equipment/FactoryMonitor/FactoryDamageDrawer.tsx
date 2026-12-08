"use client";

import { useEffect } from "react";
import Link from "next/link";
import { PackageX, X } from "lucide-react";
import { Button } from "@/components/ui";
import type { FactoryDamageSummary } from "./factory.types";

export function FactoryDamageDrawer({
  open,
  summary,
  onClose,
}: {
  open: boolean;
  summary: FactoryDamageSummary;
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
    <div
      className="fixed inset-0 z-50 flex items-center justify-end p-3 sm:p-5"
      role="dialog"
      aria-modal
    >
      <button
        type="button"
        className="absolute inset-0 bg-[var(--factory-text-primary)]/20"
        aria-label="Fechar"
        onClick={onClose}
      />
      <aside className="relative flex max-h-[min(82dvh,420px)] w-full max-w-[360px] flex-col overflow-hidden rounded-[16px] border border-[var(--factory-border)] bg-[var(--factory-surface)] shadow-[-8px_0_32px_rgba(41,37,31,0.14)]">
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-[var(--factory-border)] px-4 py-3">
          <div className="flex items-start gap-3">
            <span className="inline-flex size-9 items-center justify-center rounded-[10px] bg-[var(--factory-warning-bg)] text-[var(--factory-warning)]">
              <PackageX className="size-4.5" strokeWidth={1.75} />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--factory-text-primary)]">
                Avaria
              </h2>
              <p className="mt-0.5 text-[12px] text-[var(--factory-text-secondary)]">
                Perdas apontadas hoje no chão de fábrica
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-[10px] text-[var(--factory-text-secondary)] hover:bg-[var(--factory-neutral-bg)]"
            aria-label="Fechar painel"
          >
            <X className="size-4" strokeWidth={1.75} />
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-4 py-3">
          <Metric
            label="Quantidade perdida hoje"
            value={`${summary.lossToday.toLocaleString("pt-BR")} un.`}
            tone="warning"
          />
          <Metric
            label="Apontamentos com perda"
            value={String(summary.lossEventsToday)}
          />
          <Metric
            label="Principal motivo"
            value={summary.topReason ?? "—"}
            small
          />
        </div>

        <footer className="flex shrink-0 flex-col gap-2 border-t border-[var(--factory-border)] px-4 py-3">
          <Button href="/app/quality/losses" size="sm" className="w-full">
            Ver perdas de qualidade
          </Button>
          <Link
            href="/app/cockpit/production/overview"
            className="text-center text-[12px] font-medium text-[var(--factory-brand-dark)] hover:underline"
          >
            Rendimento e perdas →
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
  small,
}: {
  label: string;
  value: string;
  tone?: "warning";
  small?: boolean;
}) {
  return (
    <div className="rounded-[12px] border border-[var(--factory-border)] px-3 py-2.5">
      <p className="text-[11px] text-[var(--factory-text-muted)]">{label}</p>
      <p
        className={`mt-0.5 font-display font-extrabold tabular-nums ${
          small ? "text-[15px]" : "text-xl"
        } ${
          tone === "warning"
            ? "text-[var(--factory-warning)]"
            : "text-[var(--factory-text-primary)]"
        }`}
      >
        {value}
      </p>
    </div>
  );
}
