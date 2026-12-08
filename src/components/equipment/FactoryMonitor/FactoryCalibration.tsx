"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { FactoryAnimationConfig } from "./animations/factory-animation.types";
import type { FactoryLayoutNode } from "./factory.types";
import { clampPct } from "./factory-coords";

type CalibTab = "labels" | "animations";
type ResizeCorner = "nw" | "ne" | "sw" | "se";

type DragMode =
  | { kind: "label"; code: string }
  | {
      kind: "hitbox-move";
      code: string;
      startX: number;
      startY: number;
      origin: { x: number; y: number };
    }
  | {
      kind: "hitbox-resize";
      code: string;
      startX: number;
      startY: number;
      origin: { x: number; y: number; w: number; h: number };
    }
  | { kind: "anim-move"; code: string; startX: number; startY: number; originX: number; originY: number }
  | {
      kind: "anim-resize";
      code: string;
      corner: ResizeCorner;
      startX: number;
      startY: number;
      origin: { x: number; y: number; width: number; height: number };
    };

function clampAnim(value: number, min = 0, max = 100) {
  return Math.round(Math.min(max, Math.max(min, value)) * 10) / 10;
}

function round1(value: number) {
  return Math.round(value * 10) / 10;
}

/**
 * Modo de calibração visual — apenas com ?debugFactory=1 em development.
 */
export function FactoryCalibration({
  nodes,
  onChange,
  onSaveLayout,
  onResetLayout,
  animations,
  onAnimationsChange,
  onSaveAnimations,
  onResetAnimations,
}: {
  nodes: FactoryLayoutNode[];
  onChange: (nodes: FactoryLayoutNode[]) => void;
  /** Retorna `null` se salvou, ou a mensagem de erro. */
  onSaveLayout: () => Promise<string | null>;
  onResetLayout: () => Promise<string | null>;
  animations: FactoryAnimationConfig[];
  onAnimationsChange: (next: FactoryAnimationConfig[]) => void;
  onSaveAnimations: () => Promise<string | null>;
  onResetAnimations: () => Promise<string | null>;
}) {
  const [tab, setTab] = useState<CalibTab>("labels");
  const [selectedNode, setSelectedNode] = useState<string>(
    nodes.find((n) => n.type === "damage-area")?.code ?? nodes[0]?.code ?? "",
  );
  const [selectedAnim, setSelectedAnim] = useState<string>(
    animations[0]?.equipmentCode ?? "AM01",
  );
  const [copied, setCopied] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const dragRef = useRef<DragMode | null>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const nodesRef = useRef(nodes);
  const animationsRef = useRef(animations);
  const onChangeRef = useRef(onChange);
  const onAnimationsChangeRef = useRef(onAnimationsChange);

  useEffect(() => {
    nodesRef.current = nodes;
  }, [nodes]);
  useEffect(() => {
    animationsRef.current = animations;
  }, [animations]);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);
  useEffect(() => {
    onAnimationsChangeRef.current = onAnimationsChange;
  }, [onAnimationsChange]);

  const selected = useMemo(
    () => animations.find((c) => c.equipmentCode === selectedAnim) ?? null,
    [animations, selectedAnim],
  );

  useEffect(() => {
    if (!animations.some((c) => c.equipmentCode === selectedAnim) && animations[0]) {
      setSelectedAnim(animations[0].equipmentCode);
    }
  }, [animations, selectedAnim]);

  const selectedLayoutNode = useMemo(
    () => nodes.find((n) => n.code === selectedNode) ?? null,
    [nodes, selectedNode],
  );

  /** Move o rótulo; no setor de avaria, move rótulo + centro + área juntos. */
  function updateLabel(code: string, x: number, y: number) {
    const nx = clampPct(x);
    const ny = clampPct(y);
    onChangeRef.current(
      nodesRef.current.map((n) => {
        if (n.code !== code) return n;
        if (n.type === "damage-area") {
          const dx = nx - n.label.x;
          const dy = ny - n.label.y;
          return {
            ...n,
            label: { x: nx, y: ny },
            center: {
              x: clampPct(n.center.x + dx),
              y: clampPct(n.center.y + dy),
            },
            hitbox: {
              ...n.hitbox,
              x: clampPct(n.hitbox.x + dx),
              y: clampPct(n.hitbox.y + dy),
            },
          };
        }
        return { ...n, label: { x: nx, y: ny } };
      }),
    );
  }

  function patchHitbox(
    code: string,
    patch: Partial<FactoryLayoutNode["hitbox"]>,
  ) {
    onChangeRef.current(
      nodesRef.current.map((n) =>
        n.code === code ? { ...n, hitbox: { ...n.hitbox, ...patch } } : n,
      ),
    );
  }

  function patchLabelAxis(code: string, axis: "x" | "y", value: number) {
    const node = nodesRef.current.find((n) => n.code === code);
    if (!node) return;
    updateLabel(
      code,
      axis === "x" ? value : node.label.x,
      axis === "y" ? value : node.label.y,
    );
  }

  function patchAnimation(
    code: string,
    patch: {
      intensity?: number;
      durationMs?: number;
      region?: Partial<FactoryAnimationConfig["region"]>;
    },
  ) {
    onAnimationsChangeRef.current(
      animationsRef.current.map((cfg) => {
        if (cfg.equipmentCode !== code) return cfg;
        return {
          ...cfg,
          intensity: patch.intensity ?? cfg.intensity,
          durationMs: patch.durationMs ?? cfg.durationMs,
          region: patch.region
            ? { ...cfg.region, ...patch.region }
            : cfg.region,
        };
      }),
    );
  }

  function clientToPct(clientX: number, clientY: number) {
    const parent = layerRef.current;
    if (!parent) return null;
    const rect = parent.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * 100,
      y: ((clientY - rect.top) / rect.height) * 100,
    };
  }

  function applyDrag(clientX: number, clientY: number) {
    const drag = dragRef.current;
    if (!drag) return;
    const pct = clientToPct(clientX, clientY);
    if (!pct) return;

    if (drag.kind === "label") {
      updateLabel(drag.code, pct.x, pct.y);
      return;
    }

    if (drag.kind === "hitbox-move") {
      const dx = pct.x - drag.startX;
      const dy = pct.y - drag.startY;
      patchHitbox(drag.code, {
        x: clampAnim(drag.origin.x + dx),
        y: clampAnim(drag.origin.y + dy),
      });
      return;
    }

    if (drag.kind === "hitbox-resize") {
      const { origin } = drag;
      patchHitbox(drag.code, {
        w: clampAnim(pct.x - origin.x, 2, 100 - origin.x),
        h: clampAnim(pct.y - origin.y, 2, 100 - origin.y),
      });
      return;
    }

    if (drag.kind === "anim-move") {
      const dx = pct.x - drag.startX;
      const dy = pct.y - drag.startY;
      patchAnimation(drag.code, {
        region: {
          x: clampAnim(drag.originX + dx),
          y: clampAnim(drag.originY + dy),
        },
      });
      return;
    }

    if (drag.kind === "anim-resize") {
      const { origin, corner } = drag;
      let x = origin.x;
      let y = origin.y;
      let width = origin.width;
      let height = origin.height;
      const right = origin.x + origin.width;
      const bottom = origin.y + origin.height;

      if (corner.includes("e")) {
        width = clampAnim(pct.x - origin.x, 1, 100 - origin.x);
      }
      if (corner.includes("s")) {
        height = clampAnim(pct.y - origin.y, 1, 100 - origin.y);
      }
      if (corner.includes("w")) {
        x = clampAnim(Math.min(pct.x, right - 1));
        width = clampAnim(right - x, 1, 100);
      }
      if (corner.includes("n")) {
        y = clampAnim(Math.min(pct.y, bottom - 1));
        height = clampAnim(bottom - y, 1, 100);
      }

      patchAnimation(drag.code, {
        region: {
          x: round1(x),
          y: round1(y),
          width: round1(width),
          height: round1(height),
        },
      });
    }
  }

  function endWindowDrag() {
    dragRef.current = null;
    window.removeEventListener("pointermove", onWindowPointerMove);
    window.removeEventListener("pointerup", onWindowPointerUp);
    window.removeEventListener("pointercancel", onWindowPointerUp);
  }

  function onWindowPointerMove(e: PointerEvent) {
    applyDrag(e.clientX, e.clientY);
  }

  function onWindowPointerUp() {
    endWindowDrag();
  }

  function beginWindowDrag(mode: DragMode) {
    dragRef.current = mode;
    window.addEventListener("pointermove", onWindowPointerMove);
    window.addEventListener("pointerup", onWindowPointerUp);
    window.addEventListener("pointercancel", onWindowPointerUp);
  }

  useEffect(() => {
    return () => {
      window.removeEventListener("pointermove", onWindowPointerMove);
      window.removeEventListener("pointerup", onWindowPointerUp);
      window.removeEventListener("pointercancel", onWindowPointerUp);
    };
    // Listeners só existem durante o drag; cleanup no unmount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function copyJson() {
    const payload =
      tab === "labels"
        ? JSON.stringify(nodes, null, 2)
        : JSON.stringify(animations, null, 2);
    await navigator.clipboard.writeText(payload);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  async function runPersist(action: () => Promise<string | null>) {
    setSaving(true);
    setSaveError(null);
    const error = await action();
    setSaving(false);
    if (error) {
      setSaveError(error);
      return;
    }
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 1600);
  }

  function handleSave() {
    void runPersist(tab === "labels" ? onSaveLayout : onSaveAnimations);
  }

  function handleReset() {
    void runPersist(tab === "labels" ? onResetLayout : onResetAnimations);
  }

  return (
    <div ref={layerRef} className="pointer-events-none absolute inset-0 z-30">
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden
      >
        {Array.from({ length: 21 }).map((_, i) => (
          <g key={i}>
            <line
              x1={i * 5}
              y1={0}
              x2={i * 5}
              y2={100}
              stroke="rgba(140,102,53,0.25)"
              strokeWidth={0.08}
            />
            <line
              x1={0}
              y1={i * 5}
              x2={100}
              y2={i * 5}
              stroke="rgba(140,102,53,0.25)"
              strokeWidth={0.08}
            />
          </g>
        ))}
        {tab === "labels"
          ? nodes.map((node) => (
              <rect
                key={`hb-${node.code}`}
                x={node.hitbox.x}
                y={node.hitbox.y}
                width={node.hitbox.w}
                height={node.hitbox.h}
                fill={
                  node.code === selectedNode
                    ? "rgba(185,148,96,0.22)"
                    : "rgba(185,148,96,0.12)"
                }
                stroke="rgba(140,102,53,0.7)"
                strokeWidth={0.2}
                strokeDasharray="0.6 0.4"
              />
            ))
          : null}
      </svg>

      {tab === "labels" && selectedLayoutNode ? (
        <div
          data-factory-interactive=""
          className="pointer-events-auto absolute z-[35] cursor-move"
          style={{
            left: `${selectedLayoutNode.hitbox.x}%`,
            top: `${selectedLayoutNode.hitbox.y}%`,
            width: `${selectedLayoutNode.hitbox.w}%`,
            height: `${selectedLayoutNode.hitbox.h}%`,
          }}
          title={`${selectedLayoutNode.code} · arraste para mover a área clicável`}
          onPointerDown={(e) => {
            e.stopPropagation();
            e.preventDefault();
            const pct = clientToPct(e.clientX, e.clientY);
            if (!pct) return;
            beginWindowDrag({
              kind: "hitbox-move",
              code: selectedLayoutNode.code,
              startX: pct.x,
              startY: pct.y,
              origin: {
                x: selectedLayoutNode.hitbox.x,
                y: selectedLayoutNode.hitbox.y,
              },
            });
          }}
        >
          <button
            type="button"
            data-factory-interactive=""
            aria-label="Redimensionar área clicável"
            className="absolute -bottom-1.5 -right-1.5 z-50 size-3 cursor-nwse-resize rounded-sm border border-white bg-[var(--factory-brand-dark)] shadow"
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              const pct = clientToPct(e.clientX, e.clientY);
              if (!pct) return;
              beginWindowDrag({
                kind: "hitbox-resize",
                code: selectedLayoutNode.code,
                startX: pct.x,
                startY: pct.y,
                origin: { ...selectedLayoutNode.hitbox },
              });
            }}
          />
        </div>
      ) : null}

      {tab === "labels"
        ? nodes.map((node) => (
            <button
              key={`anchor-${node.code}`}
              type="button"
              data-factory-interactive=""
              className={`pointer-events-auto absolute z-40 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow ${
                node.code === selectedNode
                  ? "size-5 bg-emerald-700"
                  : "size-4 bg-[var(--factory-brand-dark)]"
              }`}
              style={{ left: `${node.label.x}%`, top: `${node.label.y}%` }}
              title={`${node.code} rótulo ${node.label.x}, ${node.label.y}`}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                setSelectedNode(node.code);
                beginWindowDrag({ kind: "label", code: node.code });
              }}
            />
          ))
        : animations.map((cfg) => {
            const active = cfg.equipmentCode === selectedAnim;
            return (
              <div
                key={`anim-box-${cfg.equipmentCode}`}
                data-factory-interactive=""
                className={`pointer-events-auto absolute z-40 border-2 ${
                  active
                    ? "border-emerald-600 bg-emerald-500/20"
                    : "border-emerald-700/50 bg-emerald-500/10"
                }`}
                style={{
                  left: `${cfg.region.x}%`,
                  top: `${cfg.region.y}%`,
                  width: `${cfg.region.width}%`,
                  height: `${cfg.region.height}%`,
                  transform: cfg.region.rotation
                    ? `rotate(${cfg.region.rotation}deg)`
                    : undefined,
                  transformOrigin: "center center",
                  cursor: "move",
                  boxShadow: active
                    ? "0 0 0 1px rgba(255,255,255,0.7)"
                    : undefined,
                }}
                title={`${cfg.equipmentCode} · arraste para mover`}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  setSelectedAnim(cfg.equipmentCode);
                  const pct = clientToPct(e.clientX, e.clientY);
                  if (!pct) return;
                  beginWindowDrag({
                    kind: "anim-move",
                    code: cfg.equipmentCode,
                    startX: pct.x,
                    startY: pct.y,
                    originX: cfg.region.x,
                    originY: cfg.region.y,
                  });
                }}
              >
                <span className="absolute left-0.5 top-0.5 rounded bg-emerald-800/85 px-1 py-px text-[9px] font-bold text-white">
                  {cfg.equipmentCode}
                </span>
                {active
                  ? (["nw", "ne", "sw", "se"] as const).map((corner) => (
                      <button
                        key={corner}
                        type="button"
                        data-factory-interactive=""
                        aria-label={`Redimensionar ${corner}`}
                        className="absolute z-50 size-3 rounded-sm border border-white bg-emerald-700 shadow"
                        style={{
                          left: corner.includes("w") ? -6 : undefined,
                          right: corner.includes("e") ? -6 : undefined,
                          top: corner.includes("n") ? -6 : undefined,
                          bottom: corner.includes("s") ? -6 : undefined,
                          cursor:
                            corner === "nw" || corner === "se"
                              ? "nwse-resize"
                              : "nesw-resize",
                        }}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          const pct = clientToPct(e.clientX, e.clientY);
                          if (!pct) return;
                          beginWindowDrag({
                            kind: "anim-resize",
                            code: cfg.equipmentCode,
                            corner,
                            startX: pct.x,
                            startY: pct.y,
                            origin: { ...cfg.region },
                          });
                        }}
                      />
                    ))
                  : null}
              </div>
            );
          })}

      <div className="pointer-events-auto absolute bottom-3 left-3 right-3 flex flex-wrap items-end justify-between gap-2 rounded-[10px] border border-[var(--factory-border)] bg-[var(--factory-surface)]/95 p-3 text-[11px] shadow-sm backdrop-blur-sm">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold text-[var(--factory-brand-dark)]">
              Calibração · ?debugFactory=1
            </p>
            <div className="inline-flex rounded-[8px] border border-[var(--factory-border)] p-0.5">
              {(
                [
                  { id: "labels" as const, label: "Rótulos" },
                  { id: "animations" as const, label: "Animações" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`rounded-[6px] px-2 py-1 text-[11px] font-semibold ${
                    tab === item.id
                      ? "bg-[var(--factory-text-primary)] text-white"
                      : "text-[var(--factory-text-secondary)]"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {tab === "labels" && selectedLayoutNode ? (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-1.5 text-[var(--factory-text-secondary)]">
                  Item
                  <select
                    className="h-7 rounded-[6px] border border-[var(--factory-border)] bg-white px-1.5 font-mono text-[11px] font-semibold text-[var(--factory-text-primary)]"
                    value={selectedNode}
                    onChange={(e) => setSelectedNode(e.target.value)}
                  >
                    {nodes.map((n) => (
                      <option key={n.code} value={n.code}>
                        {n.code}
                        {n.type === "damage-area" ? " · setor de avaria" : ""}
                        {n.type === "production-output" ? " · produzido" : ""}
                      </option>
                    ))}
                  </select>
                </label>
                <span className="text-[10px] text-[var(--factory-text-muted)]">
                  Ponto = rótulo (arraste). Caixa tracejada = área clicável
                  {selectedLayoutNode.type === "damage-area"
                    ? " · no setor de avaria o ponto move tudo junto"
                    : ""}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-x-3 gap-y-1.5 sm:grid-cols-6">
                {(
                  [
                    {
                      id: "lx",
                      label: "Rótulo X %",
                      value: selectedLayoutNode.label.x,
                      onChange: (n: number) =>
                        patchLabelAxis(selectedLayoutNode.code, "x", n),
                    },
                    {
                      id: "ly",
                      label: "Rótulo Y %",
                      value: selectedLayoutNode.label.y,
                      onChange: (n: number) =>
                        patchLabelAxis(selectedLayoutNode.code, "y", n),
                    },
                    {
                      id: "hx",
                      label: "Área X %",
                      value: selectedLayoutNode.hitbox.x,
                      onChange: (n: number) =>
                        patchHitbox(selectedLayoutNode.code, {
                          x: clampAnim(n),
                        }),
                    },
                    {
                      id: "hy",
                      label: "Área Y %",
                      value: selectedLayoutNode.hitbox.y,
                      onChange: (n: number) =>
                        patchHitbox(selectedLayoutNode.code, {
                          y: clampAnim(n),
                        }),
                    },
                    {
                      id: "hw",
                      label: "Largura",
                      value: selectedLayoutNode.hitbox.w,
                      onChange: (n: number) =>
                        patchHitbox(selectedLayoutNode.code, {
                          w: clampAnim(n, 2, 60),
                        }),
                    },
                    {
                      id: "hh",
                      label: "Altura",
                      value: selectedLayoutNode.hitbox.h,
                      onChange: (n: number) =>
                        patchHitbox(selectedLayoutNode.code, {
                          h: clampAnim(n, 2, 60),
                        }),
                    },
                  ] as const
                ).map((field) => (
                  <label
                    key={field.id}
                    className="flex flex-col gap-0.5 text-[10px] font-medium text-[var(--factory-text-muted)]"
                  >
                    {field.label}
                    <input
                      type="number"
                      className="h-7 rounded-[6px] border border-[var(--factory-border)] bg-white px-1.5 font-mono text-[11px] text-[var(--factory-text-primary)]"
                      min={0}
                      max={100}
                      step={0.1}
                      value={field.value}
                      onChange={(e) => {
                        const n = Number(e.target.value);
                        if (Number.isNaN(n)) return;
                        field.onChange(n);
                      }}
                    />
                  </label>
                ))}
              </div>
              <p className="text-[10px] text-[var(--factory-text-muted)]">
                Salvar grava no banco e vale para todos os usuários e PCs.
                Copiar JSON gera backup do factory-layout.config.ts.
              </p>
              {saveError ? (
                <p role="alert" className="text-[11px] font-semibold text-red-700">
                  {saveError}
                </p>
              ) : null}
            </div>
          ) : selected ? (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-1.5 text-[var(--factory-text-secondary)]">
                  Equip.
                  <select
                    className="h-7 rounded-[6px] border border-[var(--factory-border)] bg-white px-1.5 font-mono text-[11px] font-semibold text-[var(--factory-text-primary)]"
                    value={selectedAnim}
                    onChange={(e) => setSelectedAnim(e.target.value)}
                  >
                    {animations.map((c) => (
                      <option key={c.equipmentCode} value={c.equipmentCode}>
                        {c.equipmentCode} · {c.effect}
                      </option>
                    ))}
                  </select>
                </label>
                <span className="font-mono text-[10px] text-[var(--factory-text-muted)]">
                  Arraste a caixa · handles nas bordas
                </span>
              </div>

              <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 sm:grid-cols-3 lg:grid-cols-6">
                {(
                  [
                    { key: "x", label: "X %", min: 0, max: 100, step: 0.1 },
                    { key: "y", label: "Y %", min: 0, max: 100, step: 0.1 },
                    { key: "width", label: "Largura", min: 1, max: 40, step: 0.1 },
                    { key: "height", label: "Altura", min: 1, max: 40, step: 0.1 },
                    { key: "rotation", label: "Rotação °", min: -45, max: 45, step: 0.5 },
                  ] as const
                ).map((field) => {
                  const value =
                    field.key === "rotation"
                      ? (selected.region.rotation ?? 0)
                      : selected.region[field.key];
                  return (
                    <label
                      key={field.key}
                      className="flex flex-col gap-0.5 text-[10px] font-medium text-[var(--factory-text-muted)]"
                    >
                      {field.label}
                      <input
                        type="number"
                        className="h-7 rounded-[6px] border border-[var(--factory-border)] bg-white px-1.5 font-mono text-[11px] text-[var(--factory-text-primary)]"
                        min={field.min}
                        max={field.max}
                        step={field.step}
                        value={value}
                        onChange={(e) => {
                          const n = Number(e.target.value);
                          if (Number.isNaN(n)) return;
                          patchAnimation(selected.equipmentCode, {
                            region: {
                              [field.key]:
                                field.key === "rotation"
                                  ? round1(n)
                                  : clampAnim(n, field.min, field.max),
                            },
                          });
                        }}
                      />
                    </label>
                  );
                })}
                <label className="flex flex-col gap-0.5 text-[10px] font-medium text-[var(--factory-text-muted)]">
                  Intensidade
                  <input
                    type="number"
                    className="h-7 rounded-[6px] border border-[var(--factory-border)] bg-white px-1.5 font-mono text-[11px] text-[var(--factory-text-primary)]"
                    min={0.2}
                    max={2}
                    step={0.05}
                    value={selected.intensity}
                    onChange={(e) => {
                      const n = Number(e.target.value);
                      if (Number.isNaN(n)) return;
                      patchAnimation(selected.equipmentCode, {
                        intensity: Math.round(Math.min(2, Math.max(0.2, n)) * 100) / 100,
                      });
                    }}
                  />
                </label>
                <label className="flex flex-col gap-0.5 text-[10px] font-medium text-[var(--factory-text-muted)]">
                  Duração ms
                  <input
                    type="number"
                    className="h-7 rounded-[6px] border border-[var(--factory-border)] bg-white px-1.5 font-mono text-[11px] text-[var(--factory-text-primary)]"
                    min={800}
                    max={12000}
                    step={100}
                    value={selected.durationMs}
                    onChange={(e) => {
                      const n = Number(e.target.value);
                      if (Number.isNaN(n)) return;
                      patchAnimation(selected.equipmentCode, {
                        durationMs: Math.round(Math.min(12000, Math.max(800, n))),
                      });
                    }}
                  />
                </label>
              </div>
              <p className="text-[10px] text-[var(--factory-text-muted)]">
                Preview força efeitos em todos. Salvar grava no banco e vale para
                todos os usuários e PCs.
              </p>
              {saveError ? (
                <p role="alert" className="text-[11px] font-semibold text-red-700">
                  {saveError}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="h-8 rounded-[8px] bg-emerald-700 px-3 text-[12px] font-semibold text-white disabled:opacity-60"
          >
            {saving ? "Salvando…" : savedFlash ? "Salvo!" : "Salvar para todos"}
          </button>
          <button
            type="button"
            onClick={handleReset}
            disabled={saving}
            title="Restaura o padrão do código para todos os usuários"
            className="h-8 rounded-[8px] border border-[var(--factory-border)] bg-white px-3 text-[12px] font-semibold text-[var(--factory-text-secondary)] disabled:opacity-60"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={() => void copyJson()}
            className="h-8 rounded-[8px] bg-[var(--factory-text-primary)] px-3 text-[12px] font-semibold text-white"
          >
            {copied ? "Copiado!" : "Copiar JSON"}
          </button>
        </div>
      </div>
    </div>
  );
}
