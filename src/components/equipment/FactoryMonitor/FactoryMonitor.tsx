"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useFactoryAnimationConfig } from "./animations/useFactoryAnimationConfig";
import { useFactoryMotionLevel } from "./animations/useFactoryMotionLevel";
import { FactoryControls } from "./FactoryControls";
import { FactoryDamageDrawer } from "./FactoryDamageDrawer";
import { FactoryEquipmentDrawer } from "./FactoryEquipmentDrawer";
import { FactoryKpiBar } from "./FactoryKpiBar";
import { FactoryListView } from "./FactoryListView";
import { FactoryOutputDrawer } from "./FactoryOutputDrawer";
import { FactoryProductionFlow } from "./FactoryProductionFlow";
import { FactoryViewport } from "./FactoryViewport";
import { useFactoryLayoutConfig } from "./useFactoryLayoutConfig";
import type {
  FactoryDamageSummary,
  FactoryFlowStage,
  FactoryMonitorEquipment,
  FactoryOpsFilter,
  FactoryOutputSummary,
  FactoryViewMode,
} from "./factory.types";

export function FactoryMonitor({
  rows,
  counts,
  output,
  damage,
  flowStages,
  canManage,
  busyId,
  loading,
  onStopRequest,
  onRelease,
}: {
  rows: FactoryMonitorEquipment[];
  counts: {
    total: number;
    operating: number;
    available: number;
    stopped: number;
    producedToday: number;
  };
  output: FactoryOutputSummary;
  damage: FactoryDamageSummary;
  flowStages: FactoryFlowStage[];
  canManage: boolean;
  busyId: string | null;
  loading: boolean;
  onStopRequest: (equipmentId: string) => void;
  onRelease: (equipmentId: string) => void;
}) {
  const searchParams = useSearchParams();
  const debug =
    process.env.NODE_ENV === "development" &&
    searchParams.get("debugFactory") === "1";
  const { level: motionLevel, cycleLevel } = useFactoryMotionLevel();
  const {
    configs: animationConfigs,
    setConfigs: setAnimationConfigs,
    save: saveAnimations,
    reset: resetAnimations,
  } = useFactoryAnimationConfig();
  const {
    nodes: layoutNodes,
    setNodes: setLayoutNodes,
    save: saveLayout,
    reset: resetLayout,
  } = useFactoryLayoutConfig();

  const [mode, setMode] = useState<FactoryViewMode>("plant");
  const [filter, setFilter] = useState<FactoryOpsFilter>("all");
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [outputOpen, setOutputOpen] = useState(false);
  const [damageOpen, setDamageOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const shellRef = useRef<HTMLDivElement>(null);
  const cameraApi = useRef<{
    zoomIn: () => void;
    zoomOut: () => void;
    fit: () => void;
    reset: () => void;
  } | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    function sync() {
      if (mq.matches) setMode("list");
    }
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    function onFs() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const byCode = useMemo(() => {
    const map = new Map<string, FactoryMonitorEquipment>();
    for (const row of rows) map.set(row.equipment.code, row);
    return map;
  }, [rows]);

  const visibleRows = useMemo(() => {
    if (filter === "all") return rows;
    return rows.filter((r) => r.bucket === filter);
  }, [rows, filter]);

  const selected =
    selectedCode && selectedCode !== "OUTPUT"
      ? (byCode.get(selectedCode) ?? null)
      : null;

  async function toggleFullscreen() {
    const el = shellRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await el.requestFullscreen();
    }
  }

  return (
    <div className="space-y-4 lg:space-y-[18px]">
      <FactoryKpiBar counts={counts} filter={filter} onFilter={setFilter} />

      <div
        ref={shellRef}
        className="relative rounded-[14px] bg-[var(--factory-neutral-bg)]"
      >
        <FactoryControls
          mode={mode}
          zoom={zoom}
          motionLevel={motionLevel}
          onMode={setMode}
          onZoomIn={() => cameraApi.current?.zoomIn()}
          onZoomOut={() => cameraApi.current?.zoomOut()}
          onFit={() => cameraApi.current?.fit()}
          onReset={() => cameraApi.current?.reset()}
          onFullscreen={() => void toggleFullscreen()}
          onCycleMotion={cycleLevel}
          isFullscreen={isFullscreen}
        />

        {loading ? (
          <div
            className="mt-12 h-[360px] animate-pulse rounded-[14px] border border-[var(--factory-border)] bg-[var(--factory-surface)]"
            aria-busy="true"
          />
        ) : mode === "plant" ? (
          <div className="pt-12">
            <FactoryViewport
              byCode={byCode}
              filter={filter}
              selectedCode={
                outputOpen ? "OUTPUT" : damageOpen ? "AVARIA" : selectedCode
              }
              producedToday={counts.producedToday}
              damage={damage}
              debug={debug}
              layoutOverride={layoutNodes}
              animationOverride={animationConfigs}
              motionLevel={motionLevel}
              cameraRef={cameraApi}
              onCameraChange={(c) => setZoom(c.zoom)}
              onLayoutChange={setLayoutNodes}
              onSaveLayout={saveLayout}
              onResetLayout={resetLayout}
              onAnimationsChange={setAnimationConfigs}
              onSaveAnimations={saveAnimations}
              onResetAnimations={resetAnimations}
              onSelectEquipment={(code) => {
                setOutputOpen(false);
                setDamageOpen(false);
                setSelectedCode(code);
              }}
              onSelectOutput={() => {
                setSelectedCode(null);
                setDamageOpen(false);
                setOutputOpen(true);
              }}
              onSelectDamage={() => {
                setSelectedCode(null);
                setOutputOpen(false);
                setDamageOpen(true);
              }}
            />
          </div>
        ) : (
          <div className="px-0 pt-14 sm:px-1">
            <FactoryListView
              rows={visibleRows}
              canManage={canManage}
              busyId={busyId}
              onOpen={(code) => setSelectedCode(code)}
              onStop={onStopRequest}
              onRelease={onRelease}
            />
          </div>
        )}
      </div>

      <FactoryProductionFlow stages={flowStages} />

      <FactoryEquipmentDrawer
        data={selected}
        canManage={canManage}
        busy={busyId === selected?.equipment.id}
        onClose={() => setSelectedCode(null)}
        onStop={() => {
          if (selected) onStopRequest(selected.equipment.id);
        }}
        onRelease={() => {
          if (selected) onRelease(selected.equipment.id);
        }}
      />

      <FactoryOutputDrawer
        open={outputOpen}
        summary={output}
        onClose={() => setOutputOpen(false)}
      />

      <FactoryDamageDrawer
        open={damageOpen}
        summary={damage}
        onClose={() => setDamageOpen(false)}
      />
    </div>
  );
}
