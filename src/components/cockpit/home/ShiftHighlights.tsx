"use client";

import { BarChart3, CheckCircle2, CircleCheck, Gauge, ShieldCheck } from "lucide-react";
import type { DashboardHighlight } from "@/domain/cockpit/dashboard-types";
import { severityTextClass } from "@/lib/severity/getSeverity";

function HighlightIcon({ id }: { id: string }) {
  const cls = "size-3.5 shrink-0";
  if (id === "no-risk") return <ShieldCheck className={cls} strokeWidth={1.75} />;
  if (id === "equip") return <Gauge className={cls} strokeWidth={1.75} />;
  if (id === "clear") return <CircleCheck className={cls} strokeWidth={1.75} />;
  return <CheckCircle2 className={cls} strokeWidth={1.75} />;
}

function SemiGauge({ percent }: { percent: number }) {
  const clamped = Math.max(0, Math.min(100, percent));
  const r = 18;
  const c = Math.PI * r;
  const offset = c - (clamped / 100) * c;

  return (
    <svg
      viewBox="0 0 48 28"
      className="size-12 shrink-0"
      aria-hidden
    >
      <path
        d="M6 24 A18 18 0 0 1 42 24"
        fill="none"
        stroke="var(--factory-border)"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M6 24 A18 18 0 0 1 42 24"
        fill="none"
        stroke="var(--factory-success)"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={offset}
      />
    </svg>
  );
}

function parsePercent(value: string): number | null {
  const match = value.replace(",", ".").match(/(-?\d+(?:\.\d+)?)\s*%/);
  if (!match) return null;
  return Number(match[1]);
}

export function ShiftHighlights({
  highlights,
}: {
  highlights: DashboardHighlight[];
}) {
  if (highlights.length === 0) return null;

  const equipHighlight =
    highlights.find((h) => h.id === "equip") ?? highlights[0]!;
  const equipPercent = parsePercent(equipHighlight.value);
  const positive = equipHighlight.tone === "good";

  return (
    <section aria-label="Destaques do turno" className="factory-fade-in">
      <div
        className={`flex flex-col gap-4 rounded-[14px] border px-5 py-4 sm:flex-row sm:items-center sm:justify-between ${
          positive
            ? "border-[color-mix(in_srgb,var(--factory-success)_25%,var(--factory-border))] bg-[var(--factory-success-bg)]"
            : "border-[var(--factory-border)] bg-[var(--factory-surface)]"
        }`}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <BarChart3
              className="size-4 text-[var(--factory-brand)]"
              strokeWidth={1.75}
              aria-hidden
            />
            <h2 className="font-display text-[15px] font-bold tracking-tight text-[var(--factory-text-primary)]">
              Destaques do turno
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-[var(--factory-text-secondary)]">
            O que está sob controle agora
          </p>

          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
            {highlights.map((item) => (
              <li key={item.id} className="flex items-center gap-2">
                <span className={severityTextClass(item.tone)}>
                  <HighlightIcon id={item.id} />
                </span>
                <span className="font-mono text-sm font-semibold tabular-nums tracking-tight text-[var(--factory-text-primary)]">
                  {item.value}
                </span>
                <span className="text-[11px] text-[var(--factory-text-secondary)]">
                  {item.label}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {equipPercent != null ? (
          <div className="flex shrink-0 items-center gap-3 self-end sm:self-auto">
            <SemiGauge percent={equipPercent} />
            <div className="text-right">
              <p
                className={`font-display text-3xl font-extrabold leading-none tabular-nums ${severityTextClass(equipHighlight.tone)}`}
              >
                {equipHighlight.value}
              </p>
              <p className="mt-1 text-[11px] text-[var(--factory-text-secondary)]">
                Equipamentos operacionais
              </p>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
