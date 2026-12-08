"use client";

import { useState } from "react";
import { AlertTriangle, Wrench } from "lucide-react";
import { isMaintenanceOverdue } from "@/lib/labels/maintenance";
import type { FactoryLayoutNode } from "./factory.types";
import type {
  FactoryMarkerVisual,
  FactoryMonitorEquipment,
} from "./factory.types";
import { markerStatusLabel } from "./factory-status";
import { useFactoryRunTiming } from "./FactoryRunTiming";
import "./factory-marker-glass.css";

function resolveGlassTone(
  visual: FactoryMarkerVisual | "unknown",
  late: boolean,
): string {
  if (visual === "operating") {
    return late ? "operating-overdue" : "operating";
  }
  if (visual === "available") return "available";
  if (visual === "stopped") return "stopped";
  if (visual === "maintenance") return "maintenance";
  if (visual === "inactive") return "inactive";
  return "unknown";
}

function tipColor(tone: string): string {
  switch (tone) {
    case "operating":
      return "rgba(248, 239, 220, 0.95)";
    case "operating-overdue":
      return "rgba(250, 232, 222, 0.96)";
    case "available":
      return "rgba(228, 240, 229, 0.96)";
    case "stopped":
      return "rgba(246, 224, 221, 0.96)";
    case "maintenance":
      return "rgba(250, 240, 220, 0.96)";
    case "output":
      return "rgba(231, 241, 226, 0.96)";
    default:
      return "rgba(245, 242, 237, 0.96)";
  }
}

export function FactoryEquipmentMarker({
  node,
  data,
  selected,
  dimmed,
  zoom,
  timerLine,
  motionEnabled = true,
  onSelect,
}: {
  node: FactoryLayoutNode;
  data?: FactoryMonitorEquipment;
  selected: boolean;
  dimmed: boolean;
  zoom: number;
  timerLine?: string | null;
  motionEnabled?: boolean;
  onSelect: () => void;
}) {
  const visual = data?.visual ?? "unknown";
  const label = data ? markerStatusLabel(visual) : "Sem cadastro";
  const scale = 1 / Math.max(zoom, 0.01);
  const [hover, setHover] = useState(false);
  const overdue =
    data?.nextMaintenance != null &&
    isMaintenanceOverdue(data.nextMaintenance);
  const run = data?.run;
  const timing = useFactoryRunTiming(run);
  const isLateRun =
    Boolean(timerLine) ||
    run?.timing === "LATE" ||
    timing.remainingHint === "Tempo excedido";
  const showRunTiming =
    Boolean(run) &&
    visual === "operating" &&
    Boolean(timing.elapsedLine || timing.startedHm !== "—");
  const tone = resolveGlassTone(visual, isLateRun);
  const warningTitle = overdue
    ? `Manutenção atrasada · ${data!.nextMaintenance!.title}`
    : undefined;
  const liftPx = hover ? 4 : 2;

  return (
    <div
      className={`absolute z-10 ${dimmed ? "opacity-35" : "opacity-100"} ${
        selected ? "z-20" : ""
      }`}
      style={{ left: `${node.label.x}%`, top: `${node.label.y}%` }}
    >
      <div
        className="factory-marker-lift factory-glass-hover absolute bottom-0 left-1/2 origin-bottom transition-transform duration-200"
        style={{
          transform: `translateX(-50%) translateY(-${liftPx}px) scale(${scale})`,
        }}
      >
        <div className="relative inline-flex flex-col items-center">
          <button
            type="button"
            onClick={onSelect}
            title={warningTitle}
            className="relative inline-flex"
            aria-label={`${node.code} · ${label}${
              showRunTiming
                ? ` · início ${timing.startedHm} · previsão ${timing.expectedHm} · decorrido ${timing.elapsedLine}`
                : ""
            }${overdue ? " · manutenção atrasada" : ""}`}
            onMouseEnter={() => setHover(true)}
            onMouseLeave={() => setHover(false)}
          >
            {overdue ? (
              <span
                className={`factory-glass-maint ${
                  motionEnabled ? "factory-marker-alert" : ""
                }`}
                aria-hidden
              >
                <AlertTriangle className="size-2.5" strokeWidth={2.25} />
              </span>
            ) : null}

            {showRunTiming ? (
              <span
                className="factory-glass block w-[8.6rem] px-1.5 py-1 text-left"
                data-tone={tone}
                data-selected={selected ? "true" : "false"}
              >
                <span className="flex items-center justify-between gap-1">
                  <span className="factory-glass-code">{node.code}</span>
                  <span className="inline-flex items-center gap-1">
                    <span
                      className={`factory-glass-dot ${
                        motionEnabled ? "factory-marker-pulse" : ""
                      }`}
                      aria-hidden
                    />
                    <span
                      className={`factory-glass-status ${
                        isLateRun && motionEnabled ? "factory-marker-late" : ""
                      }`}
                    >
                      {label}
                    </span>
                  </span>
                </span>

                <span className="mt-1 grid grid-cols-2 gap-x-1">
                  <span>
                    <span className="factory-glass-label block leading-none">
                      Início
                    </span>
                    <span className="factory-glass-time leading-tight">
                      {timing.startedHm}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="factory-glass-label block leading-none">
                      Previsão
                    </span>
                    <span className="factory-glass-time leading-tight">
                      {timing.expectedHm}
                    </span>
                  </span>
                </span>

                <span className="factory-glass-divider my-1 block" />

                <span className="flex items-center justify-between gap-1">
                  <span className="inline-flex items-center gap-1">
                    <span className="factory-glass-label">Decorrido</span>
                    {isLateRun ? (
                      <span className="factory-glass-alert">· atraso</span>
                    ) : null}
                  </span>
                  <span className="factory-glass-elapsed">
                    {timing.elapsedLine ?? "—"}
                  </span>
                </span>
              </span>
            ) : (
              <span
                className="factory-glass inline-flex max-w-[9.5rem] items-center gap-1.5 px-1.5 py-1"
                data-tone={tone}
                data-selected={selected ? "true" : "false"}
              >
                <span className="factory-glass-code">{node.code}</span>
                {visual === "maintenance" ? (
                  <Wrench
                    className="size-3 shrink-0"
                    style={{ color: "var(--fg-accent)" }}
                    strokeWidth={1.75}
                    aria-hidden
                  />
                ) : null}
                <span className="inline-flex min-w-0 items-center gap-1.5">
                  <span className="factory-glass-dot" aria-hidden />
                  <span className="factory-glass-status truncate">{label}</span>
                </span>
              </span>
            )}
          </button>
          <span
            className="factory-glass-tip"
            style={{ borderTopColor: tipColor(tone) }}
            aria-hidden
          />
        </div>
      </div>
    </div>
  );
}
