"use client";

import { ChevronDown } from "lucide-react";
import "@/components/pcp/pcp.css";

const MACRO_FLOW: ReadonlyArray<{ label: string; hint: string }> = [
  { label: "ERP / Sistema gestor", hint: "Origem da OP" },
  { label: "PCP", hint: "Importar · validar · liberar" },
  { label: "Lote + QR", hint: "Rota congelada" },
  { label: "Chão de fábrica", hint: "Etapas produtivas" },
  { label: "Qualidade", hint: "Avarias · bloqueios" },
  { label: "Equipamentos", hint: "Planta 3D · paradas" },
  { label: "Cockpit", hint: "Acompanhamento" },
  { label: "Rastreabilidade", hint: "Passaporte do lote" },
];

const FLOOR_STAGES: ReadonlyArray<string> = [
  "Pesagem",
  "Amassamento",
  "Modelagem",
  "Embandejamento",
  "Fermentação",
  "Forneamento",
  "Resfriamento",
  "Embalagem",
];

/**
 * Fluxograma conceitual do Factory OS — visão do processo ponta a ponta
 * e das etapas do chão (sem inventar regra de negócio).
 */
export function FactoryDemoFlowchart() {
  return (
    <div
      aria-label="Fluxograma dos processos do Factory OS"
      className="mt-4 space-y-4"
    >
      <section className="rounded-[14px] border border-[var(--factory-border)] bg-[var(--factory-background)] px-3 py-4 sm:px-4">
        <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--factory-text-muted)]">
          Fluxo operacional
        </p>
        <ol className="flex flex-col items-stretch gap-0">
          {MACRO_FLOW.map((node, index) => {
            const last = index === MACRO_FLOW.length - 1;
            return (
              <li key={node.label} className="flex flex-col items-center">
                <div
                  className={`w-full rounded-[12px] border px-3.5 py-2.5 text-center ${
                    index === 0
                      ? "border-[color-mix(in_srgb,var(--factory-brand)_45%,var(--factory-border))] bg-[var(--factory-brand-surface)]"
                      : "border-[var(--factory-border)] bg-[var(--factory-surface)]"
                  }`}
                >
                  <p className="text-[13px] font-semibold text-[var(--factory-text-primary)]">
                    {node.label}
                  </p>
                  <p className="text-[11px] text-[var(--factory-text-secondary)]">
                    {node.hint}
                  </p>
                </div>
                {!last ? (
                  <span
                    className="flex flex-col items-center py-1 text-[var(--factory-brand)]"
                    aria-hidden
                  >
                    <span className="h-2 w-px bg-[var(--factory-brand)]" />
                    <ChevronDown className="size-3.5" strokeWidth={2.5} />
                  </span>
                ) : null}
              </li>
            );
          })}
        </ol>
      </section>

      <section className="rounded-[14px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-3 py-4 sm:px-4">
        <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--factory-text-muted)]">
          Etapas no chão de fábrica
        </p>
        <ol className="flex flex-wrap items-center gap-x-1 gap-y-2">
          {FLOOR_STAGES.map((stage, index) => (
            <li key={stage} className="flex items-center gap-1">
              <span className="rounded-full bg-[var(--factory-neutral-bg)] px-2.5 py-1 text-[11px] font-semibold text-[var(--factory-text-primary)]">
                {stage}
              </span>
              {index < FLOOR_STAGES.length - 1 ? (
                <span
                  className="text-[11px] font-bold text-[var(--factory-brand)]"
                  aria-hidden
                >
                  →
                </span>
              ) : null}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
