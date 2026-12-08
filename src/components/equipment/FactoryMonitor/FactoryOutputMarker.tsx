"use client";

import { useEffect, useRef, useState } from "react";
import { PackageCheck } from "lucide-react";
import type { FactoryLayoutNode } from "./factory.types";
import "./factory-marker-glass.css";

export function FactoryOutputMarker({
  node,
  producedToday,
  selected,
  zoom,
  motionEnabled = true,
  onSelect,
}: {
  node: FactoryLayoutNode;
  producedToday: number;
  selected: boolean;
  zoom: number;
  motionEnabled?: boolean;
  onSelect: () => void;
}) {
  const scale = 1 / Math.max(zoom, 0.01);
  const value = producedToday.toLocaleString("pt-BR");
  const prev = useRef<number | null>(null);
  const [bump, setBump] = useState(false);
  const [delta, setDelta] = useState<number | null>(null);
  const [hover, setHover] = useState(false);
  const liftPx = hover ? 4 : 2;

  useEffect(() => {
    if (prev.current == null) {
      prev.current = producedToday;
      return;
    }
    if (producedToday > prev.current) {
      const diff = producedToday - prev.current;
      setDelta(diff);
      setBump(true);
      const t1 = window.setTimeout(() => setBump(false), 800);
      const t2 = window.setTimeout(() => setDelta(null), 2000);
      prev.current = producedToday;
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    }
    prev.current = producedToday;
  }, [producedToday]);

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
        aria-label={`Produzido hoje: ${value} unidades`}
      >
        <span className="relative inline-flex flex-col items-center">
          <span
            className={`factory-glass relative inline-flex items-center gap-1.5 px-1.5 py-1 ${
              motionEnabled && bump ? "factory-output-bump" : ""
            }`}
            data-tone="output"
            data-selected={selected ? "true" : "false"}
          >
            <PackageCheck
              className="size-3.5 shrink-0"
              style={{ color: "var(--fg-accent)" }}
              strokeWidth={1.75}
              aria-hidden
            />
            <span className="text-left">
              <span className="factory-glass-label block uppercase tracking-[0.05em]">
                Produzido
              </span>
              <span className="mt-px flex items-baseline gap-0.5">
                <span className="factory-glass-qty">{value}</span>
                <span className="factory-glass-unit">un.</span>
              </span>
            </span>
            {delta != null && motionEnabled ? (
              <span
                className="absolute -top-2 right-2 rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums"
                style={{
                  background: "rgba(231, 241, 226, 0.95)",
                  color: "var(--fg-accent)",
                  border: "1px solid rgba(255,255,255,0.7)",
                }}
              >
                +{delta.toLocaleString("pt-BR")}
              </span>
            ) : null}
          </span>
          <span
            className="factory-glass-tip"
            style={{ borderTopColor: "rgba(231, 241, 226, 0.96)" }}
            aria-hidden
          />
        </span>
      </button>
    </div>
  );
}
