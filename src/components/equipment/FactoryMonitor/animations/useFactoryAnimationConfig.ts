"use client";

import { useSharedMonitorSetting } from "@/hooks/useSharedMonitorSetting";
import { MONITOR_SETTINGS_DOC } from "@/repositories/monitor-settings.repository";
import { factoryAnimationConfig } from "./factory-animation.config";
import type {
  FactoryAnimationConfig,
  FactoryAnimationRegion,
} from "./factory-animation.types";

function cloneDefaults(): FactoryAnimationConfig[] {
  return factoryAnimationConfig.map((cfg) => ({
    ...cfg,
    region: { ...cfg.region },
    polygon: cfg.polygon ? cfg.polygon.map((p) => ({ ...p })) : undefined,
    activeWhen: [...cfg.activeWhen],
  }));
}

function isRegion(value: unknown): value is FactoryAnimationRegion {
  if (!value || typeof value !== "object") return false;
  const r = value as Record<string, unknown>;
  return (
    typeof r.x === "number" &&
    typeof r.y === "number" &&
    typeof r.width === "number" &&
    typeof r.height === "number" &&
    (r.rotation === undefined || typeof r.rotation === "number")
  );
}

/** Mescla o que foi salvo sobre os defaults, por código do equipamento. */
function parseAnimations(payload: unknown[]): FactoryAnimationConfig[] | null {
  const byCode = new Map(
    cloneDefaults().map((cfg) => [cfg.equipmentCode, cfg] as const),
  );
  let matched = 0;

  for (const item of payload) {
    if (!item || typeof item !== "object") continue;
    const row = item as Partial<FactoryAnimationConfig>;
    if (!row.equipmentCode || !isRegion(row.region)) continue;
    const base = byCode.get(row.equipmentCode);
    if (!base) continue;
    matched += 1;
    byCode.set(row.equipmentCode, {
      ...base,
      equipmentCode: row.equipmentCode,
      effect: row.effect ?? base.effect,
      region: { ...row.region },
      durationMs:
        typeof row.durationMs === "number" ? row.durationMs : base.durationMs,
      intensity:
        typeof row.intensity === "number" ? row.intensity : base.intensity,
      activeWhen: Array.isArray(row.activeWhen)
        ? row.activeWhen
        : base.activeWhen,
      polygon: Array.isArray(row.polygon)
        ? row.polygon
            .filter(
              (p): p is { x: number; y: number } =>
                Boolean(p) &&
                typeof p === "object" &&
                typeof (p as { x?: unknown }).x === "number" &&
                typeof (p as { y?: unknown }).y === "number",
            )
            .map((p) => ({ x: p.x, y: p.y }))
        : base.polygon,
    });
  }

  if (matched === 0) return null;
  return factoryAnimationConfig.map(
    (cfg) =>
      byCode.get(cfg.equipmentCode) ?? { ...cfg, region: { ...cfg.region } },
  );
}

/**
 * Regiões das animações — compartilhadas via Firestore
 * (`factory_monitor_settings/plant_animations`).
 */
export function useFactoryAnimationConfig() {
  const { items, setItems, save, reset, ready, dirty } =
    useSharedMonitorSetting<FactoryAnimationConfig>({
      docId: MONITOR_SETTINGS_DOC.animations,
      getDefaults: cloneDefaults,
      parse: parseAnimations,
    });

  return {
    configs: items,
    setConfigs: setItems,
    save,
    reset,
    ready,
    dirty,
  };
}
