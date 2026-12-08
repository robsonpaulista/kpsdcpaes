"use client";

import { CircleCheck, ClipboardList, Clock, Factory } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useCountUp } from "@/hooks/useCountUp";
import "./pcp.css";

export type PcpSummary = {
  received: number;
  inProduction: number;
  completed: number;
  pendingValidation: number;
};

type CardDef = {
  key: keyof PcpSummary;
  label: string;
  icon: LucideIcon;
  tone: "brand" | "success" | "warning";
};

const CARDS: ReadonlyArray<CardDef> = [
  { key: "received", label: "Recebidas", icon: ClipboardList, tone: "brand" },
  { key: "inProduction", label: "Em produção", icon: Factory, tone: "brand" },
  { key: "completed", label: "Concluídas", icon: CircleCheck, tone: "success" },
  {
    key: "pendingValidation",
    label: "Aguardando validação",
    icon: Clock,
    tone: "warning",
  },
];

function SummaryCard({
  def,
  value,
  index,
}: {
  def: CardDef;
  value: number;
  index: number;
}) {
  // Só anima quando o valor muda de fato (polling com o mesmo valor não reinicia).
  const animated = useCountUp(value, { durationMs: 500 });
  const Icon = def.icon;
  const highlightWarning = def.key === "pendingValidation" && value > 0;

  return (
    <article
      className={`pcp-card pcp-enter flex min-h-[92px] items-center gap-4 px-4 py-3.5 sm:px-5 ${
        index === 1 ? "pcp-enter-1" : index === 2 ? "pcp-enter-2" : index === 3 ? "pcp-enter-3" : ""
      }`}
    >
      <span
        className="pcp-icon-tile size-12 sm:size-[52px]"
        data-tone={def.tone}
        aria-hidden
      >
        <Icon className="size-6" strokeWidth={1.75} />
      </span>
      <div className="min-w-0">
        <p className="text-[13px] font-semibold leading-tight text-[var(--factory-text-secondary)]">
          {def.label}
        </p>
        <p
          className={`font-display text-[2rem] font-extrabold leading-none tracking-tight tabular-nums ${
            highlightWarning
              ? "text-[var(--factory-warning)]"
              : def.key === "completed" && value > 0
                ? "text-[var(--factory-success)]"
                : "text-[var(--factory-text-primary)]"
          }`}
        >
          {Math.round(animated ?? value).toLocaleString("pt-BR")}
        </p>
      </div>
    </article>
  );
}

export function PcpSummaryCards({ summary }: { summary: PcpSummary }) {
  return (
    <section
      aria-label="Resumo das ordens"
      className="grid grid-cols-2 gap-3 lg:grid-cols-4"
    >
      {CARDS.map((def, i) => (
        <SummaryCard key={def.key} def={def} value={summary[def.key]} index={i} />
      ))}
    </section>
  );
}
