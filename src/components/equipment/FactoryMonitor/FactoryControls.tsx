"use client";

import {
  Expand,
  List,
  Maximize2,
  Minimize2,
  RotateCcw,
  Scan,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { FactoryMotionControl } from "./animations/FactoryMotionControl";
import type { FactoryMotionLevel } from "./animations/factory-animation.types";
import type { FactoryViewMode } from "./factory.types";

export function FactoryControls({
  mode,
  zoom,
  motionLevel,
  onMode,
  onZoomIn,
  onZoomOut,
  onFit,
  onReset,
  onFullscreen,
  onCycleMotion,
  isFullscreen,
}: {
  mode: FactoryViewMode;
  zoom: number;
  motionLevel: FactoryMotionLevel;
  onMode: (mode: FactoryViewMode) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFit: () => void;
  onReset: () => void;
  onFullscreen: () => void;
  onCycleMotion: () => void;
  isFullscreen: boolean;
}) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-2 p-3">
      <div className="pointer-events-auto inline-flex rounded-[10px] border border-[var(--factory-border)] bg-[var(--factory-surface)]/95 p-1 shadow-sm backdrop-blur-sm">
        {(
          [
            { id: "plant" as const, label: "Planta 3D", icon: Scan },
            { id: "list" as const, label: "Lista", icon: List },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = mode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onMode(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-[8px] px-2.5 py-1.5 text-[12px] font-semibold transition-colors duration-150 ${
                active
                  ? "bg-[var(--factory-text-primary)] text-white"
                  : "text-[var(--factory-text-secondary)] hover:text-[var(--factory-text-primary)]"
              }`}
            >
              <Icon className="size-3.5" strokeWidth={1.75} aria-hidden />
              {item.label}
            </button>
          );
        })}
      </div>

      {mode === "plant" ? (
        <div className="pointer-events-auto inline-flex items-center gap-1 rounded-[10px] border border-[var(--factory-border)] bg-[var(--factory-surface)]/95 p-1 shadow-sm backdrop-blur-sm">
          <ControlButton label="Diminuir zoom" onClick={onZoomOut}>
            <ZoomOut className="size-3.5" strokeWidth={1.75} />
          </ControlButton>
          <span className="min-w-[3rem] text-center font-mono text-[11px] tabular-nums text-[var(--factory-text-secondary)]">
            {Math.round(zoom * 100)}%
          </span>
          <ControlButton label="Aumentar zoom" onClick={onZoomIn}>
            <ZoomIn className="size-3.5" strokeWidth={1.75} />
          </ControlButton>
          <ControlButton label="Ajustar à tela" onClick={onFit}>
            <Maximize2 className="size-3.5" strokeWidth={1.75} />
          </ControlButton>
          <ControlButton label="Restaurar posição" onClick={onReset}>
            <RotateCcw className="size-3.5" strokeWidth={1.75} />
          </ControlButton>
          <FactoryMotionControl level={motionLevel} onCycle={onCycleMotion} />
          <ControlButton
            label={isFullscreen ? "Sair da tela cheia" : "Tela cheia"}
            onClick={onFullscreen}
          >
            {isFullscreen ? (
              <Minimize2 className="size-3.5" strokeWidth={1.75} />
            ) : (
              <Expand className="size-3.5" strokeWidth={1.75} />
            )}
          </ControlButton>
        </div>
      ) : null}
    </div>
  );
}

function ControlButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="inline-flex size-8 items-center justify-center rounded-[8px] text-[var(--factory-text-secondary)] transition-colors duration-150 hover:bg-[var(--factory-neutral-bg)] hover:text-[var(--factory-text-primary)]"
    >
      {children}
    </button>
  );
}
