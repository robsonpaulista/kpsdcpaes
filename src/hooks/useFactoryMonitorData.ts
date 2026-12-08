"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type {
  FactoryDamageSummary,
  FactoryEquipmentRun,
  FactoryFlowStage,
  FactoryMonitorEquipment,
  FactoryOutputSummary,
} from "@/components/equipment/FactoryMonitor/factory.types";
import {
  resolveMarkerVisual,
  resolveOpsBucket,
} from "@/components/equipment/FactoryMonitor/factory-status";
import {
  DEFAULT_PROCESS_ROUTE,
  getStepDefinition,
  stepTypeLabel,
} from "@/domain/production/process-route";
import { useFactoryLiveReload } from "@/hooks/useFactoryLiveReload";
import { getFirestoreDb, isFirebaseConfigured } from "@/lib/firebase/client";
import { buildProductMaps } from "@/lib/products/product-maps";
import {
  listCompletedStepRuns,
  listOpenStepRuns,
} from "@/repositories/execution.repository";
import { listEquipment } from "@/repositories/equipment.repository";
import { listMaintenance } from "@/repositories/equipment-maintenance.repository";
import {
  listActiveLots,
  listCompletedLots,
} from "@/repositories/lots.repository";
import { listProductionOrders } from "@/repositories/orders.repository";
import { listProducts } from "@/repositories/products.repository";
import { nextMaintenanceByEquipment } from "@/services/equipment-management.service";
import { computeTimingStatus } from "@/services/workflow.service";
import type { Equipment, EquipmentMaintenance } from "@/types/equipment";
import type { StepType } from "@/types/production";

function stoppedMinutes(stoppedAt?: string): number | null {
  if (!stoppedAt) return null;
  return Math.max(
    0,
    Math.round((Date.now() - new Date(stoppedAt).getTime()) / 60_000),
  );
}

function startOfTodayIso(): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

/**
 * Estado operacional compartilhado do Monitor Digital 2.5D (Visão Geral).
 */
export function useFactoryMonitorData() {
  const [items, setItems] = useState<Equipment[]>([]);
  const [runByEquipment, setRunByEquipment] = useState<
    Record<string, FactoryEquipmentRun>
  >({});
  const [nextMaintenance, setNextMaintenance] = useState<
    Map<string, EquipmentMaintenance>
  >(() => new Map());
  const [producedToday, setProducedToday] = useState(0);
  const [completedLotsToday, setCompletedLotsToday] = useState(0);
  const [completedOrdersToday, setCompletedOrdersToday] = useState(0);
  const [damage, setDamage] = useState<FactoryDamageSummary>({
    lossToday: 0,
    lossEventsToday: 0,
    topReason: null,
  });
  const [flowStages, setFlowStages] = useState<FactoryFlowStage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const load = useCallback(async (opts?: { silent?: boolean }) => {
    if (!opts?.silent) setLoading(true);
    setError(null);
    try {
      if (!isFirebaseConfigured()) throw new Error("Firebase não configurado.");
      const db = getFirestoreDb();
      const [
        equipment,
        steps,
        lots,
        products,
        orders,
        maintenance,
        completedSteps,
        completedLots,
      ] = await Promise.all([
        listEquipment(db),
        listOpenStepRuns(db),
        listActiveLots(db),
        listProducts(db),
        listProductionOrders(db),
        listMaintenance(db),
        listCompletedStepRuns(db),
        listCompletedLots(db, 200),
      ]);

      const active = equipment.filter((e) => e.active);
      setItems(active);
      setNextMaintenance(nextMaintenanceByEquipment(maintenance));

      const maps = buildProductMaps(products);
      const lotById = new Map(lots.map((l) => [l.id, l]));
      const orderById = new Map(orders.map((o) => [o.id, o]));
      const todayIso = startOfTodayIso();

      const stageCounts = new Map<
        StepType,
        { running: number; waiting: number; blocked: number }
      >();
      for (const step of DEFAULT_PROCESS_ROUTE) {
        stageCounts.set(step.stepType, { running: 0, waiting: 0, blocked: 0 });
      }

      for (const lot of lots) {
        if (lot.status === "BLOCKED") {
          const current = lot.currentStep;
          if (current && stageCounts.has(current)) {
            stageCounts.get(current)!.blocked += 1;
          }
          continue;
        }
        const open = steps.find(
          (s) => s.lotId === lot.id && s.status === "IN_PROGRESS",
        );
        const ready = steps.find(
          (s) => s.lotId === lot.id && s.status === "READY",
        );
        if (open?.stepType && stageCounts.has(open.stepType)) {
          stageCounts.get(open.stepType)!.running += 1;
        } else if (ready?.stepType && stageCounts.has(ready.stepType)) {
          stageCounts.get(ready.stepType)!.waiting += 1;
        } else if (lot.currentStep && stageCounts.has(lot.currentStep)) {
          stageCounts.get(lot.currentStep)!.waiting += 1;
        }
      }

      setFlowStages(
        DEFAULT_PROCESS_ROUTE.map((step) => {
          const c = stageCounts.get(step.stepType) ?? {
            running: 0,
            waiting: 0,
            blocked: 0,
          };
          let state: FactoryFlowStage["state"] = "idle";
          if (c.blocked > 0) state = "blocked";
          else if (c.running > 0) state = "running";
          else if (c.waiting > 0) state = "waiting";
          return {
            stepType: step.stepType,
            label: stepTypeLabel(step.stepType),
            state,
            activeLots: c.running + c.waiting + c.blocked,
          };
        }),
      );

      const runs: Record<string, FactoryEquipmentRun> = {};
      for (const step of steps) {
        if (step.status !== "IN_PROGRESS" || !step.equipmentId) continue;
        const lot = lotById.get(step.lotId);
        if (!lot) continue;
        const order = orderById.get(lot.productionOrderId);
        const timing =
          step.startedAt && step.expectedFinishAt
            ? computeTimingStatus(
                step.startedAt,
                step.expectedFinishAt,
                step.toleranceMinutes ??
                  getStepDefinition(step.stepType, lot.processRoute)
                    ?.lateToleranceMinutes ??
                  0,
              )
            : null;

        runs[step.equipmentId] = {
          lotId: lot.id,
          lotCode: lot.lotCode,
          productId: lot.productId,
          productName: maps.names[lot.productId] ?? lot.productId,
          imageUrl: maps.images[lot.productId] ?? null,
          plannedQuantity: lot.plannedQuantity ?? null,
          stepType: step.stepType,
          stepLabel: stepTypeLabel(step.stepType),
          orderNumber: order?.externalOrderNumber ?? null,
          startedAt: step.startedAt ?? null,
          expectedFinishAt: step.expectedFinishAt ?? null,
          timing,
        };
      }
      setRunByEquipment(runs);

      setProducedToday(
        completedSteps
          .filter(
            (s) =>
              s.stepType === "PACKAGING" &&
              (s.finishedAt ?? s.updatedAt) >= todayIso &&
              s.outputQuantity != null,
          )
          .reduce((sum, s) => sum + (s.outputQuantity ?? 0), 0),
      );
      const lossSteps = completedSteps.filter(
        (s) =>
          (s.finishedAt ?? s.updatedAt) >= todayIso &&
          (s.lossQuantity ?? 0) > 0,
      );
      const lossByReason = new Map<string, number>();
      for (const s of lossSteps) {
        const reason = s.lossReason?.trim();
        if (!reason) continue;
        lossByReason.set(
          reason,
          (lossByReason.get(reason) ?? 0) + (s.lossQuantity ?? 0),
        );
      }
      let topReason: string | null = null;
      let topQty = 0;
      for (const [reason, qty] of lossByReason) {
        if (qty > topQty) {
          topReason = reason;
          topQty = qty;
        }
      }
      setDamage({
        lossToday: lossSteps.reduce((sum, s) => sum + (s.lossQuantity ?? 0), 0),
        lossEventsToday: lossSteps.length,
        topReason,
      });
      setCompletedLotsToday(
        completedLots.filter(
          (l) => (l.completedAt ?? l.updatedAt) >= todayIso,
        ).length,
      );
      setCompletedOrdersToday(
        orders.filter(
          (o) =>
            o.productionStatus === "COMPLETED" && o.updatedAt >= todayIso,
        ).length,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao carregar");
      if (!opts?.silent) setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useFactoryLiveReload(load);

  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 1_000);
    return () => window.clearInterval(id);
  }, []);

  void tick;

  const rows = useMemo<FactoryMonitorEquipment[]>(() => {
    return items.map((eq) => {
      const operating =
        eq.status === "OPERATING" || Boolean(runByEquipment[eq.id]);
      return {
        equipment: eq,
        run: runByEquipment[eq.id],
        nextMaintenance: nextMaintenance.get(eq.id),
        operating,
        bucket: resolveOpsBucket(eq, operating),
        visual: resolveMarkerVisual(eq, operating),
        stoppedMinutes: stoppedMinutes(eq.stoppedAt),
      };
    });
  }, [items, runByEquipment, nextMaintenance]);

  const counts = useMemo(() => {
    let operating = 0;
    let stopped = 0;
    let available = 0;
    for (const row of rows) {
      if (row.bucket === "operating") operating += 1;
      else if (row.bucket === "stopped") stopped += 1;
      else if (row.bucket === "available") available += 1;
    }
    return {
      operating,
      stopped,
      available,
      total: rows.length,
      producedToday,
    };
  }, [rows, producedToday]);

  const output: FactoryOutputSummary = {
    producedToday,
    completedLotsToday,
    completedOrdersToday,
  };

  return {
    items,
    rows,
    counts,
    output,
    damage,
    flowStages,
    loading,
    error,
    reload: load,
  };
}
