"use client";

import { useSharedMonitorSetting } from "@/hooks/useSharedMonitorSetting";
import { MONITOR_SETTINGS_DOC } from "@/repositories/monitor-settings.repository";
import { factoryLayout } from "./factory-layout.config";
import type { FactoryLayoutNode } from "./factory.types";

function cloneDefaults(): FactoryLayoutNode[] {
  return factoryLayout.map((n) => ({
    ...n,
    center: { ...n.center },
    label: { ...n.label },
    hitbox: { ...n.hitbox },
  }));
}

function isPoint(value: unknown): value is { x: number; y: number } {
  if (!value || typeof value !== "object") return false;
  const p = value as Record<string, unknown>;
  return typeof p.x === "number" && typeof p.y === "number";
}

function isHitbox(
  value: unknown,
): value is { x: number; y: number; w: number; h: number } {
  if (!isPoint(value)) return false;
  const h = value as unknown as Record<string, unknown>;
  return typeof h.w === "number" && typeof h.h === "number";
}

/** Mescla o que foi salvo sobre os defaults, por código do nó. */
function parseLayout(payload: unknown[]): FactoryLayoutNode[] | null {
  const byCode = new Map(cloneDefaults().map((n) => [n.code, n] as const));
  let matched = 0;

  for (const item of payload) {
    if (!item || typeof item !== "object") continue;
    const row = item as Partial<FactoryLayoutNode>;
    if (!row.code) continue;
    const base = byCode.get(row.code);
    if (!base) continue;
    matched += 1;
    byCode.set(row.code, {
      ...base,
      center: isPoint(row.center) ? { ...row.center } : base.center,
      label: isPoint(row.label) ? { ...row.label } : base.label,
      hitbox: isHitbox(row.hitbox) ? { ...row.hitbox } : base.hitbox,
    });
  }

  if (matched === 0) return null;
  // Preserva a ordem do config; nós novos entram com o default.
  return factoryLayout.map((n) => byCode.get(n.code) ?? { ...n });
}

/**
 * Posição dos marcadores/áreas da planta — compartilhada via Firestore
 * (`factory_monitor_settings/plant_layout`).
 */
export function useFactoryLayoutConfig() {
  const { items, setItems, save, reset, ready, dirty } =
    useSharedMonitorSetting<FactoryLayoutNode>({
      docId: MONITOR_SETTINGS_DOC.layout,
      getDefaults: cloneDefaults,
      parse: parseLayout,
    });

  return { nodes: items, setNodes: setItems, save, reset, ready, dirty };
}
