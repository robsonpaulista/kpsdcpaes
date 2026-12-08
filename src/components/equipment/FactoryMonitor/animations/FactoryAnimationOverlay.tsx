"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import {
  FACTORY_SVG_HEIGHT,
  FACTORY_SVG_WIDTH,
  type FactoryMonitorEquipment,
} from "../factory.types";
import { factoryAnimationConfig } from "./factory-animation.config";
import type {
  FactoryAnimationConfig,
  FactoryMotionLevel,
} from "./factory-animation.types";
import "./factory-motion.css";

type OverlayProps = {
  byCode: Map<string, FactoryMonitorEquipment>;
  motionLevel: FactoryMotionLevel;
  producedToday: number;
  /** Força preview de todos os efeitos (calibração). */
  forcePreview?: boolean;
  animationOverride?: ReadonlyArray<FactoryAnimationConfig>;
  paused?: boolean;
};

function pct(n: number, total: number) {
  return (n / 100) * total;
}

function isOperating(
  code: string,
  byCode: Map<string, FactoryMonitorEquipment>,
): boolean {
  const row = byCode.get(code);
  return Boolean(row?.operating || row?.visual === "operating");
}

/**
 * Camada SVG de microanimações — pointer-events: none.
 * Acompanha o mesmo plano de zoom/pan da planta.
 */
export const FactoryAnimationOverlay = memo(function FactoryAnimationOverlay({
  byCode,
  motionLevel,
  producedToday,
  forcePreview = false,
  animationOverride,
  paused = false,
}: OverlayProps) {
  const configs = animationOverride ?? factoryAnimationConfig;
  const [documentVisible, setDocumentVisible] = useState(true);
  const [outputPulse, setOutputPulse] = useState(false);
  const prevProduced = useRef<number | null>(null);
  const pulseKey = useRef(0);

  useEffect(() => {
    function onVis() {
      setDocumentVisible(document.visibilityState === "visible");
    }
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  useEffect(() => {
    if (prevProduced.current == null) {
      prevProduced.current = producedToday;
      return;
    }
    if (producedToday > prevProduced.current) {
      pulseKey.current += 1;
      setOutputPulse(true);
      const id = window.setTimeout(() => setOutputPulse(false), 1300);
      prevProduced.current = producedToday;
      return () => window.clearTimeout(id);
    }
    prevProduced.current = producedToday;
  }, [producedToday]);

  const active = useMemo(() => {
    if (paused || !documentVisible || motionLevel === "off") return [];
    return configs.filter((cfg) => {
      if (cfg.effect === "output-pulse") return false;
      if (forcePreview) return true;
      return cfg.activeWhen.includes("operating") && isOperating(cfg.equipmentCode, byCode);
    });
  }, [byCode, configs, documentVisible, forcePreview, motionLevel, paused]);

  const outputCfg = configs.find((c) => c.effect === "output-pulse");

  return (
    <svg
      className="factory-motion-root pointer-events-none absolute inset-0 h-full w-full"
      viewBox={`0 0 ${FACTORY_SVG_WIDTH} ${FACTORY_SVG_HEIGHT}`}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden
      data-motion={paused || !documentVisible ? "off" : motionLevel}
    >
      <defs>
        {active.map((cfg) => (
          <clipPath key={`clip-${cfg.equipmentCode}`} id={`fm-clip-${cfg.equipmentCode}`}>
            <rect
              x={pct(cfg.region.x, FACTORY_SVG_WIDTH)}
              y={pct(cfg.region.y, FACTORY_SVG_HEIGHT)}
              width={pct(cfg.region.width, FACTORY_SVG_WIDTH)}
              height={pct(cfg.region.height, FACTORY_SVG_HEIGHT)}
              rx={6}
              transform={
                cfg.region.rotation
                  ? `rotate(${cfg.region.rotation} ${
                      pct(cfg.region.x + cfg.region.width / 2, FACTORY_SVG_WIDTH)
                    } ${pct(cfg.region.y + cfg.region.height / 2, FACTORY_SVG_HEIGHT)})`
                  : undefined
              }
            />
          </clipPath>
        ))}
      </defs>

      {active.map((cfg) => (
        <EffectGroup key={cfg.equipmentCode} config={cfg} />
      ))}

      {outputCfg && outputPulse && motionLevel !== "off" && !paused ? (
        <g
          key={`out-${pulseKey.current}`}
          className="fm-active fm-output-pulse"
          style={{
            transformOrigin: `${pct(outputCfg.region.x + outputCfg.region.width / 2, FACTORY_SVG_WIDTH)}px ${pct(outputCfg.region.y + outputCfg.region.height / 2, FACTORY_SVG_HEIGHT)}px`,
          }}
        >
          <ellipse
            cx={pct(outputCfg.region.x + outputCfg.region.width / 2, FACTORY_SVG_WIDTH)}
            cy={pct(outputCfg.region.y + outputCfg.region.height / 2, FACTORY_SVG_HEIGHT)}
            rx={pct(outputCfg.region.width / 2, FACTORY_SVG_WIDTH)}
            ry={pct(outputCfg.region.height / 2, FACTORY_SVG_HEIGHT)}
            fill="var(--factory-success)"
          />
        </g>
      ) : null}
    </svg>
  );
});

function EffectGroup({ config }: { config: FactoryAnimationConfig }) {
  const { region, effect, equipmentCode } = config;
  const x = pct(region.x, FACTORY_SVG_WIDTH);
  const y = pct(region.y, FACTORY_SVG_HEIGHT);
  const w = pct(region.width, FACTORY_SVG_WIDTH);
  const h = pct(region.height, FACTORY_SVG_HEIGHT);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const rot = region.rotation ?? 0;

  if (effect === "mixer-motion") {
    return (
      <g clipPath={`url(#fm-clip-${equipmentCode})`}>
        <ellipse
          className="fm-active fm-mixer-halo"
          cx={cx}
          cy={cy}
          rx={w * 0.48}
          ry={h * 0.42}
          fill="var(--factory-brand)"
        />
        <g
          className="fm-active fm-mixer-spin"
          style={{ transformOrigin: `${cx}px ${cy}px` }}
        >
          <ellipse
            cx={cx}
            cy={cy - h * 0.12}
            rx={w * 0.18}
            ry={h * 0.1}
            fill="white"
          />
          <ellipse
            cx={cx + w * 0.16}
            cy={cy + h * 0.08}
            rx={w * 0.12}
            ry={h * 0.07}
            fill="white"
            opacity={0.7}
          />
        </g>
      </g>
    );
  }

  if (effect === "conveyor-flow") {
    return (
      <g
        clipPath={`url(#fm-clip-${equipmentCode})`}
        transform={`rotate(${rot} ${cx} ${cy})`}
      >
        <g className="fm-active fm-conveyor-flow">
          {Array.from({ length: 5 }).map((_, i) => (
            <rect
              key={i}
              x={x - w * 0.15 + i * (w * 0.28)}
              y={y + h * 0.25}
              width={w * 0.12}
              height={h * 0.45}
              rx={2}
              fill="white"
            />
          ))}
        </g>
      </g>
    );
  }

  if (effect === "warm-light") {
    return (
      <g clipPath={`url(#fm-clip-${equipmentCode})`}>
        <rect
          className="fm-active fm-warm-light"
          x={x}
          y={y}
          width={w}
          height={h}
          rx={8}
          fill="#E8C48A"
          transform={`rotate(${rot} ${cx} ${cy})`}
        />
      </g>
    );
  }

  if (effect === "oven-glow") {
    return (
      <g clipPath={`url(#fm-clip-${equipmentCode})`}>
        <rect
          className="fm-active fm-oven-glow"
          x={x}
          y={y}
          width={w}
          height={h}
          rx={6}
          fill="#D97706"
          transform={`rotate(${rot} ${cx} ${cy})`}
        />
        <rect
          className="fm-active fm-oven-glow"
          x={x + w * 0.15}
          y={y + h * 0.2}
          width={w * 0.7}
          height={h * 0.55}
          rx={4}
          fill="#FBBF24"
          opacity={0.55}
          transform={`rotate(${rot} ${cx} ${cy})`}
        />
      </g>
    );
  }

  return null;
}
