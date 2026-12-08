"use client";

import { ChevronRight, ClipboardList, ClipboardPen, ShieldAlert } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useCountUp } from "@/hooks/useCountUp";
import type { QualityQueue } from "./quality-model";
import "@/components/pcp/pcp.css";
import "./quality.css";

type Tone = "brand" | "warning" | "danger" | "neutral";

type CardDef = {
  queue: Exclude<QualityQueue, "historico">;
  label: string;
  detail: string;
  icon: LucideIcon;
};

const CARDS: ReadonlyArray<CardDef> = [
  {
    queue: "analise",
    label: "Aguardando análise",
    detail: "Apontamentos da produção",
    icon: ClipboardPen,
  },
  {
    queue: "ocorrencias",
    label: "Ocorrências abertas",
    detail: "Em tratamento",
    icon: ClipboardList,
  },
  {
    queue: "bloqueados",
    label: "Lotes bloqueados",
    detail: "Aguardando resolução",
    icon: ShieldAlert,
  },
];

function toneFor(queue: CardDef["queue"], value: number): Tone {
  if (queue === "analise") return value > 0 ? "warning" : "neutral";
  if (queue === "ocorrencias") return value > 0 ? "brand" : "neutral";
  // Zero bloqueios: tratamento neutro, sem sugerir situação crítica.
  return value > 0 ? "danger" : "neutral";
}

function SummaryCard({
  def,
  value,
  loading,
  selected,
  onSelect,
}: {
  def: CardDef;
  value: number;
  loading: boolean;
  selected: boolean;
  onSelect: (queue: QualityQueue) => void;
}) {
  // Anima apenas quando o valor muda de fato.
  const animated = useCountUp(value, { durationMs: 450 });
  const Icon = def.icon;
  const tone = toneFor(def.queue, value);
  const blockedAlert = def.queue === "bloqueados" && value > 0;

  return (
    <button
      type="button"
      onClick={() => onSelect(def.queue)}
      aria-pressed={selected}
      aria-label={`${def.label}: ${value}. Abrir fila.`}
      className={`quality-summary pcp-card pcp-enter group flex min-h-[104px] w-full items-center gap-4 px-4 py-4 text-left sm:px-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)] ${
        selected
          ? "!border-[color-mix(in_srgb,var(--factory-brand)_65%,var(--factory-border))] ring-1 ring-[color-mix(in_srgb,var(--factory-brand)_40%,transparent)]"
          : "hover:!border-[color-mix(in_srgb,var(--factory-brand)_40%,var(--factory-border))]"
      }`}
    >
      <span
        className="pcp-icon-tile size-[52px] sm:size-14"
        data-tone={tone}
        aria-hidden
      >
        <Icon className="size-7" strokeWidth={1.6} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold leading-tight text-[var(--factory-text-secondary)]">
          {def.label}
        </span>
        <span
          className={`block font-display text-[2.15rem] font-extrabold leading-none tracking-tight tabular-nums ${
            blockedAlert
              ? "text-[var(--factory-danger)]"
              : "text-[var(--factory-text-primary)]"
          }`}
        >
          {loading ? "…" : Math.round(animated ?? value).toLocaleString("pt-BR")}
        </span>
        <span className="mt-1 block text-[12px] text-[var(--factory-text-muted)]">
          {def.detail}
        </span>
      </span>
      <ChevronRight
        className="size-4 shrink-0 text-[var(--factory-text-muted)] transition-transform duration-150 group-hover:translate-x-0.5"
        strokeWidth={2}
        aria-hidden
      />
    </button>
  );
}

export function QualitySummaryCards({
  counts,
  loading,
  selected,
  onSelect,
}: {
  counts: Record<CardDef["queue"], number>;
  loading: boolean;
  selected: QualityQueue;
  onSelect: (queue: QualityQueue) => void;
}) {
  return (
    <section
      aria-label="Indicadores da qualidade"
      className="grid grid-cols-1 gap-3 sm:grid-cols-3"
    >
      {CARDS.map((def) => (
        <SummaryCard
          key={def.queue}
          def={def}
          value={counts[def.queue]}
          loading={loading}
          selected={selected === def.queue}
          onSelect={onSelect}
        />
      ))}
    </section>
  );
}
