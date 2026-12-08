"use client";

import { useEffect, useState } from "react";
import {
  formatDurationClock,
  remainingMs,
} from "@/lib/labels/timing";
import type { FactoryEquipmentRun } from "./factory.types";

function formatClockHm(iso: string | null | undefined): string {
  if (!iso) return "—";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export type FactoryRunTimingInfo = {
  elapsedLine: string | null;
  remainingLine: string | null;
  remainingHint: string;
  remainingTone: string;
  startedHm: string;
  expectedHm: string;
};

export function useFactoryRunTiming(
  run: FactoryEquipmentRun | null | undefined,
): FactoryRunTimingInfo {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!run?.startedAt) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [run?.startedAt]);

  void tick;

  let elapsedLine: string | null = null;
  if (run?.startedAt) {
    const elapsed = Date.now() - new Date(run.startedAt).getTime();
    elapsedLine = formatDurationClock(Math.max(0, elapsed));
  }

  let remainingLine: string | null = null;
  let remainingHint = "Tempo restante";
  let remainingTone = "text-[var(--factory-text-primary)]";
  if (run?.expectedFinishAt) {
    const left = remainingMs(run.expectedFinishAt);
    if (left >= 0) {
      remainingLine = formatDurationClock(left);
      if (run.timing === "ATTENTION") {
        remainingTone = "text-[var(--factory-warning)]";
      }
    } else {
      remainingLine = `+${formatDurationClock(-left)}`;
      remainingTone = "text-[var(--factory-danger)]";
      remainingHint = "Tempo excedido";
    }
  }

  return {
    elapsedLine,
    remainingLine,
    remainingHint,
    remainingTone,
    startedHm: formatClockHm(run?.startedAt),
    expectedHm: formatClockHm(run?.expectedFinishAt),
  };
}

export function FactoryRunTimingDisplay({
  timing,
  compact = false,
}: {
  timing: FactoryRunTimingInfo;
  compact?: boolean;
}) {
  if (!timing.elapsedLine && !timing.remainingLine) return null;

  const clockClass = compact
    ? "font-mono text-[15px] font-bold tabular-nums"
    : "font-mono text-xl font-bold tabular-nums";

  const overdue = timing.remainingHint === "Tempo excedido";

  return (
    <div className={compact ? "space-y-1.5" : "space-y-2"}>
      <div className={`grid grid-cols-3 ${compact ? "gap-1.5" : "gap-2"}`}>
        <div>
          <p className="text-[10px] text-[var(--factory-text-muted)]">Iniciou</p>
          <p
            className={`${compact ? "text-[12px]" : "text-[13px]"} font-mono font-bold tabular-nums text-[var(--factory-text-primary)]`}
          >
            {timing.startedHm}
          </p>
        </div>
        <div>
          <p className="text-[10px] text-[var(--factory-text-muted)]">Previsão</p>
          <p
            className={`${compact ? "text-[12px]" : "text-[13px]"} font-mono font-bold tabular-nums ${
              overdue
                ? "text-[var(--factory-danger)]"
                : "text-[var(--factory-text-primary)]"
            }`}
          >
            {timing.expectedHm}
          </p>
        </div>
        <div>
          <p className="text-[10px] text-[var(--factory-text-muted)]">Decorrido</p>
          <p
            className={`${clockClass} text-[var(--factory-text-primary)]`}
          >
            {timing.elapsedLine ?? "—"}
          </p>
        </div>
      </div>
      {timing.remainingLine ? (
        <p className={`text-[11px] tabular-nums ${timing.remainingTone}`}>
          {timing.remainingHint}: {timing.remainingLine}
        </p>
      ) : null}
    </div>
  );
}

/** Bloco completo: decorrido + restante + início/previsão (drawer / lista / popover). */
export function FactoryRunTimingBlock({
  run,
  compact = false,
}: {
  run: FactoryEquipmentRun;
  compact?: boolean;
}) {
  const timing = useFactoryRunTiming(run);
  return <FactoryRunTimingDisplay timing={timing} compact={compact} />;
}
