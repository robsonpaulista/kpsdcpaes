"use client";

import { Activity } from "lucide-react";
import type { FactoryMotionLevel } from "./factory-animation.types";

const LABELS: Record<FactoryMotionLevel, string> = {
  off: "Movimento desativado",
  subtle: "Movimento sutil",
  immersive: "Movimento imersivo",
};

export function FactoryMotionControl({
  level,
  onCycle,
}: {
  level: FactoryMotionLevel;
  onCycle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onCycle}
      title={`${LABELS[level]} · clique para alternar`}
      aria-label={`${LABELS[level]}. Alternar intensidade de movimento`}
      className={`inline-flex size-8 items-center justify-center rounded-[8px] transition-colors duration-150 ${
        level === "off"
          ? "text-[var(--factory-text-muted)] hover:bg-[var(--factory-neutral-bg)]"
          : level === "immersive"
            ? "bg-[var(--factory-brand-surface)] text-[var(--factory-brand-dark)]"
            : "text-[var(--factory-text-secondary)] hover:bg-[var(--factory-neutral-bg)] hover:text-[var(--factory-text-primary)]"
      }`}
    >
      <Activity
        className={`size-3.5 ${level === "off" ? "opacity-45" : ""}`}
        strokeWidth={1.75}
        aria-hidden
      />
    </button>
  );
}
