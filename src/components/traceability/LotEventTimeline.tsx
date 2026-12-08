"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { stepTypeLabel } from "@/domain/production/process-route";
import { productionEventLabel } from "@/lib/labels/production-events";
import type { Equipment } from "@/types/equipment";
import type { ProductionEvent } from "@/types/production";
import { equipmentLabel, formatShortDateTime, stationLabel } from "./passport-format";
import "@/components/pcp/pcp.css";

const COLLAPSED = 8;

/** Linha do tempo cronológica dos eventos registrados (nenhum é criado). */
export function LotEventTimeline({
  events,
  equipmentById,
}: {
  events: ProductionEvent[];
  equipmentById: Record<string, Equipment>;
}) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? events : events.slice(0, COLLAPSED);

  return (
    <section aria-label="Histórico de eventos" className="pcp-card p-4 sm:p-5">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-display text-[1.05rem] font-bold tracking-tight text-[var(--factory-text-primary)]">
          Histórico de eventos
        </h2>
        {events.length > 0 ? (
          <span className="text-[12px] text-[var(--factory-text-muted)]">
            {events.length} evento{events.length === 1 ? "" : "s"}
          </span>
        ) : null}
      </div>

      {events.length === 0 ? (
        <p className="mt-3 text-[13px] text-[var(--factory-text-secondary)]">
          Sem eventos registrados ainda.
        </p>
      ) : (
        <ol className="mt-4">
          {visible.map((event, index) => {
            const meta = [
              event.stepType ? stepTypeLabel(event.stepType) : null,
              event.operatorId ? `Operador ${event.operatorId}` : null,
              stationLabel(event.stationId),
              equipmentLabel(event.equipmentId, equipmentById),
            ].filter(Boolean);
            const last = index === visible.length - 1;
            return (
              <li key={event.id} className="relative flex gap-3 pb-3.5 last:pb-0">
                {!last ? (
                  <span
                    aria-hidden
                    className="absolute left-[calc(5.75rem+4.5px)] top-3 bottom-0 w-px bg-[var(--factory-border)]"
                  />
                ) : null}
                <time
                  dateTime={event.occurredAt}
                  className="w-[5rem] shrink-0 pt-px text-[12px] tabular-nums text-[var(--factory-text-muted)]"
                >
                  {formatShortDateTime(event.occurredAt)}
                </time>
                <span
                  aria-hidden
                  className="relative z-[1] mt-1 size-2.5 shrink-0 rounded-full border-2 border-[var(--factory-surface)] bg-[var(--factory-brand)] ring-1 ring-[color-mix(in_srgb,var(--factory-brand)_35%,transparent)]"
                />
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-[var(--factory-text-primary)]">
                    {productionEventLabel(event)}
                  </p>
                  {meta.length > 0 ? (
                    <p className="text-[12px] text-[var(--factory-text-secondary)]">
                      {meta.join(" · ")}
                    </p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {events.length > COLLAPSED ? (
        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          aria-expanded={showAll}
          className="mt-3 inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--factory-brand-dark)] underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)]"
        >
          {showAll ? "Mostrar menos" : `Ver todos os ${events.length} eventos`}
          <ChevronDown
            className={`size-4 transition-transform duration-200 ${showAll ? "rotate-180" : ""}`}
            strokeWidth={2}
            aria-hidden
          />
        </button>
      ) : null}
    </section>
  );
}
