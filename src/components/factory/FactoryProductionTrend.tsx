"use client";

import { useEffect, useRef, useState } from "react";
import { FactoryChartCard } from "@/components/factory/FactoryChartCard";
import type { ChartPoint } from "@/services/production-overview.service";

type FactoryProductionTrendProps = {
  title?: string;
  empty: string;
  production: ChartPoint[];
  losses: ChartPoint[];
};

/**
 * Produção (colunas bronze) + perdas (linha vermelha) por data.
 */
export function FactoryProductionTrend({
  title = "Produção e perdas por data",
  empty,
  production,
  losses,
}: FactoryProductionTrendProps) {
  const labels = production.map((p) => p.label);
  const prodValues = production.map((p) => p.value);
  const lossValues = losses.map((p) => p.value);
  const hasData =
    prodValues.some((v) => v > 0) || lossValues.some((v) => v > 0);

  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(480);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const update = () => setWidth(Math.max(260, Math.floor(el.clientWidth)));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const h = 210;
  const padL = 40;
  const padR = 12;
  const padT = 16;
  const padB = 28;
  const max = Math.max(1, ...prodValues, ...lossValues);
  const n = Math.max(1, labels.length);
  const plotW = Math.max(1, width - padL - padR);
  const gap = n > 1 ? plotW / n : plotW;
  const barW = Math.max(6, Math.min(28, gap * 0.55));

  function xCenter(i: number): number {
    return padL + gap * i + gap / 2;
  }

  function yAt(v: number): number {
    return padT + (1 - v / max) * (h - padT - padB);
  }

  const lossPath = losses
    .map((p, i) => {
      const cmd = i === 0 ? "M" : "L";
      return `${cmd}${xCenter(i).toFixed(1)} ${yAt(p.value).toFixed(1)}`;
    })
    .join(" ");

  const tickEvery = Math.max(1, Math.ceil(n / Math.max(4, Math.floor(width / 72))));

  return (
    <FactoryChartCard
      title={title}
      legend={
        <ul className="flex flex-wrap gap-3 text-[11px] text-[var(--factory-text-secondary)]">
          <li className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-sm bg-[var(--factory-brand)]" />
            Produção
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-[var(--factory-danger)]" />
            Perdas
          </li>
        </ul>
      }
      className="h-full"
    >
      {!hasData ? (
        <p className="text-sm text-[var(--factory-text-secondary)]">{empty}</p>
      ) : (
        <div ref={wrapRef} className="relative w-full">
          <svg
            width="100%"
            height={h}
            viewBox={`0 0 ${width} ${h}`}
            preserveAspectRatio="none"
            className="block w-full"
            role="img"
            aria-label={title}
            onMouseLeave={() => setHover(null)}
          >
            {[0.25, 0.5, 0.75, 1].map((t) => {
              const y = yAt(max * t);
              return (
                <line
                  key={t}
                  x1={padL}
                  x2={width - padR}
                  y1={y}
                  y2={y}
                  stroke="var(--factory-border)"
                  strokeWidth="1"
                />
              );
            })}
            <text
              x={4}
              y={padT + 4}
              className="fill-[var(--factory-text-muted)] text-[10px]"
            >
              {Math.round(max).toLocaleString("pt-BR")}
            </text>

            {production.map((p, i) => {
              const x = xCenter(i) - barW / 2;
              const y = yAt(p.value);
              const barH = Math.max(p.value > 0 ? 2 : 0, h - padB - y);
              const active = hover === i;
              return (
                <rect
                  key={p.key}
                  x={x}
                  y={y}
                  width={barW}
                  height={barH}
                  rx={3}
                  fill="var(--factory-brand)"
                  opacity={active ? 1 : 0.88}
                  onMouseEnter={() => setHover(i)}
                />
              );
            })}

            <path
              d={lossPath}
              fill="none"
              stroke="var(--factory-danger)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
            {losses.map((p, i) => (
              <circle
                key={`loss-${p.key}`}
                cx={xCenter(i)}
                cy={yAt(p.value)}
                r={hover === i ? 3.5 : 2.75}
                fill="var(--factory-danger)"
                onMouseEnter={() => setHover(i)}
              />
            ))}

            {labels.map((label, i) =>
              i % tickEvery === 0 || i === n - 1 ? (
                <text
                  key={`${label}-${i}`}
                  x={xCenter(i)}
                  y={h - 8}
                  textAnchor="middle"
                  className="fill-[var(--factory-text-muted)] text-[10px]"
                >
                  {label}
                </text>
              ) : null,
            )}
          </svg>

          {hover != null && production[hover] ? (
            <div className="pointer-events-none absolute left-1/2 top-2 z-10 -translate-x-1/2 rounded-[8px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-2.5 py-1.5 text-[11px] shadow-sm">
              <p className="font-semibold text-[var(--factory-text-primary)]">
                {labels[hover]}
              </p>
              <p className="tabular-nums text-[var(--factory-text-secondary)]">
                Produção: {prodValues[hover]!.toLocaleString("pt-BR")} un.
              </p>
              <p className="tabular-nums text-[var(--factory-text-secondary)]">
                Perdas: {lossValues[hover]!.toLocaleString("pt-BR")} un.
              </p>
            </div>
          ) : null}
        </div>
      )}
    </FactoryChartCard>
  );
}
