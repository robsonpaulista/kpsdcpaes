"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MutableRefObject,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from "react";
import {
  FACTORY_IMAGE_SRC,
  FACTORY_SVG_HEIGHT,
  FACTORY_SVG_WIDTH,
  type FactoryDamageSummary,
  type FactoryLayoutNode,
  type FactoryMonitorEquipment,
  type FactoryOpsFilter,
} from "./factory.types";
import { FactoryAnimationOverlay } from "./animations/FactoryAnimationOverlay";
import type {
  FactoryAnimationConfig,
  FactoryMotionLevel,
} from "./animations/factory-animation.types";
import { factoryLayout } from "./factory-layout.config";
import { pctHitboxToSvg } from "./factory-coords";
import { FactoryCalibration } from "./FactoryCalibration";
import { FactoryDamageMarker } from "./FactoryDamageMarker";
import { FactoryEquipmentMarker } from "./FactoryEquipmentMarker";
import { FactoryOutputMarker } from "./FactoryOutputMarker";

type Camera = { zoom: number; x: number; y: number };

/** Em tela cheia a planta precisa caber menor que 100%. */
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 2.6;

function clampZoom(value: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(value * 100) / 100));
}

export function FactoryViewport({
  byCode,
  filter,
  selectedCode,
  producedToday,
  damage,
  debug,
  layoutOverride,
  animationOverride,
  motionLevel,
  onSelectEquipment,
  onSelectOutput,
  onSelectDamage,
  onCameraChange,
  onLayoutChange,
  onSaveLayout,
  onResetLayout,
  onAnimationsChange,
  onSaveAnimations,
  onResetAnimations,
  cameraRef,
}: {
  byCode: Map<string, FactoryMonitorEquipment>;
  filter: FactoryOpsFilter;
  selectedCode: string | null;
  producedToday: number;
  damage: FactoryDamageSummary;
  debug: boolean;
  layoutOverride: FactoryLayoutNode[];
  animationOverride: FactoryAnimationConfig[];
  motionLevel: FactoryMotionLevel;
  onSelectEquipment: (code: string) => void;
  onSelectOutput: () => void;
  onSelectDamage: () => void;
  onCameraChange?: (camera: Camera) => void;
  onLayoutChange: (nodes: FactoryLayoutNode[]) => void;
  onSaveLayout: () => Promise<string | null>;
  onResetLayout: () => Promise<string | null>;
  onAnimationsChange: (next: FactoryAnimationConfig[]) => void;
  onSaveAnimations: () => Promise<string | null>;
  onResetAnimations: () => Promise<string | null>;
  cameraRef?: MutableRefObject<{
    zoomIn: () => void;
    zoomOut: () => void;
    fit: () => void;
    reset: () => void;
  } | null>;
}) {
  const shellRef = useRef<HTMLDivElement>(null);
  const [camera, setCamera] = useState<Camera>({ zoom: 1, x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const onCameraChangeRef = useRef(onCameraChange);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

  useEffect(() => {
    onCameraChangeRef.current = onCameraChange;
  }, [onCameraChange]);

  const updateCamera = useCallback(
    (next: Camera | ((prev: Camera) => Camera)) => {
      setCamera((prev) =>
        typeof next === "function" ? next(prev) : next,
      );
    },
    [],
  );

  // Notifica o pai após o commit — nunca dentro do updater do setState.
  useEffect(() => {
    onCameraChangeRef.current?.(camera);
  }, [camera]);

  useEffect(() => {
    if (!cameraRef) return;
    cameraRef.current = {
      zoomIn: () =>
        updateCamera((c) => ({
          ...c,
          zoom: clampZoom(c.zoom + 0.15),
        })),
      zoomOut: () =>
        updateCamera((c) => ({
          ...c,
          zoom: clampZoom(c.zoom - 0.15),
        })),
      fit: () => updateCamera({ zoom: 1, x: 0, y: 0 }),
      reset: () => updateCamera({ zoom: 1, x: 0, y: 0 }),
    };
    return () => {
      cameraRef.current = null;
    };
  }, [cameraRef, updateCamera]);

  function onWheel(e: ReactWheelEvent<HTMLDivElement>) {
    if (!e.ctrlKey && Math.abs(e.deltaY) < 40) return;
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    updateCamera((c) => ({
      ...c,
      zoom: clampZoom(c.zoom + delta),
    }));
  }

  function onPointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    // Marcadores / botões continuam clicáveis; o fundo da planta arrasta.
    if (target.closest("button, a, [data-factory-interactive]")) return;
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: camera.x,
      originY: camera.y,
    };
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    updateCamera({
      zoom: camera.zoom,
      x: drag.originX + (e.clientX - drag.startX),
      y: drag.originY + (e.clientY - drag.startY),
    });
  }

  function onPointerUp(e: ReactPointerEvent<HTMLDivElement>) {
    if (dragRef.current?.pointerId === e.pointerId) {
      dragRef.current = null;
      setDragging(false);
    }
  }

  const nodes = layoutOverride.length > 0 ? layoutOverride : [...factoryLayout];

  return (
    <div
      ref={shellRef}
      className="relative isolate min-h-[320px] w-full overflow-hidden rounded-[14px] border border-[var(--factory-border)] bg-[var(--factory-neutral-bg)]"
      onWheel={onWheel}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      title="Arraste para mover a planta"
      style={{ cursor: dragging ? "grabbing" : "grab" }}
    >
      <div
        className="origin-center will-change-transform"
        style={{
          transform: `translate(${camera.x}px, ${camera.y}px) scale(${camera.zoom})`,
          transition: dragging ? undefined : "transform 160ms ease-out",
        }}
      >
        <div
          className="relative w-full"
          style={{ aspectRatio: `${FACTORY_SVG_WIDTH} / ${FACTORY_SVG_HEIGHT}` }}
        >
          {/* Camada 1 — fundo */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={FACTORY_IMAGE_SRC}
            alt="Planta industrial DC Pães"
            className="absolute inset-0 h-full w-full select-none object-contain"
            draggable={false}
          />

          {/* Camada 2 — animações (pointer-events none) */}
          <FactoryAnimationOverlay
            byCode={byCode}
            motionLevel={motionLevel}
            producedToday={producedToday}
            forcePreview={debug}
            animationOverride={animationOverride}
          />

          {/* Camada 3 — hotspots */}
          <svg
            className="absolute inset-0 h-full w-full"
            viewBox={`0 0 ${FACTORY_SVG_WIDTH} ${FACTORY_SVG_HEIGHT}`}
            preserveAspectRatio="xMidYMid meet"
            aria-hidden={!debug}
          >
            {nodes.map((node) => {
              const box = pctHitboxToSvg(node.hitbox);
              const data =
                node.type === "equipment" ? byCode.get(node.code) : undefined;
              const dimmed =
                filter !== "all" &&
                node.type === "equipment" &&
                data?.bucket !== filter;
              return (
                <g key={node.code} opacity={dimmed ? 0.28 : 1}>
                  <rect
                    x={box.x}
                    y={box.y}
                    width={box.width}
                    height={box.height}
                    rx={10}
                    className="fill-transparent stroke-transparent"
                    data-factory-interactive=""
                    style={{ cursor: "pointer" }}
                    onClick={() => {
                      if (node.type === "production-output") onSelectOutput();
                      else if (node.type === "damage-area") onSelectDamage();
                      else onSelectEquipment(node.code);
                    }}
                  />
                </g>
              );
            })}
          </svg>

          {/* Camada 4 — rótulos */}
          {nodes.map((node) => {
            if (node.type === "production-output") {
              return (
                <FactoryOutputMarker
                  key={node.code}
                  node={node}
                  producedToday={producedToday}
                  selected={selectedCode === "OUTPUT"}
                  zoom={camera.zoom}
                  motionEnabled={motionLevel !== "off"}
                  onSelect={onSelectOutput}
                />
              );
            }
            if (node.type === "damage-area") {
              return (
                <FactoryDamageMarker
                  key={node.code}
                  node={node}
                  damage={damage}
                  selected={selectedCode === "AVARIA"}
                  zoom={camera.zoom}
                  onSelect={onSelectDamage}
                />
              );
            }
            const data = byCode.get(node.code);
            const dimmed = filter !== "all" && data?.bucket !== filter;
            let timerLine: string | null = null;
            if (data?.run?.expectedFinishAt && data.run.timing === "LATE") {
              timerLine = "Atraso";
            }
            return (
              <FactoryEquipmentMarker
                key={node.code}
                node={node}
                data={data}
                selected={selectedCode === node.code}
                dimmed={Boolean(dimmed)}
                zoom={camera.zoom}
                timerLine={timerLine}
                motionEnabled={motionLevel !== "off"}
                onSelect={() => onSelectEquipment(node.code)}
              />
            );
          })}

          {debug ? (
            <FactoryCalibration
              nodes={nodes}
              onChange={onLayoutChange}
              onSaveLayout={onSaveLayout}
              onResetLayout={onResetLayout}
              animations={animationOverride}
              onAnimationsChange={onAnimationsChange}
              onSaveAnimations={onSaveAnimations}
              onResetAnimations={onResetAnimations}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
