"use client";

import { useState } from "react";
import { PackageX } from "lucide-react";
import type { FactoryDamageSummary, FactoryLayoutNode } from "./factory.types";
import "./factory-marker-glass.css";

export function FactoryDamageMarker({
  node,
  damage,
  selected,
  zoom,
  onSelect,
}: {
  node: FactoryLayoutNode;
  damage: FactoryDamageSummary;
  selected: boolean;
  zoom: number;
  onSelect: () => void;
}) {
  const scale = 1 / Math.max(zoom, 0.01);
  const value = damage.lossToday.toLocaleString("pt-BR");
  const [hover, setHover] = useState(false);
  const liftPx = hover ? 4 : 2;

  return (
    <div
      className={`absolute z-10 ${selected ? "z-20" : ""}`}
      style={{ left: `${node.label.x}%`, top: `${node.label.y}%` }}
    >
      <button
        type="button"
        onClick={onSelect}
        className="factory-marker-lift factory-glass-hover absolute bottom-0 left-1/2 origin-bottom transition-transform duration-200"
        style={{
          transform: `translateX(-50%) translateY(-${liftPx}px) scale(${scale})`,
        }}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        aria-label={`Avaria hoje: ${value} unidades`}
      >
        <span className="relative inline-flex flex-col items-center">
          <span
            className="factory-glass relative inline-flex items-center gap-1.5 px-1.5 py-1"
            data-tone="damage"
            data-selected={selected ? "true" : "false"}
          >
            <PackageX
              className="size-3.5 shrink-0"
              style={{ color: "var(--fg-accent)" }}
              strokeWidth={1.75}
              aria-hidden
            />
            <span className="text-left">
              <span className="factory-glass-label block uppercase tracking-[0.05em]">
                Avaria hoje
              </span>
              <span className="mt-px flex items-baseline gap-0.5">
                <span className="factory-glass-qty">{value}</span>
                <span className="factory-glass-unit">un.</span>
              </span>
            </span>
          </span>
          <span
            className="factory-glass-tip"
            style={{ borderTopColor: "rgba(250, 236, 214, 0.96)" }}
            aria-hidden
          />
        </span>
      </button>
    </div>
  );
}
